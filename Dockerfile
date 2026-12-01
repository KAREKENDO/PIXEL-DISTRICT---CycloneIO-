FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run typecheck && npm run build && mkdir -p /app/server/data && chown -R node:node /app/server/data
USER node
EXPOSE 3060
CMD ["./node_modules/.bin/tsx","server/src/index.ts"]
