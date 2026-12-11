FROM node:22-bookworm-slim AS frontend
WORKDIR /build
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
COPY frontend/apps/client/package.json apps/client/
COPY frontend/apps/server/package.json apps/server/
COPY frontend/packages/shared/package.json packages/shared/
RUN --mount=type=cache,id=uca-centres-pnpm,target=/pnpm/store \
    corepack enable && corepack prepare pnpm@10.34.0 --activate \
    && pnpm --filter client... install --frozen-lockfile --store-dir /pnpm/store
COPY frontend/ ./
RUN pnpm --filter client build

FROM composer:2 AS composer

FROM php:8.4-apache-bookworm
WORKDIR /var/www/html
RUN apt-get update \
    && apt-get install -y --no-install-recommends unzip libzip-dev \
        libfreetype6-dev libjpeg62-turbo-dev libpng-dev libonig-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j2 pdo_mysql gd mbstring zip \
    && a2enmod rewrite \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer /usr/bin/composer /usr/local/bin/composer
COPY docker/portal.conf /etc/apache2/sites-available/000-default.conf
COPY docker/uploads.ini /usr/local/etc/php/conf.d/portal-uploads.ini
COPY backend/ ./
RUN --mount=type=cache,id=uca-centres-composer,target=/tmp/composer-cache \
    COMPOSER_CACHE_DIR=/tmp/composer-cache COMPOSER_ALLOW_SUPERUSER=1 composer install --no-interaction --prefer-dist \
    && mkdir -p storage/app/private/videos-centres storage/app/private/logos-centres storage/app/private/portraits-centres \
    && chown -R www-data:www-data storage bootstrap/cache \
    && ln -s /var/www/html/storage/app/public /var/www/html/public/storage
COPY --from=frontend /build/apps/client/dist/ /var/www/html/public/
CMD ["sh", "-ec", "php artisan migrate --force && exec apache2-foreground"]
