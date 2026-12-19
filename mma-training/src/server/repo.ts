import "server-only";
import { randomUUID } from "node:crypto";
import { sql, type Sql } from "@/lib/db";
import { newInviteCode, packInvite } from "@/server/passphrase";
import { EXTERNAL_REQS, MODULES, moduleRequirement, requiredModuleIds } from "@/content/catalog";
import { isOfficeId, isRoleId, officeLabel, roleLabel, type OfficeId, type RoleId } from "@/content/practice";

export type Staff = {
  id: string;
  stage: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  office: OfficeId;
  role: RoleId;
  viewerSub: string;
};

type StaffRow = {
  id: string;
  stage: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string;
  office: string;
  role: string;
  viewer_sub: string;
};

const STAFF_FIELDS = "id, stage, full_name, first_name, last_name, email, office, role, viewer_sub";

function mapStaff(row: StaffRow): Staff | null {
  if (!isOfficeId(row.office) || !isRoleId(row.role)) return null;
  const firstName = row.first_name || "";
  const lastName = row.last_name || "";
  const combined = [firstName, lastName].filter(Boolean).join(" ");
  return {
    id: row.id,
    stage: row.stage,
    firstName,
    lastName,
    fullName: combined || row.full_name,
    email: row.email,
    office: row.office,
    role: row.role,
    viewerSub: row.viewer_sub || "",
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function legalName(firstName: string, lastName: string): string | null {
  const first = normalizeName(firstName);
  const last = normalizeName(lastName);
  if (first.length < 1 || last.length < 1 || first.length > 60 || last.length > 60) return null;
  const full = `${first} ${last}`;
  if (full.length > 120) return null;
  return full;
}

export async function getStaff(id: string): Promise<Staff | null> {
  const rows = await sql<StaffRow>(`select ${STAFF_FIELDS} from staff where id = $1`, [id]);
  return rows[0] ? mapStaff(rows[0]) : null;
}

export async function getStaffByEmail(stage: string, email: string): Promise<Staff | null> {
  const rows = await sql<StaffRow>(`select ${STAFF_FIELDS} from staff where stage = $1 and email = $2`, [stage, normalizeEmail(email)]);
  return rows[0] ? mapStaff(rows[0]) : null;
}

export async function upsertStaff(input: {
  stage: string;
  firstName: string;
  lastName: string;
  email: string;
  office: OfficeId;
  role: RoleId;
  viewerSub?: string;
}): Promise<Staff> {
  const email = normalizeEmail(input.email);
  const fullName = legalName(input.firstName, input.lastName);
  if (!fullName) throw new Error("A first and last name are required.");
  const firstName = normalizeName(input.firstName);
  const lastName = normalizeName(input.lastName);
  const viewerSub = input.viewerSub ?? "";
  const existing = await sql<StaffRow>(`select ${STAFF_FIELDS} from staff where stage = $1 and email = $2`, [input.stage, email]);
  if (existing[0]) {
    const rows = await sql<StaffRow>(
      `update staff set full_name = $1, first_name = $2, last_name = $3, office = $4, role = $5,
         viewer_sub = case when $6 = '' then viewer_sub else $6 end, updated_at = now()
       where id = $7
       returning ${STAFF_FIELDS}`,
      [fullName, firstName, lastName, input.office, input.role, viewerSub, existing[0].id],
    );
    const staff = mapStaff(rows[0]);
    if (!staff) throw new Error("Could not save the profile.");
    return staff;
  }
  const rows = await sql<StaffRow>(
    `insert into staff (id, stage, full_name, first_name, last_name, email, office, role, viewer_sub)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     returning ${STAFF_FIELDS}`,
    [randomUUID(), input.stage, fullName, firstName, lastName, email, input.office, input.role, viewerSub],
  );
  const staff = mapStaff(rows[0]);
  if (!staff) throw new Error("Could not save the profile.");
  return staff;
}

export type ModuleProgress = {
  moduleId: number;
  best: number | null;
  passed: boolean;
  attempts: number;
  attested: boolean;
  signedAtEt: string | null;
  signedName: string | null;
  attestedScore: number | null;
};

export async function progressFor(staffId: string): Promise<ModuleProgress[]> {
  const attempts = await sql<{ module_id: number; best: string | number; passed: boolean; attempts: string | number }>(
    `select module_id, max(score_percent) as best, bool_or(passed) as passed, count(*) as attempts
     from attempts where staff_id = $1 group by module_id`,
    [staffId],
  );
  const signed = await sql<{ module_id: number; signed_at_et: string; signed_name: string; best_score: string | number }>(
    "select module_id, signed_at_et, signed_name, best_score from attestations where staff_id = $1",
    [staffId],
  );
  const byAttempt = new Map(attempts.map((row) => [Number(row.module_id), row]));
  const bySign = new Map(signed.map((row) => [Number(row.module_id), row]));
  return MODULES.map((mod) => {
    const attempt = byAttempt.get(mod.id);
    const attestation = bySign.get(mod.id);
    return {
      moduleId: mod.id,
      best: attempt ? Number(attempt.best) : null,
      passed: Boolean(attempt?.passed),
      attempts: attempt ? Number(attempt.attempts) : 0,
      attested: Boolean(attestation),
      signedAtEt: attestation?.signed_at_et ?? null,
      signedName: attestation?.signed_name ?? null,
      attestedScore: attestation ? Number(attestation.best_score) : null,
    };
  });
}

export async function recordAttempt(staffId: string, moduleId: number, score: number, correct: number, total: number, passed: boolean): Promise<number> {
  await sql(
    `insert into attempts (id, staff_id, module_id, score_percent, correct_count, total_count, passed)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), staffId, moduleId, score, correct, total, passed],
  );
  const rows = await sql<{ best: string | number }>(
    "select max(score_percent) as best from attempts where staff_id = $1 and module_id = $2",
    [staffId, moduleId],
  );
  const best = Number(rows[0]?.best ?? score);
  if (passed) {
    await sql(
      "update attestations set best_score = $1 where staff_id = $2 and module_id = $3 and best_score < $1",
      [best, staffId, moduleId],
    );
  }
  return best;
}

export async function passingBest(staffId: string, moduleId: number): Promise<number | null> {
  const rows = await sql<{ best: string | number | null }>(
    "select max(score_percent) as best from attempts where staff_id = $1 and module_id = $2 and passed = true",
    [staffId, moduleId],
  );
  if (rows[0]?.best == null) return null;
  return Number(rows[0].best);
}

export async function saveReflections(staffId: string, moduleId: number, entries: { id: string; body: string }[]): Promise<void> {
  for (const entry of entries) {
    const body = entry.body.trim();
    if (!body) {
      await sql("delete from reflections where staff_id = $1 and module_id = $2 and prompt_id = $3", [
        staffId,
        moduleId,
        entry.id,
      ]);
      continue;
    }
    await sql(
      `insert into reflections (staff_id, module_id, prompt_id, body, updated_at)
       values ($1, $2, $3, $4, now())
       on conflict (staff_id, module_id, prompt_id)
       do update set body = excluded.body, updated_at = now()`,
      [staffId, moduleId, entry.id, body],
    );
  }
}

export async function reflectionsFor(staffId: string, moduleId: number): Promise<Record<string, string>> {
  const rows = await sql<{ prompt_id: string; body: string }>(
    "select prompt_id, body from reflections where staff_id = $1 and module_id = $2",
    [staffId, moduleId],
  );
  return Object.fromEntries(rows.map((row) => [row.prompt_id, row.body]));
}

export async function attestModule(
  q: Sql,
  input: {
    staffId: string;
    moduleId: number;
    signedName: string;
    signedAtIso: string;
    signedAtEt: string;
    bestScore: number;
    feedback: Record<string, string> | null;
    hepB: { election: string; alreadyDates: string; signedName: string } | null;
  },
): Promise<void> {
  const existing = await q<{ signed_at: string }>(
    "select signed_at from attestations where staff_id = $1 and module_id = $2",
    [input.staffId, input.moduleId],
  );
  if (existing[0]) {
    await q(
      "update attestations set best_score = greatest(best_score, $1) where staff_id = $2 and module_id = $3",
      [input.bestScore, input.staffId, input.moduleId],
    );
  } else {
    await q(
      `insert into attestations (staff_id, module_id, signed_name, signed_at, signed_at_et, best_score)
       values ($1, $2, $3, $4, $5, $6)`,
      [input.staffId, input.moduleId, input.signedName, input.signedAtIso, input.signedAtEt, input.bestScore],
    );
  }
  if (input.feedback) {
    await q(
      `insert into module_feedback (staff_id, module_id, payload)
       values ($1, $2, $3::jsonb)
       on conflict (staff_id, module_id) do update set payload = excluded.payload, created_at = now()`,
      [input.staffId, input.moduleId, JSON.stringify(input.feedback)],
    );
  }
  if (input.hepB) {
    await q(
      `insert into hep_b_elections (staff_id, election, already_dates, signed_name, signed_at, signed_at_et)
       values ($1, $2, $3, $4, $5, $6)
       on conflict (staff_id) do update set
         election = excluded.election,
         already_dates = excluded.already_dates,
         signed_name = excluded.signed_name,
         signed_at = excluded.signed_at,
         signed_at_et = excluded.signed_at_et`,
      [input.staffId, input.hepB.election, input.hepB.alreadyDates, input.hepB.signedName, input.signedAtIso, input.signedAtEt],
    );
  }
}

export type HepBRecord = {
  election: string;
  alreadyDates: string;
  signedName: string;
  signedAtEt: string;
};

export async function hepBFor(staffId: string): Promise<HepBRecord | null> {
  const rows = await sql<{ election: string; already_dates: string; signed_name: string; signed_at_et: string }>(
    "select election, already_dates, signed_name, signed_at_et from hep_b_elections where staff_id = $1",
    [staffId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    election: row.election,
    alreadyDates: row.already_dates,
    signedName: row.signed_name,
    signedAtEt: row.signed_at_et,
  };
}

export type MatrixCell = {
  requirement: "required" | "optional";
  best: number | null;
  passed: boolean;
  attested: boolean;
  signedAtEt: string | null;
};

export type RosterPerson = {
  staff: Staff;
  cells: MatrixCell[];
  requiredDone: number;
  requiredTotal: number;
  compliant: boolean;
  averageBest: number;
};

export async function roster(stage: string): Promise<RosterPerson[]> {
  const people = await sql<StaffRow>(
    `select ${STAFF_FIELDS} from staff where stage = $1 order by full_name asc limit 2000`,
    [stage],
  );
  const attempts = await sql<{ staff_id: string; module_id: number; best: string | number; passed: boolean }>(
    `select a.staff_id, a.module_id, max(a.score_percent) as best, bool_or(a.passed) as passed
     from attempts a join staff s on s.id = a.staff_id
     where s.stage = $1 group by a.staff_id, a.module_id`,
    [stage],
  );
  const signed = await sql<{ staff_id: string; module_id: number; signed_at_et: string }>(
    `select t.staff_id, t.module_id, t.signed_at_et
     from attestations t join staff s on s.id = t.staff_id
     where s.stage = $1`,
    [stage],
  );
  const attemptKey = new Map(attempts.map((row) => [`${row.staff_id}:${row.module_id}`, row]));
  const signKey = new Map(signed.map((row) => [`${row.staff_id}:${row.module_id}`, row]));
  const result: RosterPerson[] = [];
  for (const row of people) {
    const staff = mapStaff(row);
    if (!staff) continue;
    const required = new Set(requiredModuleIds(staff.role));
    const cells = MODULES.map((mod) => {
      const attempt = attemptKey.get(`${staff.id}:${mod.id}`);
      const attestation = signKey.get(`${staff.id}:${mod.id}`);
      return {
        requirement: moduleRequirement(staff.role, mod.id),
        best: attempt ? Number(attempt.best) : null,
        passed: Boolean(attempt?.passed),
        attested: Boolean(attestation),
        signedAtEt: attestation?.signed_at_et ?? null,
      } satisfies MatrixCell;
    });
    const requiredCells = cells.filter((cell, index) => required.has(MODULES[index].id));
    const requiredDone = requiredCells.filter((cell) => cell.attested).length;
    const averageBest =
      requiredCells.reduce((sum, cell) => sum + (cell.best ?? 0), 0) / Math.max(requiredCells.length, 1);
    result.push({
      staff,
      cells,
      requiredDone,
      requiredTotal: requiredCells.length,
      compliant: requiredDone === requiredCells.length,
      averageBest: Math.round(averageBest * 10) / 10,
    });
  }
  return result;
}

export function summarize(people: RosterPerson[]): { count: number; compliant: number; incomplete: number; averageBest: number | null } {
  if (people.length === 0) return { count: 0, compliant: 0, incomplete: 0, averageBest: null };
  const compliant = people.filter((person) => person.compliant).length;
  const averageBest = Math.round((people.reduce((sum, person) => sum + person.averageBest, 0) / people.length) * 10) / 10;
  return { count: people.length, compliant, incomplete: people.length - compliant, averageBest };
}

export async function resetStaff(stage: string, staffId: string): Promise<boolean> {
  const rows = await sql<{ id: string }>("select id from staff where id = $1 and stage = $2", [staffId, stage]);
  if (!rows[0]) return false;
  await sql("delete from attempts where staff_id = $1", [staffId]);
  await sql("delete from attestations where staff_id = $1", [staffId]);
  await sql("delete from reflections where staff_id = $1", [staffId]);
  await sql("delete from module_feedback where staff_id = $1", [staffId]);
  await sql("delete from hep_b_elections where staff_id = $1", [staffId]);
  await sql("delete from external_records where staff_id = $1", [staffId]);
  return true;
}

export async function deleteStaff(stage: string, staffId: string): Promise<boolean> {
  const rows = await sql<{ id: string }>("delete from staff where id = $1 and stage = $2 returning id", [staffId, stage]);
  return Boolean(rows[0]);
}

export type ExternalRecord = {
  requirementId: string;
  onFile: boolean;
  completedOn: string;
  expiresOn: string;
  verifiedBy: string;
};

export async function externalRecords(staffId: string): Promise<ExternalRecord[]> {
  const rows = await sql<{ requirement_id: string; on_file: boolean; completed_on: string; expires_on: string; verified_by: string }>(
    "select requirement_id, on_file, completed_on, expires_on, verified_by from external_records where staff_id = $1",
    [staffId],
  );
  return rows.map((row) => ({
    requirementId: row.requirement_id,
    onFile: row.on_file,
    completedOn: row.completed_on,
    expiresOn: row.expires_on,
    verifiedBy: row.verified_by,
  }));
}

export async function saveExternal(staffId: string, record: ExternalRecord): Promise<void> {
  if (!EXTERNAL_REQS.some((item) => item.id === record.requirementId)) return;
  await sql(
    `insert into external_records (staff_id, requirement_id, on_file, completed_on, expires_on, verified_by)
     values ($1, $2, $3, $4, $5, $6)
     on conflict (staff_id, requirement_id) do update set
       on_file = excluded.on_file,
       completed_on = excluded.completed_on,
       expires_on = excluded.expires_on,
       verified_by = excluded.verified_by`,
    [staffId, record.requirementId, record.onFile, record.completedOn, record.expiresOn, record.verifiedBy],
  );
}

export function csvCell(value: string): string {
  const guarded = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(guarded)) return `"${guarded.replace(/"/g, '""')}"`;
  return guarded;
}

export async function complianceCsv(stage: string): Promise<string> {
  const people = await roster(stage);
  const external = await sql<{ staff_id: string; requirement_id: string; on_file: boolean; completed_on: string; expires_on: string; verified_by: string }>(
    `select e.staff_id, e.requirement_id, e.on_file, e.completed_on, e.expires_on, e.verified_by
     from external_records e join staff s on s.id = e.staff_id where s.stage = $1`,
    [stage],
  );
  const externalKey = new Map(external.map((row) => [`${row.staff_id}:${row.requirement_id}`, row]));
  const headers = [
    "Name",
    "Email",
    "Office",
    "Role",
    "Status",
    "Required complete",
    "Required total",
    "Average best score",
  ];
  for (const mod of MODULES) {
    headers.push(
      `M${mod.id} requirement`,
      `M${mod.id} best score`,
      `M${mod.id} passed`,
      `M${mod.id} attested (Eastern Time)`,
    );
  }
  for (const item of EXTERNAL_REQS) {
    headers.push(`${item.title} applicable`, `${item.title} on file`, `${item.title} completed`, `${item.title} expires`, `${item.title} verified by`);
  }
  const lines = [headers.map(csvCell).join(",")];
  for (const person of people) {
    const cols = [
      person.staff.fullName,
      person.staff.email,
      officeLabel(person.staff.office),
      roleLabel(person.staff.role),
      person.compliant ? "Fully compliant" : "Incomplete",
      String(person.requiredDone),
      String(person.requiredTotal),
      person.averageBest.toFixed(1),
    ];
    person.cells.forEach((cell) => {
      cols.push(cell.requirement, cell.best == null ? "" : cell.best.toFixed(1), cell.passed ? "yes" : "no", cell.signedAtEt ?? "");
    });
    for (const item of EXTERNAL_REQS) {
      const applies = item.roles.includes(person.staff.role);
      const row = externalKey.get(`${person.staff.id}:${item.id}`);
      cols.push(applies ? "yes" : "no", row?.on_file ? "yes" : "no", row?.completed_on ?? "", row?.expires_on ?? "", row?.verified_by ?? "");
    }
    lines.push(cols.map(csvCell).join(","));
  }
  return lines.join("\n");
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((value) => value.trim() !== ""));
}

const ROLE_ALIASES: Record<string, RoleId> = {
  md: "md",
  physician: "md",
  "physician / md": "md",
  "physician/md": "md",
  pa: "pa",
  "physician assistant": "pa",
  "physician assistant / pa": "pa",
  "physician assistant/pa": "pa",
  ma: "ma",
  "medical assistant": "ma",
  "medical assistant / ma": "ma",
  "medical assistant/ma": "ma",
  "front desk": "front",
  front: "front",
  "back office": "back",
  back: "back",
  billing: "billing",
  admin: "admin",
};

const OFFICE_ALIASES: Record<string, OfficeId> = {
  manhattan: "manhattan",
  "new york": "manhattan",
  "forest hills": "forest_hills",
  forest_hills: "forest_hills",
  "forest-hills": "forest_hills",
};

export async function importCsv(stage: string, text: string): Promise<{ created: number; updated: number; errors: { line: number; message: string }[]; issued: { email: string; fullName: string; inviteCode: string }[] }> {
  const table = parseCsv(text);
  if (table.length < 2) return { created: 0, updated: 0, errors: [{ line: 1, message: "Add a header row and at least one person." }], issued: [] };
  const header = table[0].map((value) => value.trim().toLowerCase());
  const nameCol = header.indexOf("full_name") >= 0 ? header.indexOf("full_name") : header.indexOf("name");
  const emailCol = header.indexOf("email") >= 0 ? header.indexOf("email") : header.indexOf("work_email");
  const officeCol = header.indexOf("office");
  const roleCol = header.indexOf("role");
  if (nameCol < 0 || emailCol < 0 || officeCol < 0 || roleCol < 0) {
    return { created: 0, updated: 0, errors: [{ line: 1, message: "Header must include full_name, email, office, and role." }], issued: [] };
  }
  const data = table.slice(1, 501);
  let created = 0;
  let updated = 0;
  const issued: { email: string; fullName: string; inviteCode: string }[] = [];
  const errors: { line: number; message: string }[] = [];
  for (let i = 0; i < data.length; i += 1) {
    const line = data[i];
    const lineNo = i + 2;
    const fullName = normalizeName(line[nameCol] ?? "");
    const email = normalizeEmail(line[emailCol] ?? "");
    const office = OFFICE_ALIASES[(line[officeCol] ?? "").trim().toLowerCase()];
    const role = ROLE_ALIASES[(line[roleCol] ?? "").trim().toLowerCase()];
    const space = fullName.indexOf(" ");
    const firstName = space > 0 ? fullName.slice(0, space) : "";
    const lastName = space > 0 ? fullName.slice(space + 1) : "";
    if (!legalName(firstName, lastName)) {
      errors.push({ line: lineNo, message: "Enter a first and last name in full_name." });
      continue;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      errors.push({ line: lineNo, message: "Work email is not valid." });
      continue;
    }
    if (!office) {
      errors.push({ line: lineNo, message: "Office must be Manhattan or Forest Hills." });
      continue;
    }
    if (!role) {
      errors.push({ line: lineNo, message: "Role is not one of the practice roles." });
      continue;
    }
    const before = await sql<{ id: string }>("select id from staff where stage = $1 and email = $2", [stage, email]);
    if (before[0]) {
      await sql(
        `update staff set full_name = $1, first_name = $2, last_name = $3, office = $4, role = $5, updated_at = now() where id = $6`,
        [legalName(firstName, lastName), firstName, lastName, office, role, before[0].id],
      );
      updated += 1;
    } else {
      const inviteCode = newInviteCode();
      await sql(
        `insert into staff (id, stage, full_name, first_name, last_name, email, office, role, viewer_sub, passphrase_hash, passphrase_salt, passphrase_version, invite_code)
         values ($1, $2, $3, $4, $5, $6, $7, $8, '', '', '', 0, $9)`,
        [randomUUID(), stage, legalName(firstName, lastName), firstName, lastName, email, office, role, packInvite(inviteCode)],
      );
      issued.push({ email, fullName: legalName(firstName, lastName) ?? "", inviteCode });
      created += 1;
    }
  }
  if (table.length > 501) errors.push({ line: 502, message: "Only the first 500 people were imported." });
  return { created, updated, errors, issued };
}
