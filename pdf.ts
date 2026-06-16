export interface PDFPageInfo {
  pageNumber: number;
  width: number;
  height: number;
  rotation: number;
}

export interface TextItem {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
  pageNumber: number;
  transform: number[];
  color?: [number, number, number];
}

export interface AddedTextItem {
  id: string;
  text: string;
  x: number;
  y: number;
  pageNumber: number;
  fontSize: number;
  color: string;
  fontFamily: string;
}

export interface PageOperation {
  type: "delete" | "rotate" | "reorder";
  pageIndex: number;
  value?: number;
}

export interface PDFState {
  file: File | null;
  arrayBuffer: ArrayBuffer | null;
  pageCount: number;
  currentPage: number;
  zoom: number;
  pageOrder: number[];
  deletedPages: Set<number>;
  rotations: Record<number, number>;
  addedTexts: AddedTextItem[];
  editedTexts: Record<string, string>;
  isLoading: boolean;
  error: string | null;
  editMode: EditMode;
  selectedTextId: string | null;
  textEditSupport: TextEditSupport;
}

export type EditMode =
  | "view"
  | "edit-text"
  | "add-text"
  | "delete-page"
  | "reorder";

export type TextEditSupport = "full" | "partial" | "none" | "unknown";

export interface SplitRange {
  start: number;
  end: number;
  label: string;
}

export interface MergeFile {
  id: string;
  file: File;
  arrayBuffer: ArrayBuffer;
  pageCount: number;
  name: string;
}
