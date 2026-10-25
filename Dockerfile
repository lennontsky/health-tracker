FROM node:22-alpine AS builder

WORKDIR /app
RUN npm i -g pnpm

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

RUN pnpm install --frozen-lockfile

COPY . .

# Build both api and web
RUN pnpm build

FROM node:22-alpine AS runner

WORKDIR /app
RUN npm i -g pnpm

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

# Install only production dependencies
RUN pnpm install --prod --frozen-lockfile

# Copy built assets and release metadata
COPY --from=builder /app/CHANGELOG.md ./CHANGELOG.md
COPY --from=builder /app/packages/shared/src ./packages/shared/src
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/drizzle ./apps/api/drizzle
COPY --from=builder /app/apps/web/dist ./apps/web/dist

# Expose port
EXPOSE 4242

# Start the API which will also serve the static frontend in production
CMD ["pnpm", "--filter", "@health-tracker/api", "start"]
