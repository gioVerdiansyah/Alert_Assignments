import type { WASocket } from "baileys";
import type { MessageUpsert } from "../services/whatsapp.service";
import { listTugas, addTugas } from "./assignment.controller";

const MENU_TEXT = `
👋 Hai, ada yang bisa saya bantu?

╭──〔 📚 *MENU BOT TUGAS* 〕
│
├ 📌 *#LISTTUGAS*
│   Melihat seluruh daftar tugas
│
├ 📌 *#ADATUGAS*
│   Menambahkan tugas baru (mention bot)
│
├ 📌 *ping*
│   Mengecek status bot
│
├ 📌 *#MENU*
│   Menampilkan menu bot
│
╰────────────────

Ketik command yang ingin digunakan 😊
`;

// ─── Handle Incoming Messages ─────────────────────────────────────────────────

export async function handleIncomingMessage(
  sock: WASocket,
  m: MessageUpsert,
): Promise<void> {
  const msg = m.messages[0];
  if (msg.key.fromMe || m.type !== "notify") return;

  const from = msg.key.remoteJid;
  if (!from) return;

  const text =
    (msg.message?.conversation as string | undefined) ??
    (msg.message?.extendedTextMessage as Record<string, string> | undefined)
      ?.text;

  if (!text) return;

  console.log(`📨 [${from}]: ${text}`);

  // ── ping ──────────────────────────────────────────────────────────────
  if (text === "ping") {
    await sock.sendMessage(from, { text: "pong!" });
    return;
  }

  // ── #LISTTUGAS ────────────────────────────────────────────────────────
  if (text === "#LISTTUGAS" || text === "#LISTUGAS") {
    const reply = await listTugas();
    await sock.sendMessage(from, { text: reply });
    return;
  }

  // ── #ADATUGAS ─────────────────────────────────────────────────────────
  if (text.startsWith("#ADATUGAS")) {
    const tugasText = text.slice("#ADATUGAS".length).trim();

    const reply = await addTugas(tugasText);

    await sock.sendMessage(from, { text: reply });
    return;
  }

  // ── #MENU atau mention ────────────────────────────────────────────────
  const mentionedJids =
    (
      msg.message?.extendedTextMessage as
        | Record<string, { mentionedJid?: string[] }>
        | undefined
    )?.contextInfo?.mentionedJid ?? [];

  const normalize = (jid?: string) => jid?.replace(/:\d+/, "");
  const isMentioned = mentionedJids.some(
    (jid) =>
      normalize(jid) === normalize(sock.user?.id) ||
      normalize(jid) === normalize(sock.user?.lid as string | undefined),
  );

  if (isMentioned || text === "#MENU") {
    await sock.sendMessage(from, { text: MENU_TEXT });
  }
}
