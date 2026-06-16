"use client";

import { useState, useCallback } from "react";
import type { PDFState, EditMode, AddedTextItem, TextItem } from "@/types/pdf";
import { generateId } from "@/lib/utils";

const initialState: PDFState = {
  file: null,
  arrayBuffer: null,
  pageCount: 0,
  currentPage: 1,
  zoom: 1.0,
  pageOrder: [],
  deletedPages: new Set(),
  rotations: {},
  addedTexts: [],
  editedTexts: {},
  isLoading: false,
  error: null,
  editMode: "view",
  selectedTextId: null,
  textEditSupport: "unknown",
};

export function usePDFState() {
  const [state, setState] = useState<PDFState>(initialState);

  const loadFile = useCallback(async (file: File) => {
    setState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      const arrayBuffer = await file.arrayBuffer();
      const { loadPDFDocument } = await import("@/lib/pdfjs");
      const doc = await loadPDFDocument(arrayBuffer);
      const pageCount = doc.numPages;
      doc.destroy();

      const { detectTextEditSupport } = await import("@/lib/pdf-editor");
      const textEditSupport = await detectTextEditSupport(arrayBuffer);

      setState({
        ...initialState,
        file,
        arrayBuffer,
        pageCount,
        pageOrder: Array.from({ length: pageCount }, (_, i) => i),
        textEditSupport,
        isLoading: false,
      });
    } catch (err) {
      setState((s) => ({
        ...s,
        isLoading: false,
        error: err instanceof Error ? err.message : "Failed to load PDF",
      }));
    }
  }, []);

  const setCurrentPage = useCallback((page: number) => {
    setState((s) => ({ ...s, currentPage: Math.max(1, Math.min(page, s.pageCount)) }));
  }, []);

  const setZoom = useCallback((zoom: number) => {
    setState((s) => ({ ...s, zoom: Math.max(0.25, Math.min(zoom, 4)) }));
  }, []);

  const setEditMode = useCallback((mode: EditMode) => {
    setState((s) => ({ ...s, editMode: mode, selectedTextId: null }));
  }, []);

  const selectText = useCallback((id: string | null) => {
    setState((s) => ({ ...s, selectedTextId: id }));
  }, []);

  const updateTextEdit = useCallback((id: string, text: string) => {
    setState((s) => ({
      ...s,
      editedTexts: { ...s.editedTexts, [id]: text },
    }));
  }, []);

  const addText = useCallback((item: Omit<AddedTextItem, "id">) => {
    setState((s) => ({
      ...s,
      addedTexts: [...s.addedTexts, { ...item, id: generateId() }],
    }));
  }, []);

  const removeAddedText = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      addedTexts: s.addedTexts.filter((t) => t.id !== id),
    }));
  }, []);

  const deletePage = useCallback((pageIndex: number) => {
    setState((s) => {
      const newDeleted = new Set(s.deletedPages);
      newDeleted.add(pageIndex);
      return { ...s, deletedPages: newDeleted };
    });
  }, []);

  const restorePage = useCallback((pageIndex: number) => {
    setState((s) => {
      const newDeleted = new Set(s.deletedPages);
      newDeleted.delete(pageIndex);
      return { ...s, deletedPages: newDeleted };
    });
  }, []);

  const rotatePage = useCallback((pageIndex: number, degrees: number) => {
    setState((s) => ({
      ...s,
      rotations: {
        ...s.rotations,
        [pageIndex]: ((s.rotations[pageIndex] || 0) + degrees) % 360,
      },
    }));
  }, []);

  const reorderPages = useCallback((newOrder: number[]) => {
    setState((s) => ({ ...s, pageOrder: newOrder }));
  }, []);

  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  const setError = useCallback((error: string | null) => {
    setState((s) => ({ ...s, error }));
  }, []);

  const setLoading = useCallback((isLoading: boolean) => {
    setState((s) => ({ ...s, isLoading }));
  }, []);

  return {
    state,
    loadFile,
    setCurrentPage,
    setZoom,
    setEditMode,
    selectText,
    updateTextEdit,
    addText,
    removeAddedText,
    deletePage,
    restorePage,
    rotatePage,
    reorderPages,
    reset,
    setError,
    setLoading,
  };
}

export type UsePDFState = ReturnType<typeof usePDFState>;
