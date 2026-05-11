# ─── Base image ───────────────────────────────────────────────────────────────
FROM node:20

WORKDIR /app

# ─── System dependencies (native module builds & SSL) ─────────────────────────
RUN apt-get update && apt-get install -y \
    git \
    python3 \
    make \
    g++ \
    build-essential \
    libc6-dev \
    ca-certificates \
    curl \
    && update-ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# ─── Install Bun ──────────────────────────────────────────────────────────────
RUN curl -fsSL https://bun.sh/install | bash
ENV PATH="/root/.bun/bin:${PATH}"

# ─── Install dependencies ─────────────────────────────────────────────────────
COPY package.json ./
# Copy lockfile only if it exists (won't fail if missing)
COPY package*.json bun.lock* ./
RUN bun install

# ─── Copy source ──────────────────────────────────────────────────────────────
COPY . .

# ─── Persistent auth directory ────────────────────────────────────────────────
RUN mkdir -p auth_info_baileys && chown -R 1000:1000 /app

# ─── Environment ──────────────────────────────────────────────────────────────
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

# ─── Healthcheck ──────────────────────────────────────────────────────────────
HEALTHCHECK --interval=60s --timeout=30s --start-period=180s --retries=5 \
    CMD curl -f http://localhost:3000/ || exit 1

CMD ["bun", "src/index.ts"]