# Lumira store: one container, with the database and uploaded photos on a mounted volume at /app/data.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
COPY --from=build /app ./
VOLUME ["/app/data"]
EXPOSE 3000
# Apply migrations, make sure the catalogue and admin exist, then serve.
CMD ["sh", "-c", "npm run db:migrate && npm run db:seed && npx next start -p ${PORT}"]
