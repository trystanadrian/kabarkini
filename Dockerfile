# Dockerfile — KabarKini Backend
# Kompatibel dengan Railway, Render, Fly.io

FROM node:20-alpine

# Install build tools untuk better-sqlite3
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Install dependencies dulu (layer caching)
COPY package*.json ./
RUN npm ci --only=production

# Copy source
COPY src/ ./src/

# Buat folder data untuk SQLite
RUN mkdir -p /app/data

# Non-root user untuk keamanan
RUN addgroup -S kabarkini && adduser -S kabarkini -G kabarkini
RUN chown -R kabarkini:kabarkini /app
USER kabarkini

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3001/health || exit 1

CMD ["node", "src/index.js"]
