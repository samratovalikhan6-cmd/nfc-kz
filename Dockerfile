FROM node:24-alpine

WORKDIR /app

# Сначала зависимости — для кэширования слоёв
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

# Затем код приложения
COPY . .

ENV NODE_ENV=production \
    PORT=3000

EXPOSE 3000

CMD ["node", "server.js"]
