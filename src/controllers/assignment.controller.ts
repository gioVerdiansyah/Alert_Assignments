import { ApiClient } from "../services/api.client";
import {
  extractTugas,
  giveMotivationFrom,
} from "../services/ai/gemini.service";
import { DateHelper } from "../utils/date.helper";
import type { SpreadsheetResponse } from "../types";

const client = new ApiClient();

const CRITICAL_ERROR =
  '[CRITICAL] A fatal error has occurred! Developer "Verdi" is requested to check the console immediately!';

// ─── List Semua Tugas ─────────────────────────────────────────────────────────

export async function listTugas(): Promise<string> {
  try {
    const response = await client.get<SpreadsheetResponse>();

    if (response.status !== "success" || !response.data) {
      return CRITICAL_ERROR;
    }

    const { total, data } = response;

    let message = "📚 *REMINDER TUGAS KULIAH* 📚\n";
    message += "━━━━━━━━━━━━━━━━━━━━━\n\n";

    if (total === 0 || data.length === 0) {
      message += "✅ Tidak ada tugas saat ini!\nEnjoy your free time! 🎉";
      return message;
    }

    message += `📋 Total: *${total} tugas*\n\n`;

    data.forEach((tugas, index) => {
      message += `*${index + 1}. ${tugas.tugas}*\n`;
      message += `   👤 PJMK: ${tugas.pjmk}\n`;
      message += `   ⏰ Deadline: ${DateHelper.formatTanggal(tugas.deadline)}\n`;
      if (tugas.catatan?.trim()) {
        message += `   📝 Catatan: ${tugas.catatan}\n`;
      }
      message += "\n";
    });

    message += "━━━━━━━━━━━━━━━━━━━━━\n";
    message += "⚠️ Jangan lupa kerjakan tepat waktu ya! 💪";

    return message;
  } catch (error) {
    console.error("❌ [AssignmentController] listTugas error:", error);
    return CRITICAL_ERROR;
  }
}

// ─── Tambah Tugas Baru via Pesan ─────────────────────────────────────────────

export async function addTugas(text: string): Promise<string> {
  console.log("📝 [AssignmentController] Processing new assignment...");
  try {
    const extracted = await extractTugas(text);
    await client.post("", extracted);
    const motivation = await giveMotivationFrom(JSON.stringify(extracted));
    return motivation;
  } catch (error) {
    console.error("❌ [AssignmentController] addTugas error:", error);
    return CRITICAL_ERROR;
  }
}
