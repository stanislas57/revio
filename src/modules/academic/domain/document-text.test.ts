import { describe, expect, it } from "vitest";
import { MAX_FILE_BYTES, readDocumentText } from "./document-text";

/** Invented one-page PDF, hand-made. `content` is the page's drawing instructions. */
function pdf(content: string): Blob {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += `${String(off).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([out]);
}

describe("readDocumentText", () => {
  it("reads the text layer of a PDF, one line per line", async () => {
    const content = ["Mathematiques coef 4 14,5", "Anglais coef 2 12"]
      .map((l, i) => `BT /F1 12 Tf 50 ${750 - i * 20} Td (${l}) Tj ET`)
      .join("\n");
    expect(await readDocumentText(pdf(content))).toEqual({
      ok: true,
      text: "Mathematiques coef 4 14,5\nAnglais coef 2 12",
    });
  });

  it("says that a PDF made only of drawings is a scan", async () => {
    expect(await readDocumentText(pdf("50 50 400 600 re f"))).toEqual({ ok: false, reason: "scan" });
  });

  it("refuses a file over the limit without reading it", async () => {
    const huge = { size: MAX_FILE_BYTES + 1 } as Blob;
    expect(await readDocumentText(huge)).toEqual({ ok: false, reason: "too_big" });
  });

  it("refuses a binary file and a broken PDF", async () => {
    expect(await readDocumentText(new Blob([new Uint8Array([0x89, 0x50, 0, 0])]))).toEqual({
      ok: false,
      reason: "unsupported",
    });
    expect(await readDocumentText(new Blob(["%PDF-1.4 broken"]))).toEqual({
      ok: false,
      reason: "unreadable",
    });
  });

  it("reads a CSV saved in the old Windows encoding", async () => {
    const latin1 = new Uint8Array([...Buffer.from("Matière;Coef;Note", "latin1")]);
    expect(await readDocumentText(new Blob([latin1]))).toEqual({ ok: true, text: "Matière;Coef;Note" });
  });
});
