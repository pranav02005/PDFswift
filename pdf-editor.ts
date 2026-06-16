import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { TextItem, AddedTextItem, TextEditSupport } from "@/types/pdf";
import { hexToRgb, generateId } from "./utils";

export async function extractTextItems(
  pageProxy: import("pdfjs-dist").PDFPageProxy,
  pageNumber: number
): Promise<TextItem[]> {
  const textContent = await pageProxy.getTextContent();
  const viewport = pageProxy.getViewport({ scale: 1 });

  return textContent.items
    .filter((item): item is import("pdfjs-dist").TextItem => "str" in item)
    .map((item, idx) => {
      const tx = item.transform;
      // PDF transform: [a, b, c, d, e, f] where e=x, f=y (bottom-left origin)
      const x = tx[4];
      const y = viewport.height - tx[5]; // flip to top-left origin
      const fontSize = Math.abs(tx[3]) || Math.abs(tx[0]) || 12;
      const width = item.width || item.str.length * fontSize * 0.6;
      const height = item.height || fontSize * 1.2;

      return {
        id: `${pageNumber}-${idx}-${generateId()}`,
        text: item.str,
        x,
        y: y - height,
        width,
        height,
        fontSize,
        fontName: item.fontName || "unknown",
        pageNumber,
        transform: tx,
      } satisfies TextItem;
    })
    .filter((item) => item.text.trim().length > 0);
}

export async function detectTextEditSupport(
  pdfBytes: ArrayBuffer
): Promise<TextEditSupport> {
  try {
    const pdfDoc = await PDFDocument.load(pdfBytes, {
      ignoreEncryption: false,
    });

    if (pdfDoc.isEncrypted) return "none";

    const pages = pdfDoc.getPages();
    if (pages.length === 0) return "none";

    // Check if there are any fonts embedded — a proxy for editability
    const firstPage = pages[0];
    const resources = firstPage.node.Resources();
    if (!resources) return "partial";

    return "partial"; // We always attempt partial editing
  } catch {
    return "none";
  }
}

/**
 * Applies text replacements using pdf-lib overlay strategy.
 * True font-matching text editing in browser is not fully possible without
 * the original font metrics, so we use a "white-out + re-type" approach.
 * This preserves layout but may change font rendering slightly.
 */
export async function applyTextEdits(
  pdfBytes: ArrayBuffer,
  editedTexts: Record<string, string>,
  originalItems: TextItem[],
  addedTexts: AddedTextItem[],
  pageOrder: number[],
  deletedPages: Set<number>,
  rotations: Record<number, number>
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  pdfDoc.registerFontkit(
    (await import("@pdf-lib/fontkit")).default as Parameters<
      typeof pdfDoc.registerFontkit
    >[0]
  );

  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const courier = await pdfDoc.embedFont(StandardFonts.Courier);

  const pages = pdfDoc.getPages();

  // Apply rotations
  for (const [pageIdx, rotation] of Object.entries(rotations)) {
    const idx = parseInt(pageIdx);
    if (idx < pages.length) {
      const page = pages[idx];
      const currentRot = page.getRotation().angle;
      page.setRotation({ type: "degrees" as const, angle: (currentRot + rotation) % 360 });
    }
  }

  // Apply text edits with white-box overlay
  const editEntries = Object.entries(editedTexts);
  if (editEntries.length > 0) {
    for (const [itemId, newText] of editEntries) {
      const original = originalItems.find((i) => i.id === itemId);
      if (!original) continue;

      const pageIdx = original.pageNumber - 1;
      if (pageIdx >= pages.length) continue;
      const page = pages[pageIdx];
      const { height: pageHeight } = page.getSize();

      // White-out the original text region
      page.drawRectangle({
        x: original.x - 1,
        y: pageHeight - original.y - original.height - 2,
        width: original.width + 4,
        height: original.height + 4,
        color: rgb(1, 1, 1),
        borderWidth: 0,
      });

      // Choose best matching standard font
      const font = pickFont(original.fontName, { helvetica, helveticaBold, timesRoman, courier });

      // Draw replacement text
      const fontSize = Math.max(original.fontSize, 6);
      page.drawText(newText, {
        x: original.x,
        y: pageHeight - original.y - original.height + fontSize * 0.15,
        size: fontSize,
        font,
        color: rgb(0, 0, 0),
      });
    }
  }

  // Add new text overlays
  for (const added of addedTexts) {
    const pageIdx = added.pageNumber - 1;
    if (pageIdx >= pages.length) continue;
    const page = pages[pageIdx];
    const { height: pageHeight } = page.getSize();
    const [r, g, b] = hexToRgb(added.color);

    page.drawText(added.text, {
      x: added.x,
      y: pageHeight - added.y,
      size: added.fontSize,
      font: helvetica,
      color: rgb(r, g, b),
    });
  }

  // Handle page reordering and deletion
  const hasDeletions = deletedPages.size > 0;
  const hasReorder = pageOrder.some((p, i) => p !== i);

  if (hasDeletions || hasReorder) {
    const newDoc = await PDFDocument.create();
    newDoc.registerFontkit(
      (await import("@pdf-lib/fontkit")).default as Parameters<
        typeof newDoc.registerFontkit
      >[0]
    );

    const sourcePages = await newDoc.copyPages(pdfDoc, pageOrder.filter((i) => !deletedPages.has(i)));
    for (const page of sourcePages) {
      newDoc.addPage(page);
    }

    return newDoc.save();
  }

  return pdfDoc.save();
}

function pickFont(
  fontName: string,
  fonts: {
    helvetica: import("pdf-lib").PDFFont;
    helveticaBold: import("pdf-lib").PDFFont;
    timesRoman: import("pdf-lib").PDFFont;
    courier: import("pdf-lib").PDFFont;
  }
) {
  const lower = fontName.toLowerCase();
  if (lower.includes("bold")) return fonts.helveticaBold;
  if (lower.includes("times") || lower.includes("roman") || lower.includes("serif")) return fonts.timesRoman;
  if (lower.includes("courier") || lower.includes("mono") || lower.includes("code")) return fonts.courier;
  return fonts.helvetica;
}

export async function mergePDFs(files: ArrayBuffer[]): Promise<Uint8Array> {
  const mergedDoc = await PDFDocument.create();

  for (const fileBuffer of files) {
    const sourceDoc = await PDFDocument.load(fileBuffer);
    const pageCount = sourceDoc.getPageCount();
    const copiedPages = await mergedDoc.copyPages(
      sourceDoc,
      Array.from({ length: pageCount }, (_, i) => i)
    );
    for (const page of copiedPages) {
      mergedDoc.addPage(page);
    }
  }

  return mergedDoc.save();
}

export async function splitPDF(
  pdfBytes: ArrayBuffer,
  ranges: { start: number; end: number }[]
): Promise<{ bytes: Uint8Array; label: string }[]> {
  const sourceDoc = await PDFDocument.load(pdfBytes);
  const results: { bytes: Uint8Array; label: string }[] = [];

  for (const range of ranges) {
    const newDoc = await PDFDocument.create();
    const pageIndices = Array.from(
      { length: range.end - range.start + 1 },
      (_, i) => range.start + i - 1
    ).filter((i) => i >= 0 && i < sourceDoc.getPageCount());

    const copiedPages = await newDoc.copyPages(sourceDoc, pageIndices);
    for (const page of copiedPages) {
      newDoc.addPage(page);
    }

    results.push({
      bytes: await newDoc.save(),
      label: `pages_${range.start}-${range.end}`,
    });
  }

  return results;
}

export async function reorderAndDeletePages(
  pdfBytes: ArrayBuffer,
  pageOrder: number[],
  deletedPages: Set<number>
): Promise<Uint8Array> {
  const sourceDoc = await PDFDocument.load(pdfBytes);
  const newDoc = await PDFDocument.create();

  const validOrder = pageOrder.filter((i) => !deletedPages.has(i));
  const copiedPages = await newDoc.copyPages(sourceDoc, validOrder);
  for (const page of copiedPages) {
    newDoc.addPage(page);
  }

  return newDoc.save();
}
