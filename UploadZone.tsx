"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { FileText, Upload, Zap, Shield, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadZoneProps {
  onFile: (file: File) => void;
  onMultipleFiles?: (files: File[]) => void;
  mode?: "single" | "merge";
}

export function UploadZone({ onFile, onMultipleFiles, mode = "single" }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      setIsDragging(false);
      if (acceptedFiles.length === 0) return;
      if (mode === "merge" && onMultipleFiles) {
        onMultipleFiles(acceptedFiles);
      } else {
        onFile(acceptedFiles[0]);
      }
    },
    [mode, onFile, onMultipleFiles]
  );

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
    accept: { "application/pdf": [".pdf"] },
    multiple: mode === "merge",
  });

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      {/* Header */}
      <div className="mb-12 text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">PDFSwift</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 leading-tight">
          Edit PDFs in your browser
        </h1>
        <p className="text-slate-400 text-lg max-w-md mx-auto">
          No signup. No watermarks. Your files never leave your device.
        </p>
      </div>

      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={cn(
          "w-full max-w-xl border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200",
          isDragging
            ? "border-blue-400 bg-blue-500/8 scale-[1.01]"
            : "border-slate-700 bg-slate-900/40 hover:border-slate-500 hover:bg-slate-900/60"
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          <div
            className={cn(
              "w-16 h-16 rounded-2xl flex items-center justify-center transition-colors",
              isDragging ? "bg-blue-500/20" : "bg-slate-800"
            )}
          >
            <Upload
              className={cn(
                "w-7 h-7 transition-colors",
                isDragging ? "text-blue-400" : "text-slate-400"
              )}
            />
          </div>
          <div>
            <p className="text-white font-semibold text-lg mb-1">
              {mode === "merge" ? "Drop PDFs to merge" : "Drop your PDF here"}
            </p>
            <p className="text-slate-400 text-sm">
              or{" "}
              <span className="text-blue-400 hover:text-blue-300 underline underline-offset-2">
                browse files
              </span>
            </p>
          </div>
          <p className="text-slate-600 text-xs">PDF files only • Max 100MB</p>
        </div>
      </div>

      {/* Feature pills */}
      <div className="mt-8 flex flex-wrap gap-3 justify-center">
        {[
          { icon: FileText, label: "Edit text" },
          { icon: Shield, label: "100% private" },
          { icon: Globe, label: "Works offline" },
        ].map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-full text-sm text-slate-400"
          >
            <Icon className="w-3.5 h-3.5 text-blue-400" />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
