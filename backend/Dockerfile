FROM node:22-alpine

WORKDIR /app

COPY backend/package.json backend/package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

COPY backend/src ./src
# openapi path: from modules/docs → ../../../../docs = /docs
COPY docs/openapi.yaml /docs/openapi.yaml

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/v1/health >/dev/null || exit 1

CMD ["node", "src/server.js"]
