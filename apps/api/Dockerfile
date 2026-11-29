FROM node:24-alpine AS builder
RUN apk add --no-cache openssl libc6-compat && npm install -g pnpm@9.0.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/database/package.json packages/database/package.json
RUN pnpm install --frozen-lockfile --filter api...
COPY packages/database packages/database
COPY apps/api apps/api
RUN DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/hris_test DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:5433/hris_test pnpm --filter @cahyodev/database build
RUN pnpm --filter api build

FROM node:24-alpine AS runtime
RUN apk add --no-cache openssl libc6-compat
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/packages/database ./packages/database
COPY --from=builder --chown=node:node /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder --chown=node:node /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=node:node /app/apps/api/package.json ./apps/api/package.json
USER node
EXPOSE 3001
CMD ["node", "apps/api/dist/main.js"]
