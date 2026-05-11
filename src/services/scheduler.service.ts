import { getSockInstance } from "./whatsapp.service";
import { processSpreadsheetData } from "./ai/gemini.service";
import { ApiClient } from "./api.client";
import { env } from "../config/env";
import type { SpreadsheetResponse, AssignmentSummary } from "../types";

const client = new ApiClient();
const GROUP_ID = env.GROUP_ID;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isH1(deadlineString: string | null | undefined): boolean {
  if (!deadlineString) return false;

  const deadline = new Date(deadlineString);
  const today = new Date();

  deadline.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil(
    (deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
  return diffDays === 1;
}

async function sendToGroup(message: string): Promise<void> {
  const sock = getSockInstance();
  if (!sock) throw new Error("Bot belum terhubung ke WhatsApp");
  await sock.sendMessage(GROUP_ID, { text: message });
}

async function sendErrorNotification(context: string): Promise<void> {
  try {
    await sendToGroup(
      `[SCHEDULER ERROR] Gagal ${context}. Developer "Verdi" dimohon untuk mengecek console.`,
    );
  } catch (e) {
    console.error(
      "❌ Failed to send error notification:",
      (e as Error).message,
    );
  }
}

// ─── H-1 Reminder ─────────────────────────────────────────────────────────────

export async function checkH1Reminders(): Promise<void> {
  console.log("\n🔔 [SCHEDULER] Checking H-1 reminders...");

  if (!getSockInstance()) {
    console.log("⚠️  Bot belum terhubung, skip H-1 check");
    return;
  }

  try {
    const response = await client.get<SpreadsheetResponse>();

    if (response.status !== "success" || !response.data) {
      console.log("⚠️  Failed to fetch tasks");
      return;
    }

    const h1Tasks = response.data.filter((task) => isH1(task.deadline));

    if (h1Tasks.length === 0) {
      console.log("✅ No H-1 tasks found");
      return;
    }

    console.log(`📋 Found ${h1Tasks.length} H-1 task(s)`);

    const assignments: AssignmentSummary[] = h1Tasks.map((task) => ({
      tugas: task.tugas,
      deadline: task.deadline,
      catatan: task.catatan ?? "-",
    }));

    const message = await processSpreadsheetData(
      assignments,
      "⚠️ REMINDER H-1 (BESOK DEADLINE!)",
    );
    await sendToGroup(message);

    console.log(`✅ H-1 reminder sent for ${h1Tasks.length} task(s)`);
  } catch (error) {
    console.error("❌ Error in H-1 reminder:", (error as Error).message);
    await sendErrorNotification("mengirim reminder H-1");
  }
}

// ─── Weekly Reminder ──────────────────────────────────────────────────────────

export async function sendWeeklyReminder(): Promise<void> {
  console.log("\n📅 [SCHEDULER] Sending weekly reminder...");

  if (!getSockInstance()) {
    console.log("⚠️  Bot belum terhubung, skip weekly reminder");
    return;
  }

  try {
    const response = await client.get<SpreadsheetResponse>();

    if (response.status !== "success" || !response.data) {
      console.log("⚠️  Failed to fetch tasks");
      return;
    }

    const { total, data: allTasks } = response;

    if (total === 0 || allTasks.length === 0) {
      const message =
        "🎉 *WEEKLY REMINDER - SABTU PAGI* 🎉\n\n" +
        "✅ Alhamdulillah, tidak ada tugas minggu ini!\n" +
        "Nikmati waktu santaimu dan jangan lupa istirahat yang cukup 😊\n\n" +
        "Semangat untuk minggu depan! 💪";

      await sendToGroup(message);
      return;
    }

    console.log(`📋 Found ${total} task(s) for weekly reminder`);

    const assignments: AssignmentSummary[] = allTasks.map((task) => ({
      tugas: task.tugas,
      deadline: task.deadline,
      catatan: task.catatan ?? "-",
    }));

    const keterangan =
      "📅 REMINDER MINGGUAN - SABTU PAGI\n" +
      "Berikut daftar semua tugas yang perlu diselesaikan minggu ini:";

    const message = await processSpreadsheetData(assignments, keterangan);
    await sendToGroup(message);

    console.log(`✅ Weekly reminder sent for ${total} task(s)`);
  } catch (error) {
    console.error("❌ Error in weekly reminder:", (error as Error).message);
    await sendErrorNotification("mengirim weekly reminder");
  }
}

// ─── Start Scheduler ──────────────────────────────────────────────────────────

export function startScheduler(): void {
  console.log("\n⏰ [SCHEDULER] Starting...");

  const isNineAM = () => {
    const now = new Date();
    return now.getHours() === 9 && now.getMinutes() === 0;
  };

  const isSaturday = () => new Date().getDay() === 6;

  let lastH1Check = "";
  let lastWeeklyCheck = "";

  setInterval(async () => {
    const now = new Date();
    const dateKey = now.toISOString().split("T")[0];

    if (isNineAM()) {
      const h1Key = `${dateKey}-h1`;
      if (lastH1Check !== h1Key) {
        lastH1Check = h1Key;
        await checkH1Reminders();
      }

      if (isSaturday()) {
        const weeklyKey = `${dateKey}-weekly`;
        if (lastWeeklyCheck !== weeklyKey) {
          lastWeeklyCheck = weeklyKey;
          await sendWeeklyReminder();
        }
      }
    }
  }, 60_000);

  console.log("✅ Scheduler started");
  console.log("   - H-1 Reminder  : Setiap hari pukul 09:00 WIB");
  console.log("   - Weekly Reminder: Setiap Sabtu pukul 09:00 WIB");
  console.log("   - Interval check : Setiap 1 menit\n");
}
