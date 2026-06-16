"use client";

import { useState } from "react";
import { HexColorPicker } from "react-colorful";
import { Type, X } from "lucide-react";
import type { AddedTextItem } from "@/types/pdf";

interface AddTextPanelProps {
  addedTexts: AddedTextItem[];
  onRemove: (id: string) => void;
  pendingText: string;
  pendingFontSize: number;
  pendingColor: string;
  onPendingTextChange: (text: string) => void;
  onPendingFontSizeChange: (size: number) => void;
  onPendingColorChange: (color: string) => void;
}

const FONT_SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64];
const PRESET_COLORS = ["#000000", "#1e40af", "#dc2626", "#16a34a", "#9333ea", "#ea580c", "#ffffff"];

export function AddTextPanel({
  addedTexts,
  onRemove,
  pendingText,
  pendingFontSize,
  pendingColor,
  onPendingTextChange,
  onPendingFontSizeChange,
  onPendingColorChange,
}: AddTextPanelProps) {
  const [showColorPicker, setShowColorPicker] = useState(false);

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center gap-2 text-slate-300 text-sm font-medium">
        <Type className="w-4 h-4 text-blue-400" />
        Add Text
      </div>

      <p className="text-xs text-slate-500">
        Set your text options below, then click anywhere on the PDF to place text.
      </p>

      {/* Text input */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-slate-400 font-medium">Text content</label>
        <input
          type="text"
          value={pendingText}
          onChange={(e) => onPendingTextChange(e.target.value)}
          placeholder="Enter text…"
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-blue-500 transition-colors"
        />
      </div>

      {/* Font size */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-slate-400 font-medium">Font size</label>
        <div className="flex flex-wrap gap-1">
          {FONT_SIZES.map((size) => (
            <button
              key={size}
              onClick={() => onPendingFontSizeChange(size)}
              className={`px-2 py-1 rounded text-xs transition-colors ${
                pendingFontSize === size
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-slate-400 font-medium">Color</label>
        <div className="flex items-center gap-2 flex-wrap">
          {PRESET_COLORS.map((color) => (
            <button
              key={color}
              onClick={() => onPendingColorChange(color)}
              className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
              style={{
                backgroundColor: color,
                borderColor: pendingColor === color ? "#60A5FA" : "transparent",
                boxShadow: color === "#ffffff" ? "0 0 0 1px #475569" : "none",
              }}
            />
          ))}
          <button
            onClick={() => setShowColorPicker(!showColorPicker)}
            className="w-6 h-6 rounded-full border-2 border-dashed border-slate-600 hover:border-slate-400 flex items-center justify-center text-slate-500 text-xs"
            title="Custom color"
          >
            +
          </button>
        </div>

        {showColorPicker && (
          <div className="mt-2 animate-in">
            <HexColorPicker color={pendingColor} onChange={onPendingColorChange} />
          </div>
        )}

        <div className="flex items-center gap-2 mt-1">
          <div
            className="w-5 h-5 rounded border border-slate-700"
            style={{ backgroundColor: pendingColor }}
          />
          <code className="text-xs text-slate-400 font-mono">{pendingColor}</code>
        </div>
      </div>

      {/* Added texts list */}
      {addedTexts.length > 0 && (
        <div className="flex flex-col gap-2 mt-2">
          <p className="text-xs text-slate-500 font-medium">
            Added ({addedTexts.length})
          </p>
          <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
            {addedTexts.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 bg-slate-800 rounded-lg px-3 py-1.5"
              >
                <span
                  className="text-xs truncate flex-1"
                  style={{ color: t.color }}
                >
                  {t.text}
                </span>
                <button
                  onClick={() => onRemove(t.id)}
                  className="text-slate-600 hover:text-red-400 shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
