FROM node:24-alpine AS ui-builder
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
COPY .npmrc .npmrc
RUN npm install -g pnpm@11 && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build
FROM nginx:alpine
COPY --from=ui-builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]