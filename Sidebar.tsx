"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Trash2, RotateCcw, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  doc: PDFDocumentProxy;
  currentPage: number;
  pageOrder: number[];
  deletedPages: Set<number>;
  rotations: Record<number, number>;
  editMode: string;
  onPageSelect: (page: number) => void;
  onDeletePage: (pageIndex: number) => void;
  onRestorePage: (pageIndex: number) => void;
  onRotatePage: (pageIndex: number) => void;
  onReorder: (newOrder: number[]) => void;
}

interface ThumbnailProps {
  doc: PDFDocumentProxy;
  pageIndex: number;
  pageNumber: number;
  isActive: boolean;
  isDeleted: boolean;
  rotation: number;
  canReorder: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onRotate: () => void;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDrop: (index: number) => void;
  dragOverIndex: number | null;
  displayIndex: number;
}

function Thumbnail({
  doc,
  pageIndex,
  pageNumber,
  isActive,
  isDeleted,
  rotation,
  canReorder,
  onSelect,
  onDelete,
  onRestore,
  onRotate,
  onDragStart,
  onDragOver,
  onDrop,
  dragOverIndex,
  displayIndex,
}: ThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function renderThumb() {
      if (!canvasRef.current) return;
      try {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 0.2, rotation });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (!cancelled) setRendered(true);
      } catch {
        // ignore render errors for thumbnails
      }
    }
    setRendered(false);
    renderThumb();
    return () => { cancelled = true; };
  }, [doc, pageNumber, rotation]);

  const isDraggedOver = dragOverIndex === displayIndex;

  return (
    <div
      draggable={canReorder}
      onDragStart={() => onDragStart(displayIndex)}
      onDragOver={(e) => { e.preventDefault(); onDragOver(displayIndex); }}
      onDrop={() => onDrop(displayIndex)}
      className={cn(
        "group relative flex flex-col items-center gap-1 p-2 rounded-lg transition-all cursor-pointer",
        isActive && !isDeleted && "bg-slate-700/50",
        isDraggedOver && "border-t-2 border-blue-400",
        isDeleted && "opacity-40"
      )}
      onClick={!isDeleted ? onSelect : undefined}
    >
      {canReorder && (
        <div className="absolute left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-60 text-slate-400 cursor-grab">
          <GripVertical className="w-3 h-3" />
        </div>
      )}

      <div
        className={cn(
          "page-thumb relative overflow-hidden bg-white",
          isActive && !isDeleted && "active"
        )}
      >
        {!rendered && (
          <div className="w-20 h-28 bg-slate-700 flex items-center justify-center">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        <canvas
          ref={canvasRef}
          className={cn("block", !rendered && "hidden")}
          style={{ maxWidth: 80, maxHeight: 110, display: rendered ? "block" : "none" }}
        />
        {isDeleted && (
          <div className="absolute inset-0 bg-red-900/40 flex items-center justify-center">
            <span className="text-red-300 text-xs font-medium">Deleted</span>
          </div>
        )}
      </div>

      <span className="text-xs text-slate-500 tabular-nums">{pageNumber}</span>

      {/* Page actions */}
      <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        {!isDeleted ? (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); onRotate(); }}
              title="Rotate 90°"
              className="w-5 h-5 flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-400 rounded"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              title="Delete page"
              className="w-5 h-5 flex items-center justify-center bg-slate-800 hover:bg-red-900 text-slate-400 hover:text-red-300 rounded"
            >
              <Trash2 className="w-2.5 h-2.5" />
            </button>
          </>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); onRestore(); }}
            className="px-2 py-0.5 text-xs bg-blue-700 hover:bg-blue-600 text-blue-100 rounded"
          >
            Restore
          </button>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  doc,
  currentPage,
  pageOrder,
  deletedPages,
  rotations,
  editMode,
  onPageSelect,
  onDeletePage,
  onRestorePage,
  onRotatePage,
  onReorder,
}: SidebarProps) {
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  const handleDrop = useCallback(
    (toIdx: number) => {
      if (dragFrom === null || dragFrom === toIdx) {
        setDragFrom(null);
        setDragOver(null);
        return;
      }
      const newOrder = [...pageOrder];
      const [moved] = newOrder.splice(dragFrom, 1);
      newOrder.splice(toIdx, 0, moved);
      onReorder(newOrder);
      setDragFrom(null);
      setDragOver(null);
    },
    [dragFrom, pageOrder, onReorder]
  );

  const canReorder = editMode === "reorder";

  return (
    <aside className="w-[120px] shrink-0 bg-[#10121A] border-r border-slate-800 overflow-y-auto flex flex-col gap-0.5 py-2 px-1">
      {pageOrder.map((pageIdx, displayIdx) => {
        const pageNumber = pageIdx + 1;
        return (
          <Thumbnail
            key={pageIdx}
            doc={doc}
            pageIndex={pageIdx}
            pageNumber={pageNumber}
            displayIndex={displayIdx}
            isActive={currentPage === pageNumber}
            isDeleted={deletedPages.has(pageIdx)}
            rotation={rotations[pageIdx] || 0}
            canReorder={canReorder}
            onSelect={() => onPageSelect(pageNumber)}
            onDelete={() => onDeletePage(pageIdx)}
            onRestore={() => onRestorePage(pageIdx)}
            onRotate={() => onRotatePage(pageIdx)}
            onDragStart={setDragFrom}
            onDragOver={setDragOver}
            onDrop={handleDrop}
            dragOverIndex={dragOver}
          />
        );
      })}
    </aside>
  );
}
