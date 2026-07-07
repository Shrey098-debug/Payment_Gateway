# ── VaultLedger — production image ─────────────────────────────────
FROM node:20-alpine AS base

WORKDIR /app

# Install production dependencies first (cached layer)
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
EXPOSE 3000

# Run as the unprivileged node user
USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "server.js"]