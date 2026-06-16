import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

let pdfjsLib: typeof import("pdfjs-dist") | null = null;

export async function getPDFJS() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import("pdfjs-dist");
  // Use local worker from public directory
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  return pdfjsLib;
}

export async function loadPDFDocument(
  data: ArrayBuffer
): Promise<PDFDocumentProxy> {
  const lib = await getPDFJS();
  const loadingTask = lib.getDocument({ data: data.slice(0) });
  return loadingTask.promise;
}

export async function renderPageToCanvas(
  page: PDFPageProxy,
  canvas: HTMLCanvasElement,
  scale: number
): Promise<void> {
  const viewport = page.getViewport({ scale });
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get canvas context");

  await page.render({
    canvasContext: ctx,
    viewport,
  }).promise;
}

export { type PDFDocumentProxy, type PDFPageProxy };
