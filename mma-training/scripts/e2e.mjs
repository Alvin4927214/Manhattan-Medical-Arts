import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3210";

function answersFromSource(source) {
  const map = {};
  for (const match of source.matchAll(/(\d+):\s*\[([^\]]+)\]/g)) {
    map[Number(match[1])] = [...match[2].matchAll(/"([A-D])"/g)].map((item) => item[1]);
  }
  return map;
}

function cookieJar() {
  const jar = new Map();
  return {
    store(response) {
      const headers = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
      for (const line of headers) {
        const [pair] = line.split(";");
        const eq = pair.indexOf("=");
        jar.set(pair.slice(0, eq), pair.slice(eq + 1));
      }
    },
    header() {
      return [...jar.entries()].map(([key, value]) => `${key}=${value}`).join("; ");
    },
  };
}

async function api(path, { method = "GET", body, jar } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { "content-type": "application/json" } : {}),
      ...(jar?.header() ? { cookie: jar.header() } : {}),
      origin: base,
      "sec-fetch-site": "same-origin",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  jar?.store(response);
  const type = response.headers.get("content-type") ?? "";
  const payload = type.includes("json") ? await response.json() : Buffer.from(await response.arrayBuffer());
  return { status: response.status, payload, type };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const key = answersFromSource(await readFile("src/server/answer-key.ts", "utf8"));
assert(key[1]?.length === 12 && key[9]?.length === 10, "answer key did not parse");

const password = process.env.MMA_TRAINING_STAFF_ACCESS_PASSWORD || process.env.MMA_STAFF_ACCESS_PASSWORD || "";
const managerCode = process.env.MMA_TRAINING_MANAGER_ACCESS_CODE || process.env.MMA_MANAGER_ACCESS_CODE || "";
assert(password.length > 8, "Set MMA_TRAINING_STAFF_ACCESS_PASSWORD for this check.");
assert(managerCode.length > 8, "Set MMA_TRAINING_MANAGER_ACCESS_CODE for this check.");
const locked = await fetch(base + "/");
const lockedHtml = await locked.text();
assert(lockedHtml.includes("Staff access") && !lockedHtml.includes("Sexual Harassment Prevention"), "the portal was visible before the password");
const jar = cookieJar();
const bad = await api("/api/gate", { method: "POST", jar, body: { password: "not-the-password" } });
assert(bad.status === 401, "a wrong staff password should be refused");
const opened = await api("/api/gate", { method: "POST", jar, body: { password } });
assert(opened.status === 200, `staff password ${opened.status} ${JSON.stringify(opened.payload)}`);
const setup = await api("/api/manager/session", {
  method: "POST",
  jar,
  body: { email: "pm2@mmedicalarts.com", passphrase: managerCode },
});
assert(setup.status === 200, `manager sign-in ${setup.status} ${JSON.stringify(setup.payload)}`);
const race = await api("/api/manager/session", {
  method: "POST",
  jar: cookieJar(),
  body: { setup: true, code: managerCode, fullName: "Bad Actor", email: "bad@example.com", passphrase: "long-enough-pass" },
});
assert(race.status === 401, "a setup request must not create a manager");
const alvinStaff = await api("/api/manager/staff", {
  method: "POST",
  jar,
  body: { firstName: "Alvin", lastName: "Singh", email: "alvin@mmedicalarts.com", office: "manhattan", role: "admin" },
});
assert(alvinStaff.status === 200 && alvinStaff.payload.inviteCode, "Alvin invite was not issued");
const trishana = await api("/api/manager/staff", {
  method: "POST",
  jar,
  body: { firstName: "Trishana", lastName: "Persaud", email: "trishana@mmedicalarts.com", office: "forest_hills", role: "front" },
});
assert(trishana.status === 200 && trishana.payload.inviteCode && trishana.payload.inviteCode !== alvinStaff.payload.inviteCode, "Trishana did not get her own invite");
const thief = cookieJar();
await api("/api/gate", { method: "POST", jar: thief, body: { password } });
const stolen = await api("/api/session", {
  method: "POST",
  jar: thief,
  body: { firstName: "Alvin", lastName: "Singh", email: "alvin@mmedicalarts.com", office: "manhattan", role: "admin", inviteCode: trishana.payload.inviteCode, passphrase: "thief-pass-phrase" },
});
assert(stolen.status === 401, "another employee's invite opened Alvin's profile");
const sign = await api("/api/session", {
  method: "POST",
  jar,
  body: { firstName: "Alvin", lastName: "Singh", email: "alvin@mmedicalarts.com", office: "manhattan", role: "admin", inviteCode: alvinStaff.payload.inviteCode, passphrase: "alvin-pass-phrase" },
});
assert(sign.status === 200 && sign.payload.office === "manhattan" && sign.payload.role === "admin", `redeem ${sign.status} ${JSON.stringify(sign.payload)}`);
const kept = await api("/api/session", {
  method: "POST",
  jar,
  body: { firstName: "Alvin", lastName: "Singh", email: "alvin@mmedicalarts.com", office: "forest_hills", role: "billing", passphrase: "alvin-pass-phrase" },
});
assert(kept.status === 200 && kept.payload.office === "manhattan" && kept.payload.role === "admin", "sign-in changed office or role");
const peek = await api(`/api/manager/staff/${alvinStaff.payload.id}/invite`, { jar });
assert(peek.status === 200 && !JSON.stringify(peek.payload).includes(alvinStaff.payload.inviteCode), "a later invite lookup returned the code");
const reuse = await api("/api/session", {
  method: "POST",
  jar: thief,
  body: { firstName: "Not", lastName: "Alvin", email: "alvin@mmedicalarts.com", office: "manhattan", role: "billing", inviteCode: alvinStaff.payload.inviteCode, passphrase: "other-pass-phrase" },
});
assert(reuse.status === 401, "a used invite or wrong passphrase overwrote the profile");

const home = await fetch(base + "/training", { headers: { cookie: jar.header() } });
const html = await home.text();
assert(home.status === 200 && html.includes("Sexual Harassment Prevention"), "module list did not render");

const wrong = key[2].map((letter, index) => (index === 0 ? (letter === "A" ? "B" : "A") : letter));
for (let i = 1; i < wrong.length; i += 1) if (wrong[i] === key[2][i]) wrong[i] = wrong[i] === "A" ? "B" : "A";
const failed = await api("/api/quiz", { method: "POST", jar, body: { moduleId: 2, selections: wrong } });
assert(failed.status === 200 && failed.payload.passed === false && failed.payload.score == null && failed.payload.missed == null, "a wrong quiz should fail without revealing the score");
assert(!JSON.stringify(failed.payload).includes("mma-answer-key"), "quiz response leaked the sentinel");
assert(!("answers" in failed.payload), "quiz response included an answer field");

const passed = await api("/api/quiz", { method: "POST", jar, body: { moduleId: 2, selections: key[2] } });
assert(passed.status === 200 && passed.payload.passed === true && passed.payload.score >= 80, "correct quiz should pass");
assert(passed.payload.bestScore >= passed.payload.score, "best score was not kept");

const low = key[2].map((letter, index) => (index < 3 ? (letter === "A" ? "B" : "A") : letter));
const retake = await api("/api/quiz", { method: "POST", jar, body: { moduleId: 2, selections: low } });
assert(retake.payload.passed === false && retake.payload.score == null && retake.payload.bestScore == null, "a lower retake revealed its score");

const attest = await api("/api/attest", {
  method: "POST",
  jar,
  body: {
    moduleId: 2,
    signedFirst: "Alvin",
    signedLast: "Singh",
    acks: ["self", "login", "report"],
  },
});
assert(attest.status === 200 && attest.payload.signedAtEt.includes("Eastern") || /ET|EST|EDT/.test(attest.payload.signedAtEt), `attestation time ${attest.payload.signedAtEt}`);

const pdf = await api("/api/certificate/2", { jar });
assert(pdf.status === 200 && pdf.type.includes("pdf"), "certificate was not a PDF");
assert(pdf.payload.subarray(0, 4).toString() === "%PDF", "certificate bytes are not a PDF");
await writeFile("/tmp/mma-cert.pdf", pdf.payload);
const certificateText = execFileSync("python3", ["-c", "from pypdf import PdfReader; print(PdfReader('/tmp/mma-cert.pdf').pages[0].extract_text())"], { encoding: "utf8" });
assert(certificateText.includes("Alvin Singh") && certificateText.includes("Signed by Alvin Singh"), "certificate omitted the full first and last name");

const hepQuiz = await api("/api/quiz", { method: "POST", jar, body: { moduleId: 3, selections: key[3] } });
assert(hepQuiz.payload.passed === true, "module 3 should pass");
const hep = await api("/api/attest", {
  method: "POST",
  jar,
  body: {
    moduleId: 3,
    signedFirst: "Alvin",
    signedLast: "Singh",
    acks: ["self", "plan", "live", "vaccine"],
    hepB: { election: "decline", alreadyDates: "", ackDecline: true, signedFirst: "Alvin", signedLast: "Singh" },
  },
});
assert(hep.status === 200, `hep attestation ${hep.status} ${JSON.stringify(hep.payload)}`);

const added = await api("/api/manager/staff", {
  method: "POST",
  jar,
  body: { firstName: "Test", lastName: "Employee", email: "test.employee@mmedicalarts.com", office: "forest_hills", role: "billing" },
});
assert(added.status === 200, "add person failed");

const imported = await api("/api/manager/staff", {
  method: "PUT",
  jar,
  body: { csv: "full_name,email,office,role\nMina Patel,mina@mmedicalarts.com,Forest Hills,Front Desk\n" },
});
assert(imported.status === 200 && imported.payload.created === 1, `import ${JSON.stringify(imported.payload)}`);

const dashboard = await fetch(base + "/manager", { headers: { cookie: jar.header() } });
const dash = await dashboard.text();
assert(dash.includes("Test Employee") && dash.includes("Mina Patel") && dash.includes("Trishana") && dash.includes("Audit log"), "dashboard did not list staff or the audit log");

const csvRes = await fetch(base + "/api/manager/export", {
  headers: { cookie: jar.header(), "sec-fetch-site": "same-origin" },
});
const csv = await csvRes.text();
assert(csvRes.status === 200, "export failed");
assert(!csv.includes(alvinStaff.payload.inviteCode), "CSV included an invite code");
assert(!/hepatitis/i.test(csv), "general CSV included a hepatitis B election");
assert(!/decline/i.test(csv), "general CSV included the vaccine declination");
assert(csv.includes("Mina Patel") && csv.includes("Alvin Singh"), "CSV missing roster rows");

const record = await fetch(base + `/manager/staff/${added.payload.id}`, { headers: { cookie: jar.header() } });
const recordHtml = await record.text();
assert(recordHtml.includes("Reset training records") && recordHtml.includes("Delete employee"), "reset and delete controls missing");

const reset = await api(`/api/manager/staff/${added.payload.id}`, { method: "POST", jar });
assert(reset.status === 200, "reset failed");
const removed = await api(`/api/manager/staff/${added.payload.id}`, {
  method: "DELETE",
  jar,
  body: { confirmEmail: "test.employee@mmedicalarts.com" },
});
assert(removed.status === 200, "delete failed");
const after = await fetch(base + "/manager", { headers: { cookie: jar.header() } });
const afterHtml = await after.text();
assert(afterHtml.includes("delete_employee") && !afterHtml.includes(">Test Employee<"), "deleted employee still listed");

const alvin = dash.match(/href="\/manager\/staff\/([^"]+)"[^>]*>Alvin Singh/);
assert(alvin, "could not find Alvin's record link");
const alvinPage = await fetch(base + `/manager/staff/${alvin[1]}`, { headers: { cookie: jar.header() } });
const alvinHtml = await alvinPage.text();
assert(alvinHtml.includes("Confidential medical record"), "individual record missing the hepatitis B label");
assert(alvinHtml.includes("Declined, OSHA Appendix A"), "individual record missing the election");

console.log("e2e ok");
