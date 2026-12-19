export const PRACTICE = {
  name: "Manhattan Medical Arts",
  line: "Primary care · New York",
  year: 2026,
  manager: "Alvin Singh",
  managerTitle: "Practice Manager",
  email: "alvin@mmedicalarts.com",
  phone: "973-897-8287",
  anonymous: "ops@mmedicalarts.com",
  ehr: "eClinicalWorks (eCW)",
  trainer: "Dr. Syra Hanif, MD",
  offices: [
    { id: "manhattan", label: "Manhattan", address: "492 6th Ave, New York, NY 10011" },
    { id: "forest_hills", label: "Forest Hills", address: "112-14 Austin St, Forest Hills, NY 11375" },
  ],
} as const;

export const PASSING_PERCENT = 80;

export type OfficeId = (typeof PRACTICE.offices)[number]["id"];

export const ROLES = [
  { id: "md", label: "Physician / MD" },
  { id: "pa", label: "Physician Assistant / PA" },
  { id: "ma", label: "Medical Assistant / MA" },
  { id: "front", label: "Front Desk" },
  { id: "back", label: "Back Office" },
  { id: "billing", label: "Billing" },
  { id: "admin", label: "Admin" },
] as const;

export type RoleId = (typeof ROLES)[number]["id"];

export function officeLabel(id: string): string {
  return PRACTICE.offices.find((o) => o.id === id)?.label ?? id;
}

export function roleLabel(id: string): string {
  return ROLES.find((r) => r.id === id)?.label ?? id;
}

export function isOfficeId(value: string): value is OfficeId {
  return PRACTICE.offices.some((o) => o.id === value);
}

export function isRoleId(value: string): value is RoleId {
  return ROLES.some((r) => r.id === value);
}
