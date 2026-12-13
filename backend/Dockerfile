FROM node:24-alpine
ENV NODE_OPTIONS="--max-old-space-size=2048 --enable-source-maps"
RUN apk add --no-cache openssl
WORKDIR /app
ENV npm_config_fetch_timeout=600000 \
    npm_config_fetch_retries=10 \
    npm_config_network_concurrency=2 \
    npm_config_store_dir=/pnpm/store

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN npm install -g pnpm@11
# Cache mount persists the pnpm store across build attempts, so a retry after a
# network failure resumes instead of re-downloading everything ("reused 0").
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile
COPY . .
RUN pnpm exec prisma generate
EXPOSE 5021 8021
CMD ["pnpm", "start"]