# syntax=docker/dockerfile:1

# --- Étape 1 : build des assets Tailwind (aucun outil Node dans l'image finale)
FROM node:26-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY tailwind.config.js ./
COPY config/app.php ./config/app.php
COPY assets ./assets
COPY *.php sw.js manifest.webmanifest ./

RUN npm run build

# --- Étape 2 : exécution PHP, utilisateur non-root, sans Node ni node_modules
FROM php:8.4-cli AS runtime

WORKDIR /app

ENV PORT=8080

COPY --from=build --chown=www-data:www-data /app/*.php ./
COPY --from=build --chown=www-data:www-data /app/sw.js /app/manifest.webmanifest ./
COPY --from=build --chown=www-data:www-data /app/config ./config
COPY --from=build --chown=www-data:www-data /app/assets ./assets

RUN mkdir -p /app/assets/uploads/pharmacies \
    && chown -R www-data:www-data /app

USER www-data

EXPOSE 8080

CMD ["sh", "-c", "exec php -S 0.0.0.0:${PORT:-8080} router.php"]
