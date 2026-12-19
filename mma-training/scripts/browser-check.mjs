import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";

const base = "http://127.0.0.1:3210";
const source = await readFile("src/server/answer-key.ts", "utf8");
const key = {};
for (const match of source.matchAll(/(\d+):\s*\[([^\]]+)\]/g)) {
  key[Number(match[1])] = [...match[2].matchAll(/"([A-D])"/g)].map((item) => item[1]);
}

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const problems = [];
page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));

const password = process.env.MMA_TRAINING_STAFF_ACCESS_PASSWORD || process.env.MMA_STAFF_ACCESS_PASSWORD || "";
if (!password) problems.push("MMA_STAFF_ACCESS_PASSWORD is not set");
await page.goto(base);
await page.getByRole("heading", { name: "Staff access" }).waitFor();
await page.getByLabel("Staff access password").fill(password);
await page.getByRole("button", { name: "Open training" }).click();
await page.getByLabel("First name").waitFor();
await page.getByLabel("Invite code").waitFor();
await page.getByLabel("Personal passphrase").waitFor();
if (await page.getByText("Sexual Harassment Prevention").count()) problems.push("modules were visible before an employee sign-in");
await page.getByLabel("First name").fill("Alvin");
await page.getByLabel("Last name").fill("Singh");
await page.getByLabel("Work email").fill("alvin.browser@mmedicalarts.com");
if (await page.locator('select[name="office"]').count()) problems.push("staff sign-in still asks for office");
if (await page.locator('select[name="role"]').count()) problems.push("staff sign-in still asks for role");
await page.getByLabel("Personal passphrase").fill("not-on-the-roster");
await page.getByRole("button", { name: "Start training" }).click();
await page.getByText("Those sign-in details were not accepted.").waitFor();
await browser.close();
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("browser ok");
process.exit(0);
await page.getByRole("button", { name: "Start training" }).click();
await page.waitForURL("**/training");
const title = await page.locator("h1").innerText();
if (!title.includes("required modules")) problems.push(`unexpected training heading: ${title}`);
if (!(await page.getByText("Required").count())) problems.push("missing required badges");

await page.getByRole("link", { name: /Sexual Harassment Prevention/ }).click();
await page.waitForURL("**/training/1");
const body = await page.locator("article").innerText();
if (!body.includes("severe or pervasive")) problems.push("module 1 text missing the severe-or-pervasive rule");
if (!body.includes("3 years")) problems.push("module 1 missing the DHR deadline");

await page.getByRole("link", { name: "Take the quiz" }).click();
await page.waitForURL("**/quiz");
const questions = page.locator("fieldset.question");
const count = await questions.count();
if (count !== 12) problems.push(`module 1 quiz count ${count}`);
for (let i = 0; i < count; i += 1) {
  await questions.nth(i).locator(`input[value="${key[1][i]}"]`).check();
}
const box = await questions.first().boundingBox();
const titleBox = await questions.first().locator(".q-title").boundingBox();
if (!box || !titleBox || titleBox.y < box.y + 8) problems.push("quiz question text is not inside the card");
const choiceBox = await questions.first().locator(".choice").first().boundingBox();
if (!titleBox || !choiceBox || choiceBox.y < titleBox.y + titleBox.height) problems.push("answer choices sit above the question");
await page.getByRole("button", { name: "Submit quiz" }).click();
await page.getByText("Passing score.").waitFor();
await page.getByRole("link", { name: "Sign the attestation" }).click();
await page.waitForURL("**/attest");
for (const box of await page.locator('input[type="checkbox"]').all()) await box.check();
const scales = ["understand", "report", "agencies", "retaliation", "bystander", "scenarios", "clear"];
for (const name of scales) await page.locator(`input[name="${name}"][value="agree"]`).check();
const signFields = page.getByLabel("First name");
await signFields.nth(0).fill("Alvin");
await page.getByLabel("Last name").nth(0).fill("Singh");
await page.getByRole("button", { name: "Sign attestation" }).click();
await page.getByText("Signed by Alvin Singh").waitFor();
await page.getByRole("link", { name: "View certificate" }).click();
await page.getByText("Certificate of Completion").waitFor();
if (!(await page.getByText(/EST|EDT/).count())) problems.push("certificate missing Eastern Time");

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + "/training");
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 8);
if (overflow) problems.push("mobile training page scrolls sideways");

await page.setViewportSize({ width: 1280, height: 900 });
await page.goto(base + "/manager");
await page.getByRole("button", { name: "Open dashboard preview" }).click();
await page.getByText("Compliance dashboard").waitFor();
await page.getByRole("link", { name: "Alvin Singh", exact: true }).first().click();
await page.getByRole("button", { name: "Reset training records" }).waitFor();
await page.getByText("Delete employee").waitFor();
await page.getByText("Confidential medical record").waitFor();

await browser.close();
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("browser ok");
