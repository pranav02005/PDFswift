"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Scissors, Plus, X, Download, Loader2, Upload } from "lucide-react";
import { downloadBlob, getFileNameWithoutExtension, generateId } from "@/lib/utils";
import type { SplitRange } from "@/types/pdf";
import { splitPDF } from "@/lib/pdf-editor";

export function SplitTool() {
  const [file, setFile] = useState<File | null>(null);
  const [arrayBuffer, setArrayBuffer] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [ranges, setRanges] = useState<SplitRange[]>([{ start: 1, end: 1, label: "Part 1" }]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (accepted: File[]) => {
    const f = accepted[0];
    if (!f) return;
    setError(null);
    try {
      const { loadPDFDocument } = await import("@/lib/pdfjs");
      const buf = await f.arrayBuffer();
      const doc = await loadPDFDocument(buf);
      const count = doc.numPages;
      doc.destroy();
      setFile(f);
      setArrayBuffer(buf);
      setPageCount(count);
      setRanges([{ start: 1, end: count, label: "Part 1" }]);
    } catch {
      setError("Failed to load PDF");
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    multiple: false,
  });

  const addRange = () => {
    const lastEnd = ranges[ranges.length - 1]?.end || 0;
    const newStart = Math.min(lastEnd + 1, pageCount);
    setRanges([...ranges, {
      start: newStart,
      end: pageCount,
      label: `Part ${ranges.length + 1}`,
    }]);
  };

  const removeRange = (idx: number) => setRanges(ranges.filter((_, i) => i !== idx));

  const updateRange = (idx: number, field: keyof SplitRange, value: string | number) => {
    setRanges(ranges.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  };

  const handleSplit = async () => {
    if (!arrayBuffer || !file) return;
    setIsProcessing(true);
    setError(null);
    try {
      const validRanges = ranges.filter((r) => r.start <= r.end && r.start >= 1 && r.end <= pageCount);
      if (validRanges.length === 0) throw new Error("No valid ranges specified");

      const results = await splitPDF(arrayBuffer, validRanges);
      const baseName = getFileNameWithoutExtension(file.name);

      for (const result of results) {
        downloadBlob(
          new Blob([result.bytes], { type: "application/pdf" }),
          `${baseName}_${result.label}.pdf`
        );
        await new Promise((r) => setTimeout(r, 200));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Split failed");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-start p-8 overflow-y-auto">
      <div className="w-full max-w-2xl flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Scissors className="w-5 h-5 text-blue-400" />
          <h2 className="text-lg font-semibold text-white">Split PDF</h2>
        </div>

        {!file ? (
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
              isDragActive
                ? "border-blue-400 bg-blue-500/5"
                : "border-slate-700 hover:border-slate-600 bg-slate-900/30"
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="w-8 h-8 text-slate-500 mx-auto mb-3" />
            <p className="text-slate-300 font-medium text-sm">Drop a PDF here</p>
            <p className="text-slate-500 text-xs mt-1">Select the PDF you want to split</p>
          </div>
        ) : (
          <>
            {/* File info */}
            <div className="flex items-center justify-between bg-slate-800 border border-slate-700 rounded-lg px-4 py-3">
              <div>
                <p className="text-sm text-slate-200 font-medium">{file.name}</p>
                <p className="text-xs text-slate-500">{pageCount} pages</p>
              </div>
              <button
                onClick={() => { setFile(null); setArrayBuffer(null); setPageCount(0); }}
                className="text-slate-500 hover:text-red-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Ranges */}
            <div className="flex flex-col gap-3">
              <p className="text-xs text-slate-400 font-medium">
                Define split ranges (pages 1–{pageCount})
              </p>

              {ranges.map((range, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 bg-slate-800 border border-slate-700 rounded-lg px-4 py-3"
                >
                  <input
                    type="text"
                    value={range.label}
                    onChange={(e) => updateRange(idx, "label", e.target.value)}
                    placeholder="Label"
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-slate-200 w-24 outline-none focus:border-blue-500"
                  />
                  <span className="text-slate-500 text-xs">pages</span>
                  <input
                    type="number"
                    min={1}
                    max={pageCount}
                    value={range.start}
                    onChange={(e) => updateRange(idx, "start", parseInt(e.target.value) || 1)}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-slate-200 w-16 outline-none focus:border-blue-500 text-center"
                  />
                  <span className="text-slate-500 text-xs">to</span>
                  <input
                    type="number"
                    min={1}
                    max={pageCount}
                    value={range.end}
                    onChange={(e) => updateRange(idx, "end", parseInt(e.target.value) || 1)}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-slate-200 w-16 outline-none focus:border-blue-500 text-center"
                  />
                  {ranges.length > 1 && (
                    <button
                      onClick={() => removeRange(idx)}
                      className="ml-auto text-slate-600 hover:text-red-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}

              <button
                onClick={addRange}
                className="flex items-center gap-2 text-blue-400 hover:text-blue-300 text-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add range
              </button>
            </div>

            {error && (
              <div className="bg-red-900/20 border border-red-700 rounded-lg px-4 py-3 text-red-300 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleSplit}
              disabled={isProcessing}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors"
            >
              {isProcessing ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Splitting…</>
              ) : (
                <><Download className="w-4 h-4" /> Split & Download</>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
