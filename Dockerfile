# syntax=docker/dockerfile:1
# Asy-Syaikhoni — TanStack Start (Bun + srvx) + Postgres/Drizzle.

FROM oven/bun:1.4-slim AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM oven/bun:1.4-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Nilai dummy: build hanya merender / dan /sejarah. Server bundle di-import
# saat prerender, jadi modul auth butuh secret — bukan koneksi database.
ENV DATABASE_URL=postgres://build:build@127.0.0.1:5432/build \
    BETTER_AUTH_SECRET=build-only-secret-0123456789abcdef \
    BETTER_AUTH_URL=http://localhost:8094 \
    NODE_ENV=production
RUN bun run build

FROM oven/bun:1.4-slim AS prod-deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

FROM oven/bun:1.4-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8094
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/drizzle ./drizzle
# Sumber lengkap dibutuhkan `bun run src/db/seed.ts` (bootstrap admin + impor
# konten sekali jalan). Tidak ada data PII di dalam image: seed/santri.json
# di-mount dari host saat impor.
COPY --from=build /app/src ./src
COPY --from=build /app/seed/amalan.json ./seed/amalan.json
COPY --from=build /app/tsconfig.json ./tsconfig.json
COPY --from=build /app/package.json ./package.json
RUN mkdir -p /app/uploads
EXPOSE 8094
CMD ["bun", "run", "start"]