import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../../config/env";
import { DateHelper } from "../../utils/date.helper";
import type { AssignmentSummary, ExtractedAssignment } from "../../types";

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
const MODEL = "models/gemini-3.1-flash-lite";

// ─── Extract Tugas dari Pesan WhatsApp ───────────────────────────────────────

export async function extractTugas(
  prompt: string,
): Promise<ExtractedAssignment> {
  const model = genAI.getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json" },
  });

  const dateHelper = new DateHelper();

  const systemPrompt = `
    Ekstrak informasi tugas kuliah dari teks berikut ke dalam format JSON.
    Buatlah response seperti ini:
    {
      "tugas": [Choice],
      "type": ["Once", "Repeat"],
      "pjmk": [Choice],
      "tanggal_mulai": [Date, "YYYY-MM-DD HH:mm"],
      "tanggal_akhir": [Date, "YYYY-MM-DD HH:mm"],
      "catatan": [string]
    }
    Informasi tambahan:
    Tanggal hari ini adalah ${dateHelper.toYMDHs()}
    Jika ada field yang kurang atau pesan diluar konteks kembalikan dalam bentuk field 'reason'

    Nama tugas dan nama PJMK HARUS sama besar kecilnya:
    Struktur Data dan OOP : Muhammad Afifuddin
    Kalkulus II : Ilham Falih
    Sistem Kendali Otomatis : Setiya Lestari
    Sistem Digital : Tamam Syarifuddin Karomah
    Kewarganegaraan  : Akbar Bala Moi Liarian
    Bahasa Inggris : Radar G.a Bagus Anak Bangsa
    Rangkaian Listrik  : Muhammad Deli Fahri
    Algoritma dan Pemrograman Lanjutan : Muhammad Raihan Amri

    Teks dari WhatsApp: "${prompt}"

    Dari teks di atas sesuaikan agar membentuk format JSON yang valid berdasarkan data dan nama tugas beserta PJMK nya.
  `;

  try {
    const result = await model.generateContent(systemPrompt);
    const text = result.response.text();
    const data: ExtractedAssignment = JSON.parse(text);
    console.log("✅ [Gemini] Data terformat:", data);
    return data;
  } catch (error) {
    console.error("❌ [Gemini] extractTugas error:", error);
    return {
      reason: "Ops there is something wrong",
    } as unknown as ExtractedAssignment;
  }
}

// ─── Beri Motivasi Berdasarkan Data Tugas ────────────────────────────────────

export async function giveMotivationFrom(
  resultPrompt: string,
): Promise<string> {
  const model = genAI.getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "text/plain" },
  });

  const systemPrompt = `
    Anda adalah asisten pemberi motivasi tugas. Berdasarkan data JSON berikut:
    ${resultPrompt}

    TUGAS ANDA:
    1. Ambil nama depan dari PJMK, jika nama depannya Muhammad, maka ambil nama kedua. Ingat PJMK bukanlah yang memberi tugas, melainkan hanya bertugas sebagai asdos dari matkul.
    2. Tuliskan teks motivasi 10-30 kata yang menyertakan: Nama Mata Kuliah, Judul Tugas, Deadline, dan Nama Depan PJMK.
    3. Format harus padat dan natural (bukan poin-poin).
    4. Jika JSON error, hanya balas: "[UNPROCESS] AI can't process this section because: (alasan dalam bahasa Inggris)"
    5. DILARANG memberikan kalimat pembuka seperti "Tentu," atau "Ini infonya," serta dilarang menggunakan format Markdown tebal/list.

    CONTOH OUTPUT:
    Tugas [Matkul] '[Tugas]' dari [Nama Depan PJMK] menanti! Manfaatkan waktu hingga [Tanggal] dengan baik. Pahami logikanya dan raih nilai terbaik. Semangat!
  `;

  try {
    const result = await model.generateContent(systemPrompt);
    const text = result.response.text();
    console.log("✅ [Gemini] Motivasi:", text);
    return text;
  } catch (error) {
    console.error("❌ [Gemini] giveMotivationFrom error:", error);
    return '[CRITICAL] A fatal error has occurred! Developer "Verdi" is requested to check the console immediately!';
  }
}

// ─── Proses Data Spreadsheet Menjadi Pesan WhatsApp ──────────────────────────

export async function processSpreadsheetData(
  assignments: AssignmentSummary[],
  keterangan: string,
): Promise<string> {
  const model = genAI.getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "text/plain" },
  });

  const daftarTugas = assignments
    .map(
      (a, i) =>
        `${i + 1}. Tugas: ${a.tugas}\n   Deadline: ${a.deadline}\n   Catatan: ${a.catatan}`,
    )
    .join("\n\n");

  const systemPrompt = `
    Kamu adalah asisten pengingat tugas kuliah untuk mahasiswa Teknik Robotika dan AI. 
    Buatlah pesan notifikasi WhatsApp yang rapi berdasarkan daftar tugas berikut:

    Konteks Peringatan: ${keterangan}

    Daftar Tugas:
    ${daftarTugas}

    Instruksi:
    1. Gunakan Bahasa Indonesia yang santai tapi informatif.
    2. Format dengan penomoran agar mudah dibaca di HP WhatsApp, perhatikan simbol * agar tidak saling bertabrakan.
    3. Jika jumlah tugas banyak, buat pesan tetap ringkas.
    4. Sertakan emoji yang relevan dengan tugas.
    5. DILARANG memberikan kalimat pembuka seperti "Tentu," atau "Ini infonya," serta dilarang menggunakan format Markdown tebal/list.
  `;

  const result = await model.generateContent(systemPrompt);
  const message = result.response.text().trim();
  console.log(`✅ [Gemini] processSpreadsheetData: ${message}`);
  return message;
}
