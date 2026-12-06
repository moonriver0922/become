# 「进山 · Become」Production Container Image (Node 22 + built-in node:sqlite)
FROM node:22-slim AS base
WORKDIR /app

# Install locked production & build dependencies
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# Build Next.js production bundle & verify privacy build checks
FROM deps AS builder
COPY . .
ENV NODE_ENV=production
RUN npm run build

# Minimal production runtime image
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV ZHIHU_TRANSPORT=http
ENV BECOME_DB_PATH=/data/become.sqlite
ENV BECOME_USAGE_DB_PATH=/data/become.sqlite

RUN mkdir -p /data && chown -R node:node /data

COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/src ./src

USER node
EXPOSE 3000

CMD ["npx", "next", "start", "--hostname", "0.0.0.0", "--port", "3000"]
