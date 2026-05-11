// ─── Assignment Types ───────────────────────────────────────────────
export interface Assignment {
  tugas: string;
  type: "Once" | "Repeat";
  pjmk: string;
  tanggal_mulai: string;
  tanggal_akhir: string;
  deadline: string;
  catatan?: string;
}

export interface ExtractedAssignment {
  tugas: string;
  type: "Once" | "Repeat";
  pjmk: string;
  tanggal_mulai: string;
  tanggal_akhir: string;
  catatan?: string;
  reason?: string;
  [key: string]: unknown;
}

export interface SpreadsheetResponse {
  status: "success" | "error";
  total: number;
  data: Assignment[];
}

// ─── Scheduler Types ─────────────────────────────────────────────────
export interface AssignmentSummary {
  tugas: string;
  deadline: string;
  catatan: string;
}

// ─── API Types ────────────────────────────────────────────────────────
export type CleanBody = Record<string, unknown>;
