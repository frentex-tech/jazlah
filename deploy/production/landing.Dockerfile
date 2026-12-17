# Build from the repository root.
FROM node:24-bookworm-slim AS build
RUN npm install -g pnpm@10.20.0
ENV NEXT_TELEMETRY_DISABLED=1 HUSKY=0
WORKDIR /app/apps/landing
COPY packages /app/packages
COPY apps/landing/package.json apps/landing/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY docs/design/tokens.json /app/docs/design/tokens.json
COPY docs/design/spec/ds/design-system.json /app/docs/design/spec/ds/design-system.json
COPY apps/landing/ ./
RUN pnpm build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/apps/landing/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/landing/.next/static ./apps/landing/.next/static
COPY --from=build --chown=node:node /app/apps/landing/public ./apps/landing/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=4s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health/',{redirect:'error'}).then(r=>process.exit(r.ok?0:1))"]
CMD ["node", "apps/landing/server.js"]
