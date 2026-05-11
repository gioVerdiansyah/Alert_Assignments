import axios, { AxiosInstance } from "axios";
import { env } from "../config/env";
import type { CleanBody } from "../types";

export class ApiClient {
  private client: AxiosInstance;

  constructor(token: string | null = null) {
    this.client = axios.create({
      baseURL: env.SPREADSHEET_URL,
      timeout: 30_000,
      headers: {
        Accept: "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
    });

    // Intercept: langsung kembalikan data, reject dengan pesan error
    this.client.interceptors.response.use(
      (res) => res.data,
      (err) => Promise.reject(err.response?.data ?? err.message),
    );
  }

  // ─── Private Helpers ─────────────────────────────────────────────────

  private clean<T extends CleanBody>(
    obj: T | null | undefined,
  ): Partial<T> | null | undefined {
    if (!obj || typeof obj !== "object") return obj as null | undefined;
    return Object.fromEntries(
      Object.entries(obj).filter(
        ([, v]) => v !== null && v !== undefined && v !== "",
      ),
    ) as Partial<T>;
  }

  private prepare<T extends CleanBody>(
    body: T,
  ): FormData | Partial<T> | null | undefined {
    const cleaned = this.clean(body);
    const hasFile = Object.values(cleaned ?? {}).some(
      (v) => v instanceof Blob || v instanceof File,
    );

    if (hasFile) {
      const fd = new FormData();
      Object.entries(cleaned!).forEach(([k, v]) =>
        fd.append(k, v as string | Blob),
      );
      return fd;
    }

    return cleaned;
  }

  // ─── HTTP Methods ─────────────────────────────────────────────────────

  async get<T = unknown>(path = "", params?: CleanBody): Promise<T> {
    return this.client.get(path, { params: this.clean(params) }) as Promise<T>;
  }

  async post<T = unknown>(path = "", body?: CleanBody): Promise<T> {
    return this.client.post(
      path,
      body ? this.prepare(body) : undefined,
    ) as Promise<T>;
  }

  async put<T = unknown>(path = "", body?: CleanBody): Promise<T> {
    return this.client.put(
      path,
      body ? this.prepare(body) : undefined,
    ) as Promise<T>;
  }

  async delete<T = unknown>(path = "", body?: CleanBody): Promise<T> {
    return this.client.delete(path, { data: this.clean(body) }) as Promise<T>;
  }
}
