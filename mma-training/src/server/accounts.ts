import "server-only";
import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { hashPassphrase, newInviteCode, verifyPassphrase } from "@/server/passphrase";
import { codeMatches, managerSetupSecret } from "@/server/manager-auth";
import { getStaff, getStaffByEmail, legalName, normalizeEmail, normalizeName, type Staff } from "@/server/repo";
import type { OfficeId, RoleId } from "@/content/practice";

export type ManagerAccount = {
  id: string;
  stage: string;
  email: string;
  fullName: string;
};

export const PRIMARY_MANAGER_EMAIL = "pm2@mmedicalarts.com";

type ManagerRow = {
  id: string;
  stage: string;
  email: string;
  full_name: string;
  passphrase_hash: string;
  passphrase_salt: string;
  is_primary: boolean;
};

function mapManager(row: ManagerRow): ManagerAccount {
  return { id: row.id, stage: row.stage, email: row.email, fullName: row.full_name };
}

export async function countManagers(stage: string): Promise<number> {
  const rows = await sql<{ n: string | number }>("select count(*) as n from managers where stage = $1", [stage]);
  return Number(rows[0]?.n ?? 0);
}

export async function getManager(id: string): Promise<ManagerAccount | null> {
  const rows = await sql<ManagerRow>("select id, stage, email, full_name, passphrase_hash, passphrase_salt, is_primary from managers where id = $1", [id]);
  return rows[0] ? mapManager(rows[0]) : null;
}

export async function createManager(input: { stage: string; fullName: string; email: string; passphrase: string }): Promise<ManagerAccount> {
  const email = normalizeEmail(input.email);
  if (email === PRIMARY_MANAGER_EMAIL) throw new Error("The primary manager account is already configured.");
  const fullName = normalizeName(input.fullName);
  const { hash, salt } = hashPassphrase(input.passphrase);
  const rows = await sql<ManagerRow>(
    `insert into managers (id, stage, email, full_name, passphrase_hash, passphrase_salt, is_primary)
     values ($1, $2, $3, $4, $5, $6, false)
     returning id, stage, email, full_name, passphrase_hash, passphrase_salt, is_primary`,
    [randomUUID(), input.stage, email, fullName, hash, salt],
  );
  return mapManager(rows[0]);
}

export async function listManagers(stage: string): Promise<(ManagerAccount & { primary: boolean })[]> {
  const rows = await sql<ManagerRow>(
    "select id, stage, email, full_name, passphrase_hash, passphrase_salt, is_primary from managers where stage = $1 order by is_primary desc, full_name asc",
    [stage],
  );
  return rows.map((row) => ({ ...mapManager(row), primary: row.is_primary }));
}

export async function removeManager(stage: string, id: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    "delete from managers where id = $1 and stage = $2 and is_primary = false returning id",
    [id, stage],
  );
  return Boolean(rows[0]);
}

export async function loginManager(stage: string, email: string, passphrase: string): Promise<ManagerAccount | null> {
  const rows = await sql<ManagerRow>(
    "select id, stage, email, full_name, passphrase_hash, passphrase_salt, is_primary from managers where stage = $1 and email = $2",
    [stage, normalizeEmail(email)],
  );
  const row = rows[0];
  const secret = managerSetupSecret();
  if (!row) {
    if (secret) codeMatches(passphrase, secret);
    verifyPassphrase(passphrase, "aa".repeat(32), "bb".repeat(16));
    return null;
  }
  if (row.is_primary || row.email === PRIMARY_MANAGER_EMAIL) {
    if (!secret || !codeMatches(passphrase, secret)) return null;
    return mapManager(row);
  }
  if (!verifyPassphrase(passphrase, row.passphrase_hash, row.passphrase_salt)) return null;
  return mapManager(row);
}

export async function writeAudit(input: {
  stage: string;
  manager: ManagerAccount;
  action: string;
  target?: string;
  detail?: string;
}): Promise<void> {
  await sql(
    `insert into audit_events (id, stage, manager_id, manager_email, action, target, detail)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), input.stage, input.manager.id, input.manager.email, input.action, input.target ?? "", (input.detail ?? "").slice(0, 500)],
  );
}

export type AuditEvent = { action: string; target: string; detail: string; managerEmail: string; createdAt: string };

export async function recentAudit(stage: string): Promise<AuditEvent[]> {
  const rows = await sql<{ action: string; target: string; detail: string; manager_email: string; created_at: string }>(
    `select action, target, detail, manager_email, created_at from audit_events
     where stage = $1 order by created_at desc limit 25`,
    [stage],
  );
  return rows.map((row) => ({
    action: row.action,
    target: row.target,
    detail: row.detail,
    managerEmail: row.manager_email,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

type Cred = { hash: string; salt: string; version: number };

async function credential(staffId: string): Promise<Cred | null> {
  const rows = await sql<{ passphrase_hash: string; passphrase_salt: string; passphrase_version: number | string }>(
    "select passphrase_hash, passphrase_salt, passphrase_version from staff where id = $1",
    [staffId],
  );
  if (!rows[0]) return null;
  return { hash: rows[0].passphrase_hash, salt: rows[0].passphrase_salt, version: Number(rows[0].passphrase_version) };
}

export async function staffPassphraseVersion(staffId: string): Promise<number> {
  return (await credential(staffId))?.version ?? 0;
}

export async function redeemOrResume(input: {
  stage: string;
  firstName: string;
  lastName: string;
  email: string;
  office: OfficeId;
  role: RoleId;
  passphrase: string;
  inviteCode: string;
}): Promise<{ ok: true; staff: Staff } | { ok: false; error: string }> {
  const email = normalizeEmail(input.email);
  const fullName = legalName(input.firstName, input.lastName);
  if (!fullName) return { ok: false, error: "Enter both a first name and a last name." };
  if (input.passphrase.length < 8 || input.passphrase.length > 80) {
    return { ok: false, error: "Choose a personal passphrase of at least 8 characters." };
  }
  const existing = await getStaffByEmail(input.stage, email);
  if (!existing || existing.stage !== input.stage) {
    return { ok: false, error: "That work email is not on the roster. Ask a manager for an invite code." };
  }
  const rows = await sql<{ invite_code: string; passphrase_hash: string; passphrase_salt: string }>(
    "select invite_code, passphrase_hash, passphrase_salt from staff where id = $1",
    [existing.id],
  );
  const row = rows[0];
  if (!row) return { ok: false, error: "That work email is not on the roster. Ask a manager for an invite code." };
  const invite = input.inviteCode.trim().toUpperCase();
  const storedInvite = row.invite_code.trim().toUpperCase();
  if (row.passphrase_hash) {
    if (!verifyPassphrase(input.passphrase, row.passphrase_hash, row.passphrase_salt)) {
      return { ok: false, error: "That personal passphrase does not match this work email." };
    }
  } else if (!storedInvite || !invite || !codeMatches(invite, storedInvite)) {
    return { ok: false, error: "Enter the invite code your manager gave you for this work email." };
  }
  const next = row.passphrase_hash ? null : hashPassphrase(input.passphrase);
  if (next) {
    await sql(
      `update staff set full_name = $1, first_name = $2, last_name = $3, office = $4, role = $5,
         passphrase_hash = $6, passphrase_salt = $7, passphrase_version = passphrase_version + 1,
         invite_code = '', updated_at = now()
       where id = $8`,
      [fullName, normalizeName(input.firstName), normalizeName(input.lastName), input.office, input.role, next.hash, next.salt, existing.id],
    );
  } else {
    await sql(
      `update staff set full_name = $1, first_name = $2, last_name = $3, office = $4, role = $5, updated_at = now() where id = $6`,
      [fullName, normalizeName(input.firstName), normalizeName(input.lastName), input.office, input.role, existing.id],
    );
  }
  const staff = await getStaff(existing.id);
  if (!staff) return { ok: false, error: "Could not open your profile." };
  return { ok: true, staff };
}

export async function provisionStaff(input: {
  stage: string;
  firstName: string;
  lastName: string;
  email: string;
  office: OfficeId;
  role: RoleId;
}): Promise<{ id: string; created: boolean; inviteCode: string | null; email: string; fullName: string }> {
  const email = normalizeEmail(input.email);
  const fullName = legalName(input.firstName, input.lastName);
  if (!fullName) throw new Error("A first and last name are required.");
  const existing = await getStaffByEmail(input.stage, email);
  if (existing) {
    await sql(
      `update staff set full_name = $1, first_name = $2, last_name = $3, office = $4, role = $5, updated_at = now() where id = $6`,
      [fullName, normalizeName(input.firstName), normalizeName(input.lastName), input.office, input.role, existing.id],
    );
    const invite = await sql<{ invite_code: string; passphrase_hash: string }>(
      "select invite_code, passphrase_hash from staff where id = $1",
      [existing.id],
    );
    const code = invite[0]?.passphrase_hash ? null : invite[0]?.invite_code || null;
    return { id: existing.id, created: false, inviteCode: code, email, fullName };
  }
  const inviteCode = newInviteCode();
  const id = randomUUID();
  await sql(
    `insert into staff (id, stage, full_name, first_name, last_name, email, office, role, viewer_sub, passphrase_hash, passphrase_salt, passphrase_version, invite_code)
     values ($1, $2, $3, $4, $5, $6, $7, $8, '', '', '', 0, $9)`,
    [id, input.stage, fullName, normalizeName(input.firstName), normalizeName(input.lastName), email, input.office, input.role, inviteCode],
  );
  return { id, created: true, inviteCode, email, fullName };
}

export async function staffInvite(staffId: string): Promise<{ code: string; redeemed: boolean } | null> {
  const rows = await sql<{ invite_code: string; passphrase_hash: string }>(
    "select invite_code, passphrase_hash from staff where id = $1",
    [staffId],
  );
  if (!rows[0]) return null;
  return { code: rows[0].invite_code, redeemed: rows[0].passphrase_hash !== "" };
}

export async function reissueInvite(staffId: string): Promise<string | null> {
  const staff = await getStaff(staffId);
  if (!staff) return null;
  const inviteCode = newInviteCode();
  await sql(
    `update staff set invite_code = $1, passphrase_hash = '', passphrase_salt = '', passphrase_version = passphrase_version + 1, updated_at = now()
     where id = $2`,
    [inviteCode, staffId],
  );
  return inviteCode;
}
