# The public website (apps/landing), a fully static export served by Caddy on port 80. Build context: the repository
# root (the Tailwind preset reads docs/design); landing.Dockerfile.dockerignore keeps the context to what it needs.
FROM node:24-bookworm-slim AS build
RUN npm install -g pnpm@10.20.0
ENV NEXT_TELEMETRY_DISABLED=1 HUSKY=0
WORKDIR /app/apps/landing
COPY apps/landing/package.json apps/landing/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY docs/design/tokens.json /app/docs/design/tokens.json
COPY docs/design/spec/ds/design-system.json /app/docs/design/spec/ds/design-system.json
COPY packages/config /app/packages/config
COPY apps/landing/ ./
RUN pnpm build

FROM caddy:2-alpine
COPY --from=build /app/apps/landing/out /srv
EXPOSE 80
# Folders hold index.html (trailingSlash), so /ar/ and /en/privacy/ resolve; file-server redirects /ar to /ar/.
CMD ["caddy", "file-server", "--root", "/srv", "--listen", ":80"]
