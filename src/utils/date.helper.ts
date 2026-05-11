export class DateHelper {
  private date: Date;

  constructor(date: Date = new Date()) {
    this.date = date;
  }

  // ─── Getters ────────────────────────────────────────────────────────
  get second(): number {
    return this.date.getSeconds();
  }
  get minute(): number {
    return this.date.getMinutes();
  }
  get hour(): number {
    return this.date.getHours();
  }
  get day(): number {
    return this.date.getDate();
  }
  get month(): number {
    return this.date.getMonth() + 1;
  }
  get year(): number {
    return this.date.getFullYear();
  }

  // ─── Formatters ─────────────────────────────────────────────────────

  /** Format: DD/MM/YYYY */
  toDMY(): string {
    return `${this.day}/${this.month}/${this.year}`;
  }

  /** Format: YYYY/MM/DD HH:mm */
  toYMDHs(): string {
    return `${this.year}/${this.month}/${this.day} ${this.hour}:${this.minute}`;
  }

  /** Format: YYYY-MM-DD */
  toISO(): string {
    return this.date.toISOString().split("T")[0];
  }

  /** Format lokal Indonesia lengkap: "Sabtu, 2 Mei 2026 09:00" */
  toIndonesian({ weekday = true }: { weekday?: boolean } = {}): string {
    return this.date.toLocaleDateString("id-ID", {
      ...(weekday && { weekday: "long" }),
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  /** Format singkat: "2 Mei 2026" */
  toShortIndonesian(): string {
    return this.toIndonesian({ weekday: false });
  }

  /** Selisih hari dari tanggal ini ke targetDate */
  diffDays(targetDate: string | Date): number {
    const target = new Date(targetDate);
    const diff = target.getTime() - this.date.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  /** Cek apakah sudah melewati deadline */
  isOverdue(targetDate: string | Date): boolean {
    return this.diffDays(targetDate) < 0;
  }

  toString(): string {
    return this.toISO();
  }

  // ─── Static Factories ────────────────────────────────────────────────

  static today(): DateHelper {
    return new DateHelper();
  }

  static from(date: string | Date): DateHelper {
    return new DateHelper(new Date(date));
  }

  /** Format statis untuk tampilan tugas */
  static formatTanggal(dateString: string | null | undefined): string {
    if (!dateString) return "-";

    const date = new Date(dateString);
    return date
      .toLocaleString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
      .replace(".", ":");
  }
}
