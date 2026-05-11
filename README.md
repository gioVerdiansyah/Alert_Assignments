# 📚 Bot WhatsApp Tugas Kuliah

Bot WhatsApp otomatis untuk manajemen tugas kuliah — dibangun dengan **TypeScript**, **Bun**, **Baileys**, dan **Gemini AI**. Bot ini dapat mengekstrak informasi tugas dari pesan WhatsApp, menyimpannya ke spreadsheet, dan mengirim pengingat otomatis harian maupun mingguan.

---

## 🗂️ Struktur Proyek

```
.
├── src/
│   ├── config/
│   │   └── env.ts                  # Konfigurasi & validasi environment variables
│   ├── controllers/
│   │   ├── assignment.controller.ts # Logic CRUD tugas (list, tambah)
│   │   └── message.controller.ts   # Handler pesan masuk WhatsApp
│   ├── routes/
│   │   └── index.ts                # Definisi endpoint Express
│   ├── services/
│   │   ├── ai/
│   │   │   └── gemini.service.ts   # Integrasi Gemini AI (ekstrak, motivasi, notif)
│   │   ├── api.client.ts           # HTTP client ke spreadsheet backend
│   │   ├── scheduler.service.ts    # Scheduler H-1 & mingguan
│   │   └── whatsapp.service.ts     # Koneksi & reconnect logic Baileys
│   ├── types/
│   │   └── index.ts                # TypeScript interfaces & types
│   ├── utils/
│   │   └── date.helper.ts          # Helper format tanggal (Indonesia)
│   └── index.ts                    # Entry point aplikasi
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── README.md
```

> **Arsitektur:** Model-View-Controller (MVC) yang disederhanakan.
> - **Controllers** → menerima input & mengorkestrasi logic
> - **Services** → integrasi pihak ketiga (Baileys, Gemini, Axios)
> - **Utils** → helper murni tanpa side-effect
> - **Routes** → definisi HTTP endpoint Express

---

## ⚙️ Prasyarat

| Tool | Versi Minimum |
|------|---------------|
| [Bun](https://bun.sh) | 1.x |
| [Docker](https://docker.com) | 24.x |
| [Docker Compose](https://docs.docker.com/compose/) | 2.x |

---

## 🚀 Instalasi & Menjalankan

### 1. Clone & Setup Environment

```bash
git clone https://github.com/gioVerdiansyah/Alert_Assignments.git
cd Alert_Assignments

# Salin template env dan isi nilainya
cp .env.example .env
```

Edit `.env`:

```env
PORT=3000
SPREADSHEET_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec
GEMINI_API_KEY=your_gemini_api_key_here
GROUP_ID=120363422520883738@g.us
```

---

### 2. Menjalankan dengan Docker (Rekomendasi)

```bash
# Build & jalankan container
docker compose up -d --build

# Lihat log (termasuk QR code)
docker compose logs -f

# Hentikan
docker compose down
```

> ⚠️ **Scan QR Code:** Saat pertama kali berjalan, lihat log untuk menemukan QR code, lalu scan dengan WhatsApp di HP kamu. Sesi akan tersimpan di `./auth_info_baileys/` dan tidak perlu scan ulang selama folder tersebut ada.

---

### 3. Menjalankan Lokal (tanpa Docker)

```bash
# Install dependencies
bun install

# Development mode (hot reload)
bun run dev

# Production mode
bun run start
```

---

### 4. Type Check

```bash
bun run typecheck
```

---

## 🤖 Fitur Bot

### Commands WhatsApp

| Command | Deskripsi |
|---------|-----------|
| `ping` | Cek apakah bot aktif — bot akan balas `pong!` |
| `#LISTTUGAS` | Tampilkan semua tugas yang ada di spreadsheet |
| `#ADATUGAS` | Tambah tugas baru (kirim detail tugas, bot akan ekstrak otomatis dengan AI) |
| `#MENU` atau mention bot | Tampilkan menu lengkap |

#### Contoh penggunaan `#ADATUGAS`

Kirim pesan seperti:
```
#ADATUGAS Tugas Struktur Data bikin linked list, deadline besok 20 Mei 2025 jam 23:59, catatan: upload ke elearning
```

Bot akan mengekstrak informasi tersebut menggunakan Gemini AI, menyimpannya ke spreadsheet, dan membalas dengan pesan motivasi.

---

### Scheduler Otomatis

| Jadwal | Waktu | Deskripsi |
|--------|-------|-----------|
| **H-1 Reminder** | Setiap hari pukul 09.00 WIB | Mengirim notifikasi ke grup jika ada tugas yang deadline-nya besok |
| **Weekly Reminder** | Setiap Sabtu pukul 09.00 WIB | Merangkum semua tugas aktif dan mengirim ke grup |

---

## 🌐 Endpoint REST API

Base URL: `http://localhost:3000`

### `GET /`
Health check server.

**Response:**
```
Server WhatsApp Bot Berjalan! ✅
```

---

### `GET /groups`
Mendapatkan daftar semua grup WhatsApp yang diikuti bot.

**Response `200`:**
```json
[
  {
    "id": "120363422520883738@g.us",
    "name": "Robotika & AI 2024",
    "participants": 42
  }
]
```

**Response `503`** — bot belum terhubung:
```json
{ "error": "Bot belum terhubung ke WhatsApp" }
```

---

### `POST /trigger/h1`
Manual trigger untuk pengiriman H-1 reminder (berguna untuk testing).

**Response `200`:**
```json
{
  "status": "success",
  "message": "H-1 reminder triggered manually"
}
```

---

### `POST /trigger/weekly`
Manual trigger untuk pengiriman weekly reminder.

**Response `200`:**
```json
{
  "status": "success",
  "message": "Weekly reminder triggered manually"
}
```

---

## 🧠 Integrasi Gemini AI

Bot menggunakan **Gemini 2.0 Flash Lite** untuk tiga fungsi:

| Fungsi | Deskripsi |
|--------|-----------|
| `extractTugas` | Mengekstrak data tugas terstruktur (nama, PJMK, deadline, catatan) dari teks bebas WhatsApp |
| `giveMotivationFrom` | Membuat pesan motivasi singkat berdasarkan data tugas |
| `processSpreadsheetData` | Mengubah daftar tugas menjadi pesan WhatsApp yang rapi dan informatif |

---

## 📋 Format Data Tugas (Spreadsheet API)

Bot berkomunikasi dengan spreadsheet backend (Google Apps Script) menggunakan format berikut:

```typescript
interface Assignment {
  tugas: string;         // Nama mata kuliah / tugas
  type: "Once" | "Repeat";
  pjmk: string;          // Nama dosen PJMK
  tanggal_mulai: string; // "YYYY-MM-DD HH:mm"
  tanggal_akhir: string; // "YYYY-MM-DD HH:mm"
  deadline: string;      // Alias tanggal_akhir untuk scheduler
  catatan?: string;      // Opsional
}
```

---

## 🔐 Environment Variables

| Variable | Wajib | Deskripsi |
|----------|-------|-----------|
| `PORT` | ❌ | Port server (default: `3000`) |
| `SPREADSHEET_URL` | ✅ | Base URL Google Apps Script / spreadsheet API |
| `GEMINI_API_KEY` | ✅ | API key dari [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `GROUP_ID` | ❌ | ID grup WhatsApp (default: nilai di kode) |
| `AUTH_DIR` | ❌ | Direktori auth Baileys (default: `./auth_info_baileys`) |

---

## 🐳 Docker — Tips & Troubleshooting

### Melihat QR Code
```bash
docker compose logs -f bot
```

### Restart paksa (jika bot disconnect)
```bash
docker compose restart bot
```

### Reset sesi WhatsApp (scan QR ulang)
```bash
docker compose down
rm -rf ./auth_info_baileys
docker compose up -d
```

### Rebuild setelah perubahan kode
```bash
docker compose up -d --build
```

---

## 🛠️ Development

### Tambah mata kuliah / PJMK baru

Edit daftar di `src/services/ai/gemini.service.ts` pada fungsi `extractTugas`:

```typescript
Struktur Data dan OOP : Muhammad Afifuddin
Kalkulus II : Ilham Falih
// Tambahkan baris baru di sini
```

### Ubah jadwal scheduler

Edit fungsi `isNineAM()` dan `isSaturday()` di `src/services/scheduler.service.ts`.

---

## 📝 Lisensi

ISC © Verdi
