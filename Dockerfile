FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json server.json ./
COPY src ./src
RUN npm run build
ENTRYPOINT ["node", "dist/index.js"]
