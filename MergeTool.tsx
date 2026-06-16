"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { GitMerge, X, GripVertical, Download, Loader2, Upload, FileText } from "lucide-react";
import { formatFileSize, downloadBlob, generateId } from "@/lib/utils";
import type { MergeFile } from "@/types/pdf";
import { mergePDFs } from "@/lib/pdf-editor";

export function MergeTool() {
  const [files, setFiles] = useState<MergeFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  const onDrop = useCallback(async (accepted: File[]) => {
    const newFiles: MergeFile[] = [];
    for (const file of accepted) {
      try {
        const { loadPDFDocument } = await import("@/lib/pdfjs");
        const arrayBuffer = await file.arrayBuffer();
        const doc = await loadPDFDocument(arrayBuffer);
        const pageCount = doc.numPages;
        doc.destroy();
        newFiles.push({ id: generateId(), file, arrayBuffer, pageCount, name: file.name });
      } catch {
        setError(`Failed to load ${file.name}`);
      }
    }
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    multiple: true,
  });

  const removeFile = (id: string) => setFiles((f) => f.filter((x) => x.id !== id));

  const handleMerge = async () => {
    if (files.length < 2) return;
    setIsProcessing(true);
    setError(null);
    try {
      const buffers = files.map((f) => f.arrayBuffer);
      const merged = await mergePDFs(buffers);
      downloadBlob(new Blob([merged], { type: "application/pdf" }), "merged.pdf");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Merge failed");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (toIdx: number) => {
    if (dragFrom === null || dragFrom === toIdx) { setDragFrom(null); return; }
    const newFiles = [...files];
    const [moved] = newFiles.splice(dragFrom, 1);
    newFiles.splice(toIdx, 0, moved);
    setFiles(newFiles);
    setDragFrom(null);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-start p-8 overflow-y-auto">
      <div className="w-full max-w-2xl flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <GitMerge className="w-5 h-5 text-blue-400" />
          <h2 className="text-lg font-semibold text-white">Merge PDFs</h2>
        </div>

        {/* Drop zone */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            isDragActive
              ? "border-blue-400 bg-blue-500/5"
              : "border-slate-700 hover:border-slate-600 bg-slate-900/30"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="w-8 h-8 text-slate-500 mx-auto mb-3" />
          <p className="text-slate-300 font-medium text-sm">Drop PDFs here or click to browse</p>
          <p className="text-slate-500 text-xs mt-1">Add as many PDFs as you want</p>
        </div>

        {/* File list */}
        {files.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-slate-400 font-medium">
              Files to merge — drag to reorder
            </p>
            {files.map((f, idx) => (
              <div
                key={f.id}
                draggable
                onDragStart={() => setDragFrom(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(idx)}
                className="flex items-center gap-3 bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 cursor-grab active:cursor-grabbing"
              >
                <GripVertical className="w-4 h-4 text-slate-600 shrink-0" />
                <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-200 truncate">{f.name}</p>
                  <p className="text-xs text-slate-500">
                    {f.pageCount} page{f.pageCount !== 1 ? "s" : ""} · {formatFileSize(f.file.size)}
                  </p>
                </div>
                <button
                  onClick={() => removeFile(f.id)}
                  className="text-slate-600 hover:text-red-400 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-900/20 border border-red-700 rounded-lg px-4 py-3 text-red-300 text-sm">
            {error}
          </div>
        )}

        {files.length >= 2 && (
          <button
            onClick={handleMerge}
            disabled={isProcessing}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors"
          >
            {isProcessing ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Merging…</>
            ) : (
              <><Download className="w-4 h-4" /> Merge & Download</>
            )}
          </button>
        )}

        {files.length < 2 && files.length > 0 && (
          <p className="text-slate-500 text-sm text-center">
            Add at least one more PDF to merge
          </p>
        )}
      </div>
    </div>
  );
}
