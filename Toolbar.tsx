"use client";

import {
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Trash2,
  Type,
  Eye,
  Layers,
  GitMerge,
  Scissors,
  Zap,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { EditMode, TextEditSupport } from "@/types/pdf";

interface ToolbarProps {
  currentPage: number;
  pageCount: number;
  zoom: number;
  editMode: EditMode;
  textEditSupport: TextEditSupport;
  activeTab: string;
  onPageChange: (page: number) => void;
  onZoom: (zoom: number) => void;
  onEditMode: (mode: EditMode) => void;
  onExport: () => void;
  onTabChange: (tab: string) => void;
  onRotatePage: () => void;
  onDeletePage: () => void;
  isExporting: boolean;
}

const ZOOM_STEPS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 3.0, 4.0];

export function Toolbar({
  currentPage,
  pageCount,
  zoom,
  editMode,
  textEditSupport,
  activeTab,
  onPageChange,
  onZoom,
  onEditMode,
  onExport,
  onTabChange,
  onRotatePage,
  onDeletePage,
  isExporting,
}: ToolbarProps) {
  const zoomIdx = ZOOM_STEPS.findIndex((z) => z >= zoom);
  const canZoomIn = zoom < 4;
  const canZoomOut = zoom > 0.25;

  const zoomIn = () => {
    const nextIdx = ZOOM_STEPS.findIndex((z) => z > zoom);
    if (nextIdx !== -1) onZoom(ZOOM_STEPS[nextIdx]);
  };

  const zoomOut = () => {
    const prevIdx = [...ZOOM_STEPS].reverse().findIndex((z) => z < zoom);
    if (prevIdx !== -1) onZoom(ZOOM_STEPS[ZOOM_STEPS.length - 1 - prevIdx]);
  };

  const tabs = [
    { id: "editor", label: "Editor", icon: FileText },
    { id: "merge", label: "Merge", icon: GitMerge },
    { id: "split", label: "Split", icon: Scissors },
  ];

  return (
    <div className="flex flex-col bg-[#10121A] border-b border-slate-800">
      {/* Top bar: branding + tabs */}
      <div className="flex items-center px-4 h-12 border-b border-slate-800/60">
        <div className="flex items-center gap-2 mr-6">
          <div className="w-7 h-7 bg-blue-500 rounded-lg flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-white text-sm tracking-tight">PDFSwift</span>
        </div>

        <div className="flex gap-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                activeTab === id
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="ml-auto">
          <button
            onClick={onExport}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? "Saving…" : "Download"}
          </button>
        </div>
      </div>

      {/* Tool bar */}
      {activeTab === "editor" && (
        <div className="flex items-center gap-1 px-4 h-11">
          {/* Page nav */}
          <div className="flex items-center gap-1 mr-3">
            <ToolBtn
              icon={ChevronLeft}
              label="Previous page"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
            />
            <span className="text-xs text-slate-400 px-2 tabular-nums min-w-[5rem] text-center">
              {currentPage} / {pageCount}
            </span>
            <ToolBtn
              icon={ChevronRight}
              label="Next page"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= pageCount}
            />
          </div>

          <Divider />

          {/* Zoom */}
          <div className="flex items-center gap-1 mr-3">
            <ToolBtn icon={ZoomOut} label="Zoom out" onClick={zoomOut} disabled={!canZoomOut} />
            <span className="text-xs text-slate-400 px-2 tabular-nums w-14 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <ToolBtn icon={ZoomIn} label="Zoom in" onClick={zoomIn} disabled={!canZoomIn} />
          </div>

          <Divider />

          {/* Edit mode tools */}
          <div className="flex items-center gap-1">
            <ModeBtn
              icon={Eye}
              label="View"
              active={editMode === "view"}
              onClick={() => onEditMode("view")}
            />
            <ModeBtn
              icon={FileText}
              label={
                textEditSupport === "none"
                  ? "Edit text (limited)"
                  : "Edit text"
              }
              active={editMode === "edit-text"}
              onClick={() => onEditMode("edit-text")}
              warning={textEditSupport === "none"}
            />
            <ModeBtn
              icon={Type}
              label="Add text"
              active={editMode === "add-text"}
              onClick={() => onEditMode("add-text")}
            />
            <ModeBtn
              icon={Layers}
              label="Reorder pages"
              active={editMode === "reorder"}
              onClick={() => onEditMode("reorder")}
            />
          </div>

          <Divider />

          {/* Page ops */}
          <div className="flex items-center gap-1">
            <ToolBtn icon={RotateCcw} label="Rotate page 90°" onClick={onRotatePage} />
            <ToolBtn
              icon={Trash2}
              label="Delete page"
              onClick={onDeletePage}
              className="hover:text-red-400 hover:border-red-800"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ToolBtn({
  icon: Icon,
  label,
  onClick,
  disabled,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={cn(
        "w-7 h-7 flex items-center justify-center rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-transparent transition-colors disabled:opacity-30 disabled:cursor-not-allowed",
        className
      )}
    >
      <Icon className="w-3.5 h-3.5" />
    </button>
  );
}

function ModeBtn({
  icon: Icon,
  label,
  active,
  onClick,
  warning,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  onClick: () => void;
  warning?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={cn(
        "flex items-center gap-1.5 px-2.5 h-7 rounded text-xs font-medium border transition-colors",
        active
          ? "tool-btn-active"
          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800 border-transparent",
        warning && !active && "text-yellow-500/70"
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      <span className="hidden sm:block">{label.split(" (")[0]}</span>
    </button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-slate-700 mx-1" />;
}
