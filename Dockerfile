FROM node:24-slim

RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

ENV NODE_ENV=production
ENV DATABASE_PATH=/app/data/ksir.db

RUN mkdir -p /app/data && pnpm run build

VOLUME ["/app/data"]
EXPOSE 3000

CMD ["sh", "-c", "pnpm exec next start -H 0.0.0.0 -p ${PORT:-3000}"]
