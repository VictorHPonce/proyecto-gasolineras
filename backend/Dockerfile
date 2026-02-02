# Etapa de desarrollo
FROM node:22-alpine AS dev

# Crear carpeta de trabajo
WORKDIR /app

# Copiar package.json y package-lock.json
COPY package*.json ./

# Instalar dependencias
RUN npm install

# Copiar todo el código fuente
COPY . .

# Exponer puerto
EXPOSE 5000

# Comando para desarrollo
CMD ["npm", "run", "dev"]
