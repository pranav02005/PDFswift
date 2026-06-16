"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { TextItem, AddedTextItem, EditMode } from "@/types/pdf";
import { extractTextItems } from "@/lib/pdf-editor";
import { cn } from "@/lib/utils";

interface PDFPageProps {
  doc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotation: number;
  editMode: EditMode;
  selectedTextId: string | null;
  editedTexts: Record<string, string>;
  addedTexts: AddedTextItem[];
  onSelectText: (id: string | null) => void;
  onTextChange: (id: string, text: string) => void;
  onPageClick?: (x: number, y: number, pageNumber: number) => void;
  onTextItemsExtracted?: (items: TextItem[], pageNumber: number) => void;
}

export function PDFPage({
  doc,
  pageNumber,
  scale,
  rotation,
  editMode,
  selectedTextId,
  editedTexts,
  addedTexts,
  onSelectText,
  onTextChange,
  onPageClick,
  onTextItemsExtracted,
}: PDFPageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [textItems, setTextItems] = useState<TextItem[]>([]);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [isRendering, setIsRendering] = useState(true);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const editingRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      if (!canvasRef.current) return;
      setIsRendering(true);

      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
          renderTaskRef.current = null;
        }

        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale, rotation });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        setPageSize({ width: viewport.width, height: viewport.height });

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const renderTask = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = renderTask;

        await renderTask.promise;
        if (cancelled) return;

        // Extract text items for editing overlay
        const items = await extractTextItems(page, pageNumber);
        if (!cancelled) {
          setTextItems(items);
          onTextItemsExtracted?.(items, pageNumber);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.message !== "Rendering cancelled") {
          console.error("Page render error:", err);
        }
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    }

    render();

    return () => {
      cancelled = true;
    };
  }, [doc, pageNumber, scale, rotation, onTextItemsExtracted]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (editMode === "add-text" && onPageClick) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - rect.left) / scale;
        const y = (e.clientY - rect.top) / scale;
        onPageClick(x, y, pageNumber);
      } else {
        onSelectText(null);
      }
    },
    [editMode, onPageClick, onSelectText, pageNumber, scale]
  );

  const pageAddedTexts = addedTexts.filter((t) => t.pageNumber === pageNumber);

  return (
    <div
      className="pdf-canvas-wrapper relative bg-white"
      style={{ width: pageSize.width || "auto", height: pageSize.height || "auto" }}
    >
      {isRendering && (
        <div className="absolute inset-0 bg-slate-800 flex items-center justify-center z-10">
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className={cn(
          "block",
          editMode === "add-text" && "cursor-crosshair"
        )}
      />

      {/* Text edit overlay */}
      {editMode === "edit-text" && !isRendering && (
        <div
          className={cn("text-overlay", editMode === "edit-text" && "active")}
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
        >
          {textItems.map((item) => {
            const isSelected = selectedTextId === item.id;
            const displayText = editedTexts[item.id] ?? item.text;

            return (
              <div
                key={item.id}
                className={cn(
                  "text-item-hover absolute",
                  isSelected && "text-item-selected"
                )}
                style={{
                  left: item.x * scale,
                  top: item.y * scale,
                  width: Math.max(item.width * scale, 20),
                  height: Math.max(item.height * scale, 12),
                  fontSize: item.fontSize * scale,
                  lineHeight: 1,
                  padding: "1px",
                  zIndex: 1,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectText(item.id);
                }}
              >
                {isSelected ? (
                  <input
                    ref={editingRef}
                    autoFocus
                    className="w-full h-full bg-blue-900/20 border-0 outline-none text-blue-100 px-0"
                    style={{
                      fontSize: item.fontSize * scale,
                      fontFamily: "inherit",
                      minWidth: 40,
                    }}
                    value={displayText}
                    onChange={(e) => onTextChange(item.id, e.target.value)}
                    onBlur={() => onSelectText(null)}
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span
                    className="block w-full h-full overflow-hidden whitespace-nowrap"
                    style={{ fontSize: item.fontSize * scale, opacity: 0 }}
                    title={item.text}
                  >
                    {displayText}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Added text overlays */}
      {pageAddedTexts.map((addedText) => (
        <div
          key={addedText.id}
          className="added-text-handle"
          style={{
            left: addedText.x * scale,
            top: addedText.y * scale,
            fontSize: addedText.fontSize * scale,
            color: addedText.color,
            fontFamily: addedText.fontFamily,
            pointerEvents: editMode === "add-text" ? "all" : "none",
            cursor: "move",
            userSelect: "none",
            zIndex: 2,
            whiteSpace: "nowrap",
          }}
        >
          {addedText.text}
        </div>
      ))}
    </div>
  );
}
