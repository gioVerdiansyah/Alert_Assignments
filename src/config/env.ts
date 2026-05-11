import { config } from "dotenv";

config();

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export const env = {
  PORT: process.env.PORT ?? "3000",
  SPREADSHEET_URL: requireEnv("SPREADSHEET_URL"),
  GEMINI_API_KEY: requireEnv("GEMINI_API_KEY"),
  GROUP_ID: process.env.GROUP_ID ?? "120363422520883738@g.us",
  AUTH_DIR: process.env.AUTH_DIR ?? "./auth_info_baileys",
};
