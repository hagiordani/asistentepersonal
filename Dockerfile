# Etapa de construcción
FROM node:20-alpine AS builder

WORKDIR /app

# Instalar dependencias
COPY package*.json ./
RUN npm ci

# Copiar el código fuente y compilar
COPY . .
RUN npm run build

# Etapa de producción
FROM node:20-alpine

WORKDIR /app

# Copiar package.json e instalar solo dependencias de producción
COPY package*.json ./
RUN npm ci --omit=dev

# Copiar archivos compilados desde la etapa anterior
COPY --from=builder /app/dist ./dist

# Crear el directorio para datos persistentes (SQLite)
RUN mkdir -p data

# Variables de entorno por defecto
ENV NODE_ENV=production
ENV DATABASE_URL="data/assistant.db"

# Iniciar la aplicación
CMD ["npm", "start"]
