# --- Build stage (Debian base so Rollup optional deps install correctly; Alpine/musl has npm optional-dep bugs) ---
FROM node:20-slim AS build
WORKDIR /app

# Backend API URL baked into the frontend at build time (e.g. https://your-backend.com/api/v1 for droplet)
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

# Public site URL baked in at build time. Canonical URLs and og:url have to name one
# host: without this arg the env branch compiles away and the app falls back to
# window.location.origin, so www and the apex each self-canonicalise and Google
# indexes them as two separate copies of the whole site.
ARG VITE_PUBLIC_SITE_URL=https://ethiobuildconnect.et
ENV VITE_PUBLIC_SITE_URL=${VITE_PUBLIC_SITE_URL}

# "Continue with Google": the web client id of the Google Cloud project "Ethio Build Connect".
# Public by nature (it is in every page that shows the button), so it lives here, not in a secret.
# Its authorized origin is https://ethiobuildconnect.et; the backend checks sign-ins against the
# same id (google.oauth.client-id). Build with an empty value to switch the button off.
ARG VITE_GOOGLE_CLIENT_ID=206754264893-5a744d6jfq3h6n6hhhs3ghtita301l0l.apps.googleusercontent.com
ENV VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID}
# The release this build is; shown in the admin portal footer. A local build says "dev".
ARG VITE_APP_VERSION=dev
ARG VITE_GIT_SHA=
ARG VITE_BUILD_TIME=
ENV VITE_APP_VERSION=${VITE_APP_VERSION} VITE_GIT_SHA=${VITE_GIT_SHA} VITE_BUILD_TIME=${VITE_BUILD_TIME}

COPY package*.json ./
RUN npm ci
# Work around npm optional deps bug: explicitly install Rollup native binary for Linux (https://github.com/npm/cli/issues/4828)
RUN npm install @rollup/rollup-linux-x64-gnu@4.59.0 --no-save

COPY . .
RUN npm run build

# --- Runtime stage ---
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
# The image filter (ships with nginx:alpine as a dynamic module) makes the /img/ picture copies.
RUN sed -i '1i load_module modules/ngx_http_image_filter_module.so;' /etc/nginx/nginx.conf \
    && mkdir -p /var/cache/nginx/thumbs && chown nginx:nginx /var/cache/nginx/thumbs

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
