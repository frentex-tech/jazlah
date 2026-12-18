# The dashboard's production image. Build context: the repository root (the dashboard reads
# docs/design/tokens.json); dashboard.Dockerfile.dockerignore keeps the context to what it needs.
FROM node:24-bookworm-slim AS build
RUN npm install -g pnpm@10.20.0
ENV NEXT_TELEMETRY_DISABLED=1 HUSKY=0
WORKDIR /app/apps/dashboard
COPY apps/dashboard/package.json apps/dashboard/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY docs/design/tokens.json /app/docs/design/tokens.json
COPY docs/design/spec/ds/design-system.json /app/docs/design/spec/ds/design-system.json
COPY packages/config /app/packages/config
COPY apps/dashboard/ ./
# Fixed at build time (CSP): the storage origin uploads POST to and media loads from.
ARG MEDIA_ORIGINS
ENV MEDIA_ORIGINS=${MEDIA_ORIGINS} NODE_ENV=production
# Sentry, also fixed at build time (CSP and bundles). Empty: off.
ARG NEXT_PUBLIC_SENTRY_DSN=
ENV NEXT_PUBLIC_SENTRY_DSN=${NEXT_PUBLIC_SENTRY_DSN}
# No prune: next start loads next.config.ts, which needs typescript (a dev dependency).
RUN sh scripts/deploy-guard.sh && pnpm build

FROM node:24-bookworm-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
WORKDIR /app/apps/dashboard
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3000
CMD ["sh", "-c", "sh scripts/deploy-guard.sh && node_modules/.bin/next start -p 3000"]
