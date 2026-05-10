# syntax=docker/dockerfile:1.7
FROM node:20-bookworm AS base
WORKDIR /app
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/

FROM base AS dev
RUN npm install
COPY apps/api ./apps/api
WORKDIR /app/apps/api
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "run", "dev"]

FROM base AS build
RUN npm install
COPY apps/api ./apps/api
WORKDIR /app/apps/api
RUN npx prisma generate && npm run build

FROM node:20-bookworm-slim AS prod
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/package.json ./
COPY --from=build /app/apps/api/package.json ./apps/api/
WORKDIR /app/apps/api
ENV NODE_ENV=production
EXPOSE 3000
ENTRYPOINT ["/bin/sh", "-c", "npx prisma db push && exec node dist/index.js"]
