import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  type WASocket,
  type BaileysEventMap,
} from "baileys";
import { EventEmitter } from "events";
import pino from "pino";
import fs from "fs";
import path from "path";
import { env } from "../config/env";

const AUTH_DIR = env.AUTH_DIR;
const MAX_RECONNECT_ATTEMPTS = 5;

let sockInstance: WASocket | null = null;
let isConnecting = false;
let reconnectAttempts = 0;

export function getSockInstance(): WASocket | null {
  return sockInstance;
}

// ─── Auth State Cleanup ───────────────────────────────────────────────────────

async function clearAuthState(): Promise<boolean> {
  console.log("🗑️  Clearing auth state...");
  try {
    if (fs.existsSync(AUTH_DIR)) {
      const files = fs.readdirSync(AUTH_DIR);
      for (const file of files) {
        try {
          fs.unlinkSync(path.join(AUTH_DIR, file));
        } catch {
          /* skip */
        }
      }
      fs.rmdirSync(AUTH_DIR);
    }
    console.log("✅ Auth state cleared");
    return true;
  } catch {
    try {
      fs.rmSync(AUTH_DIR, { recursive: true, force: true });
      return true;
    } catch (e) {
      console.error("❌ Force clear failed:", (e as Error).message);
      return false;
    }
  }
}

// ─── Main Connect Function ────────────────────────────────────────────────────

export type MessageUpsert = BaileysEventMap["messages.upsert"];

export async function connectToWhatsApp(
  onMessage: (sock: WASocket, m: MessageUpsert) => void,
): Promise<void> {
  if (isConnecting) {
    console.log("⏳ Connection already in progress, skipping...");
    return;
  }

  isConnecting = true;
  console.log(
    `\n🔄 Connection attempt ${reconnectAttempts + 1}/${MAX_RECONNECT_ATTEMPTS}...`,
  );

  try {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();

    if (sockInstance) {
      try {
        (sockInstance.ev as unknown as EventEmitter).removeAllListeners();
        sockInstance.end(undefined);
      } catch {
        /* ignore cleanup errors */
      }
      sockInstance = null;
      await delay(2000);
    }

    const sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }),
      connectTimeoutMs: 90_000,
      defaultQueryTimeoutMs: 90_000,
      keepAliveIntervalMs: 20_000,
      retryRequestDelayMs: 10_000,
      maxMsgRetryCount: 5,
      browser: ["Chrome (Linux)", "", ""],
      syncFullHistory: false,
    });

    sockInstance = sock;
    console.log("✅ Socket created, waiting for connection...");

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        console.log("\n📱 QR CODE:\n");
        console.log(qr);
        console.log("────────────────────────────────\n");
      }

      if (connection === "open") {
        console.log("\n✅ BOT TERHUBUNG!");
        console.log(`📱 User: ${sock.user?.name ?? "Unknown"}`);
        console.log(`📞 Number: ${sock.user?.id ?? "Unknown"}\n`);
        isConnecting = false;
        reconnectAttempts = 0;
        return;
      }

      if (connection === "close") {
        const statusCode = (
          lastDisconnect?.error as
            | { output?: { statusCode?: number } }
            | undefined
        )?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        isConnecting = false;

        console.log(
          `\n❌ Connection closed | status=${statusCode} | reconnect=${shouldReconnect}`,
        );

        if (!shouldReconnect) {
          await clearAuthState();
          reconnectAttempts = 0;
          await delay(5000);
          return connectToWhatsApp(onMessage);
        }

        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttempts++;

          if (statusCode === 408) {
            console.log("⚠️  Timeout error — forcing fresh auth...");
            await clearAuthState();
            reconnectAttempts = 0;
            await delay(3000);
            return connectToWhatsApp(onMessage);
          }

          if (
            [515, 440, 503].includes(statusCode ?? 0) &&
            reconnectAttempts >= 2
          ) {
            await clearAuthState();
            reconnectAttempts = 0;
          }

          const backoff = Math.min(
            5000 * Math.pow(1.3, reconnectAttempts - 1),
            30_000,
          );
          console.log(`⏱️  Reconnecting in ${(backoff / 1000).toFixed(1)}s...`);
          await delay(backoff);
          return connectToWhatsApp(onMessage);
        }

        console.log("❌ Max reconnect attempts reached — clearing auth...");
        await clearAuthState();
        reconnectAttempts = 0;
        await delay(15_000);
        return connectToWhatsApp(onMessage);
      }
    });

    sock.ev.on("creds.update", saveCreds);
    // Delegate message handling to controller (injected via onMessage)
    sock.ev.on("messages.upsert", (m) => onMessage(sock, m));
  } catch (error) {
    console.error("❌ Fatal connection error:", (error as Error).message);
    isConnecting = false;
    reconnectAttempts++;

    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      await delay(10_000);
      return connectToWhatsApp(onMessage);
    }

    await clearAuthState();
    reconnectAttempts = 0;
  }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
