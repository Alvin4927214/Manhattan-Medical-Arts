import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { moduleById } from "@/content/catalog";
import { PRACTICE, officeLabel, roleLabel } from "@/content/practice";
import type { Staff } from "@/server/repo";

const forest = rgb(0.106, 0.227, 0.184);
const copper = rgb(0.61, 0.357, 0.235);
const ink = rgb(0.11, 0.14, 0.125);
const muted = rgb(0.35, 0.39, 0.36);

function wrap(text: string, widthOf: (line: string) => number, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (widthOf(next) > max && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function certificatePdf(input: {
  staff: Staff;
  moduleId: number;
  score: number;
  signedName: string;
  signedAtEt: string;
}): Promise<Uint8Array> {
  const mod = moduleById(input.moduleId);
  if (!mod) throw new Error("Unknown module.");
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  page.drawRectangle({ x: 0, y: 742, width: 612, height: 50, color: forest });
  page.drawRectangle({ x: 0, y: 736, width: 612, height: 6, color: copper });
  page.drawText(PRACTICE.name, { x: 48, y: 762, size: 16, font: bold, color: rgb(1, 1, 1) });
  page.drawText("Certificate of Completion  ·  2026", { x: 330, y: 762, size: 11, font: regular, color: rgb(0.93, 0.88, 0.8) });

  page.drawText("This certifies that", { x: 48, y: 690, size: 12, font: italic, color: muted });
  page.drawText(input.staff.fullName, { x: 48, y: 658, size: 26, font: bold, color: forest });
  page.drawText(`${roleLabel(input.staff.role)}  ·  ${officeLabel(input.staff.office)}`, {
    x: 48,
    y: 632,
    size: 12,
    font: regular,
    color: ink,
  });
  page.drawText("completed the in-house module", { x: 48, y: 596, size: 12, font: italic, color: muted });
  const titleLines = wrap(mod.title, (line) => bold.widthOfTextAtSize(line, 18), 500);
  let y = 568;
  for (const line of titleLines) {
    page.drawText(line, { x: 48, y, size: 18, font: bold, color: ink });
    y -= 24;
  }
  y -= 8;
  page.drawText(`Best score ${input.score.toFixed(1)}%    Passing threshold 80%`, { x: 48, y, size: 12, font: regular, color: ink });
  y -= 28;
  page.drawText("Electronic attestation", { x: 48, y, size: 11, font: bold, color: copper });
  y -= 18;
  page.drawText(`Signed by ${input.signedName}`, { x: 48, y, size: 12, font: regular, color: ink });
  y -= 16;
  page.drawText(input.signedAtEt, { x: 48, y, size: 11, font: regular, color: muted });
  y -= 36;

  const notes = [
    "This certificate records completion of Manhattan Medical Arts in-house staff training. It is not a professional license, a registration, or a certificate issued by the New York State Education Department, the New York State Department of Health, or another approved external provider.",
  ];
  if (input.moduleId === 1) {
    notes.push("Module 1 is the practice’s interactive annual sexual-harassment training record. It does not replace a complaint filed with the Division of Human Rights, the EEOC, or the NYC Commission on Human Rights.");
  }
  if (input.moduleId === 3) {
    notes.push("This record does not by itself satisfy OSHA 29 CFR 1910.1030(g)(2)(vii)(N). A live question-and-answer session with a knowledgeable trainer (Dr. Syra Hanif, MD, or another qualified trainer) is still required. Any hepatitis B vaccine election is kept in the confidential medical record and is not printed on this certificate.");
  }
  if (input.moduleId === 8) {
    notes.push("This module does not satisfy the NYSED-approved infection control and barrier precautions coursework required for physicians, physician assistants, and nurses under Public Health Law §239 and Education Law §6505-b.");
  }
  if (input.moduleId === 9) {
    notes.push("National medical-assistant certification does not expand the tasks an unlicensed person may perform in New York.");
  }
  notes.push(`${PRACTICE.managerTitle}: ${PRACTICE.manager}. Questions: ${PRACTICE.email}.`);
  notes.push(`Manhattan: ${PRACTICE.offices[0].address}. Forest Hills: ${PRACTICE.offices[1].address}.`);
  notes.push("Reference training materials, December 2026. This certificate is not legal advice.");

  for (const note of notes) {
    const lines = wrap(note, (line) => regular.widthOfTextAtSize(line, 9), 516);
    for (const line of lines) {
      if (y < 56) break;
      page.drawText(line, { x: 48, y, size: 9, font: regular, color: muted });
      y -= 12;
    }
    y -= 6;
  }

  page.drawRectangle({ x: 0, y: 0, width: 612, height: 28, color: forest });
  page.drawText("Manhattan Medical Arts  ·  Staff Compliance Training 2026", {
    x: 48,
    y: 10,
    size: 9,
    font: regular,
    color: rgb(0.93, 0.88, 0.8),
  });
  return doc.save();
}
