FROM node:alpine
WORKDIR /app
COPY package*.json  /app
COPY pnpm-lock.yaml /app
RUN npm install -g pnpm 
RUN cd /app
RUN pnpm install
# RUN prisma generate
COPY . .
RUN pnpm exec prisma generate
RUN pnpm exec prisma migrate dev
EXPOSE 5021
CMD ["pnpm", "start"]