FROM node:20-alpine
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm@7 && pnpm install --frozen-lockfile
COPY . .
RUN pnpm exec prisma generate
EXPOSE 5021
CMD ["pnpm", "start"]