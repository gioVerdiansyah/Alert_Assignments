import { Router, Request, Response } from "express";
import { getSockInstance } from "../services/whatsapp.service";
import {
  checkH1Reminders,
  sendWeeklyReminder,
} from "../services/scheduler.service";

const router = Router();

// ─── Health Check ─────────────────────────────────────────────────────────────
router.get("/", (_req: Request, res: Response) => {
  res.send("Server WhatsApp Bot Berjalan! ✅");
});

// ─── GET /groups - Daftar group yang diikuti bot ──────────────────────────────
router.get("/groups", async (_req: Request, res: Response) => {
  const sock = getSockInstance();
  if (!sock) {
    return res.status(503).json({ error: "Bot belum terhubung ke WhatsApp" });
  }

  try {
    const groups = await sock.groupFetchAllParticipating();
    const result = Object.values(groups).map((g) => ({
      id: g.id,
      name: g.subject,
      participants: g.participants.length,
    }));
    res.json(result);
  } catch (err) {
    res
      .status(500)
      .json({
        error: "Gagal mengambil data group",
        detail: (err as Error).message,
      });
  }
});

// ─── POST /trigger/h1 - Manual trigger H-1 reminder ──────────────────────────
router.post("/trigger/h1", async (_req: Request, res: Response) => {
  try {
    await checkH1Reminders();
    res.json({ status: "success", message: "H-1 reminder triggered manually" });
  } catch (err) {
    res
      .status(500)
      .json({
        error: "Gagal trigger H-1 reminder",
        detail: (err as Error).message,
      });
  }
});

// ─── POST /trigger/weekly - Manual trigger weekly reminder ────────────────────
router.post("/trigger/weekly", async (_req: Request, res: Response) => {
  try {
    await sendWeeklyReminder();
    res.json({
      status: "success",
      message: "Weekly reminder triggered manually",
    });
  } catch (err) {
    res
      .status(500)
      .json({
        error: "Gagal trigger weekly reminder",
        detail: (err as Error).message,
      });
  }
});

export default router;
