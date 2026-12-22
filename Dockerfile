# Alpine 3.22 is the last release with PostgreSQL 16 tools, which must match the database.
FROM node:20-alpine3.22 AS base

# ── Dependencies ────────────────────────────────────────
FROM base AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# ── Builder ─────────────────────────────────────────────
FROM base AS builder
RUN apk add --no-cache openssl
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx prisma generate
RUN npm run build

# ── Runner ──────────────────────────────────────────────
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache openssl postgresql16-client gzip
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

# Standalone output
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/entrypoint.sh ./entrypoint.sh
COPY --from=builder /app/scripts ./scripts

# New volumes copy their owner from these folders, so the app can write to them
RUN mkdir -p /app/uploads /opt/backups/wcwiki && chown nextjs:nodejs /app/uploads /opt/backups/wcwiki

ARG GIT_SHA=""
ENV GIT_SHA=$GIT_SHA

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Startup syncs the search index first, so allow it a few minutes
HEALTHCHECK --interval=30s --timeout=10s --start-period=180s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

CMD ["sh", "entrypoint.sh"]
