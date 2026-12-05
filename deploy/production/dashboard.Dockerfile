# The dashboard's production image. Build context: apps/dashboard/.
FROM node:24-bookworm-slim AS build
RUN npm install -g pnpm@10.20.0
ENV NEXT_TELEMETRY_DISABLED=1 HUSKY=0
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Fixed at build time (CSP): the storage origin uploads POST to and media loads from.
ARG MEDIA_ORIGINS
ENV MEDIA_ORIGINS=${MEDIA_ORIGINS} NODE_ENV=production
RUN sh scripts/deploy-guard.sh && pnpm build && pnpm prune --prod

FROM node:24-bookworm-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /app ./
USER node
EXPOSE 3000
CMD ["sh", "-c", "sh scripts/deploy-guard.sh && node_modules/.bin/next start -p 3000"]
