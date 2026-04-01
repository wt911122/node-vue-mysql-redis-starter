FROM node:20-alpine AS base
WORKDIR /app

# --- deps stage: install production + build dependencies ---
FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
RUN npm ci --workspace=apps/api --include-workspace-root

# --- build stage: generate prisma client & compile TypeScript ---
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY package.json package-lock.json ./
COPY apps/api/ apps/api/
RUN cd apps/api && npx prisma generate
RUN npm run build -w apps/api

# --- production stage: minimal runtime image ---
FROM base AS production
ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/apps/api/node_modules/.prisma ./apps/api/node_modules/.prisma
COPY apps/api/package.json ./apps/api/
COPY package.json ./

WORKDIR /app/apps/api
EXPOSE 3001
CMD ["node", "dist/server.js"]
