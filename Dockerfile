# Imagen oficial de Node.js (versión LTS, ligera)
FROM node:22-alpine

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

COPY backend/package.json backend/package-lock.json ./backend/
RUN cd backend && npm ci --omit=dev && npm cache clean --force


COPY backend/ ./backend/
COPY frontend/ ./frontend/


RUN mkdir -p /app/backend/public/images \
    && chown -R node:node /app/backend/public/images

# No ejecutamos la aplicación como root
USER node

WORKDIR /app/backend

# Puerto de Express
EXPOSE 3000

CMD ["node", "server.js"]
