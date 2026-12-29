FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 AV_RECORDS=/data/apex.sqlite
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY packages/ ./packages/
COPY apps/server/ ./apps/server/
COPY apps/client/public/circuits/ ./apps/client/public/circuits/
CMD ["node","apps/server/server.mjs"]
