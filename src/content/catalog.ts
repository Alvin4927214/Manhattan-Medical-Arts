import type { RoleId } from "./practice";

export type ModuleMeta = {
  id: number;
  slug: string;
  title: string;
  short: string;
  minutes: string;
  frequency: string;
  audience: string;
};

export const MODULES: ModuleMeta[] = [
  {
    id: 1,
    slug: "sexual-harassment",
    title: "Sexual Harassment Prevention (NYS + NYC)",
    short: "Interactive annual training under the NYS model policy and the NYC Stop Sexual Harassment Act.",
    minutes: "60–75 min",
    frequency: "Every year, and as soon as possible after hire",
    audience: "Every employee, including part-time, temporary, supervisors, and providers.",
  },
  {
    id: 2,
    slug: "hipaa",
    title: "HIPAA Privacy & Security",
    short: "Privacy Rule, Security Rule, and breach reporting, with front desk and eClinicalWorks practices.",
    minutes: "45–60 min",
    frequency: "At hire, before eCW access, and an annual refresher",
    audience: "Everyone who sees patient information or uses eCW.",
  },
  {
    id: 3,
    slug: "bloodborne",
    title: "OSHA Bloodborne Pathogens",
    short: "Exposure control, safer sharps, PPE, the hepatitis B vaccine offer, and post-exposure steps.",
    minutes: "60 min",
    frequency: "Before the first exposure-prone task, then at least annually",
    audience: "Clinical staff, anyone who cleans rooms or handles specimens, and front desk staff who receive specimens.",
  },
  {
    id: 4,
    slug: "hazcom",
    title: "Hazard Communication (GHS & SDS)",
    short: "Labels, pictograms, Safety Data Sheets, and the chemicals used in our offices.",
    minutes: "30 min",
    frequency: "At initial assignment and when a new chemical hazard is introduced",
    audience: "Anyone who uses or could be exposed to disinfectants, bleach, alcohol, or formalin.",
  },
  {
    id: 5,
    slug: "compliance",
    title: "Fraud, Waste & Abuse / Compliance",
    short: "False Claims Act, Anti-Kickback, Stark, exclusion screening, and how to report.",
    minutes: "45 min",
    frequency: "Within 90 days of hire, then annually",
    audience: "All staff who touch care, documentation, or claims.",
  },
  {
    id: 6,
    slug: "emergency",
    title: "Workplace Safety & Emergency Procedures",
    short: "RACE and PASS, medical emergencies, active threats, and the NY HERO Act plan.",
    minutes: "40 min",
    frequency: "At hire, when duties or the plan change, and reviewed each year",
    audience: "Every employee at both offices.",
  },
  {
    id: 7,
    slug: "violence",
    title: "Workplace Violence Prevention & De-escalation",
    short: "Warning signs, calm language, safe positioning, and same-day reporting.",
    minutes: "30 min",
    frequency: "At hire and annually",
    audience: "All staff, with extra attention to the front desk, phone, billing, and MAs.",
  },
  {
    id: 8,
    slug: "infection",
    title: "Infection Control Basics",
    short: "Standard Precautions, hand hygiene, respiratory hygiene, and safe injection basics.",
    minutes: "30 min",
    frequency: "At hire and annually",
    audience: "All staff, including front desk and administrative staff.",
  },
  {
    id: 9,
    slug: "ma-scope",
    title: "Medical Assistant Scope of Practice (NY)",
    short: "What unlicensed MAs may and may not do in New York, including vaccines and triage.",
    minutes: "30 min",
    frequency: "At hire, before clinical tasks, and annually",
    audience: "Medical assistants, and physicians, PAs, and managers who delegate tasks.",
  },
];

const CLINICAL: RoleId[] = ["md", "pa", "ma"];
const EXPOSURE: RoleId[] = ["md", "pa", "ma", "front", "back", "admin"];

/** Modules this role must finish for a fully compliant record. */
export function requiredModuleIds(role: RoleId): number[] {
  const everyone = [1, 2, 5, 6, 7, 8];
  if (role === "billing") return everyone;
  if (role === "front" || role === "back") return [...everyone, 3, 4];
  if (CLINICAL.includes(role) || role === "admin") return [...everyone, 3, 4, 9];
  return everyone;
}

export function moduleRequirement(role: RoleId, moduleId: number): "required" | "optional" {
  return requiredModuleIds(role).includes(moduleId) ? "required" : "optional";
}

export type ExternalReq = {
  id: string;
  title: string;
  law: string;
  frequency: string;
  who: string;
  roles: RoleId[];
  href: string;
  note: string;
};

export const EXTERNAL_REQS: ExternalReq[] = [
  {
    id: "child-abuse",
    title: "Child abuse identification and reporting (2 hours)",
    law: "Education Law §6507(3)(a)",
    frequency: "Once, before licensure. Obtain proof at hire.",
    who: "Physicians. Not medical assistants or front desk.",
    roles: ["md"],
    href: "https://www.op.nysed.gov/about/training-continuing-education/mandated-training-related-child-abuse",
    note: "PAs are mandated reporters (SSL §413) but are not on NYSED’s coursework list. Confirm that point before treating the course as required for a PA.",
  },
  {
    id: "child-abuse-update",
    title: "Updated mandated-reporter curriculum (or 15-minute addendum)",
    law: "SSL §413(6); Chapter 25 of 2024",
    frequency: "One time. The November 17, 2026 deadline has passed: confirm completion now.",
    who: "Mandated reporters on staff: physicians and PAs.",
    roles: ["md", "pa"],
    href: "https://www.op.nysed.gov/about/training-continuing-education/mandated-training-related-child-abuse",
    note: "Staff trained between November 1, 2022 and August 31, 2025 may complete the 15-minute addendum instead of the full updated course.",
  },
  {
    id: "nysed-infection",
    title: "NYSED-approved infection control and barrier precautions",
    law: "Public Health Law §239; Education Law §6505-b",
    frequency: "Every 4 years. New licensees within 90 days if schooling did not cover it.",
    who: "Physicians and PAs. Not medical assistants or front desk.",
    roles: ["md", "pa"],
    href: "https://www.op.nysed.gov/mandated-training/mandated-training-related-infection-control",
    note: "Module 8 in this portal does not satisfy this requirement.",
  },
  {
    id: "prescriber",
    title: "Mandatory prescriber education (pain, palliative care, addiction) and NEAT attestation",
    law: "Public Health Law §3309-a",
    frequency: "Every 3 years. New DEA registrants within 1 year.",
    who: "Prescribers with a DEA registration: physicians and PAs.",
    roles: ["md", "pa"],
    href: "https://www.health.ny.gov/professionals/narcotic/mandatory_prescriber_education/",
    note: "Attest completion in the Narcotic Education Attestation Tracker (NEAT).",
  },
  {
    id: "bls",
    title: "BLS/CPR certification (American Heart Association or American Red Cross)",
    law: "Best practice and payer / carrier expectation",
    frequency: "Every 2 years.",
    who: "Clinical staff: physicians, PAs, and medical assistants.",
    roles: ["md", "pa", "ma"],
    href: "https://cpr.heart.org/",
    note: "Keep the card or eCard in the employee file.",
  },
  {
    id: "cma",
    title: "CMA (AAMA) recertification",
    law: "Employer and payer standard, if you hold the credential",
    frequency: "Every 60 months: 60 CEUs or re-examination.",
    who: "Medical assistants who hold CMA (AAMA).",
    roles: ["ma"],
    href: "https://www.aama-ntl.org/certification/recertification",
    note: "Skip this row if you do not hold CMA (AAMA). National certification does not expand New York scope of practice.",
  },
  {
    id: "ccma",
    title: "CCMA (NHA) renewal",
    law: "Employer and payer standard, if you hold the credential",
    frequency: "Every 2 years: 10 continuing-education credits.",
    who: "Medical assistants who hold CCMA (NHA).",
    roles: ["ma"],
    href: "https://www.nhanow.com/stay-certified",
    note: "Skip this row if you do not hold CCMA (NHA).",
  },
  {
    id: "radtech",
    title: "Radiologic technologist license, registration, and continuing education",
    law: "Public Health Law Article 35; 10 NYCRR 89.20",
    frequency: "Biennial registration if a location performs X-ray. Confirm the period with the Department of Health.",
    who: "Only staff who perform X-ray. Not a routine requirement for primary care roles that do not take X-rays.",
    roles: [],
    href: "https://www.health.ny.gov/professionals/doctors/radiological/faq_radtech.htm",
    note: "Track this only if the office adds radiography.",
  },
];

export function externalForRole(role: RoleId): ExternalReq[] {
  return EXTERNAL_REQS.filter((item) => item.roles.includes(role));
}

export function moduleById(id: number): ModuleMeta | undefined {
  return MODULES.find((m) => m.id === id);
}

export const LICENSE_RENEWALS = [
  "Physicians: medical license registration every 2 years.",
  "Physician assistants: registration every 3 years.",
  "DEA registration: every 3 years, for prescribers who hold one.",
];
