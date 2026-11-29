# Собирает статическую сборку и копирует её в общий том, который раздаёт nginx.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci || npm install
COPY . .
RUN npm run build

FROM node:22-alpine
COPY --from=build /app/dist /app/dist
CMD ["sh", "-c", "find /dist -mindepth 1 -delete && cp -r /app/dist/. /dist/ && echo 'frontend build copied'"]
