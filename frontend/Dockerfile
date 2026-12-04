# syntax=docker/dockerfile:1
#
# Imagen del frontend: build con Vite y nginx sirviendo dist/.
#   docker build -t pena-frontend frontend
# nginx también hace de proxy de /api hacia BACKEND_URL (por defecto http://backend:8080).

ARG NODE_VERSION=24
ARG PNPM_VERSION=12.8.1

FROM node:${NODE_VERSION}-alpine AS build
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /app

# Dependencias primero para aprovechar la caché de capas
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

COPY index.html vite.config.js tailwind.config.js postcss.config.js tsconfig.json ./
COPY public ./public
COPY src ./src

# Vacío = mismo origen (/api lo redirige nginx). Pasar una URL si el backend vive en otro host.
ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}
RUN pnpm run build

FROM nginx:1.29-alpine
# La imagen oficial pasa los *.template por envsubst al arrancar
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
ENV BACKEND_URL=http://backend:8080
EXPOSE 80
