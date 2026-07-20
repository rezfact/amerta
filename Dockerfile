FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
COPY scripts ./scripts
RUN npm ci

COPY . .

RUN test -f user-config.json || cp user-config.example.json user-config.json

ENV NODE_ENV=production

CMD ["node", "index.js"]
