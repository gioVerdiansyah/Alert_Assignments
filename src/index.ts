import express from "express";
import { env } from "./config/env";
import { connectToWhatsApp } from "./services/whatsapp.service";
import { startScheduler } from "./services/scheduler.service";
import { handleIncomingMessage } from "./controllers/message.controller";
import { DateHelper } from "./utils/date.helper";
import routes from "./routes";

const app = express();

app.use(express.json());
app.use("/", routes);

// ─── Boot ─────────────────────────────────────────────────────────────────────
connectToWhatsApp(handleIncomingMessage as Parameters<typeof connectToWhatsApp>[0]);

startScheduler();

app.listen(env.PORT, () => {
  const today = DateHelper.today();
  console.log(`\n🚀 Server berjalan — ${today.toIndonesian()}`);
  console.log(`🌐 Port: ${env.PORT}\n`);
});