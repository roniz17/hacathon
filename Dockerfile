# Stage 1: Build the static assets
FROM node:20-alpine AS build

# Install pnpm since the project uses pnpm for dependency management
RUN npm install -g pnpm

WORKDIR /app

# Copy lockfile and package.json to leverage Docker layer caching
COPY pnpm-lock.yaml package.json ./

# Install dependencies using pnpm
RUN pnpm install --frozen-lockfile

# Copy the rest of the application files
COPY . .

# Build the production bundle
RUN pnpm build

# Stage 2: Serve assets with Nginx
FROM nginx:alpine

# Copy the build output from Stage 1 (Vite outputs to the 'dist' directory by default)
COPY --from=build /app/dist /usr/share/nginx/html

# Custom nginx configuration:
# 1. Listen on port 8080 (standard for GCP Cloud Run / App Engine)
# 2. Redirect all SPA client routing queries to index.html
RUN echo 'server { \
    listen 8080; \
    server_name localhost; \
    location / { \
        root /usr/share/nginx/html; \
        index index.html; \
        try_files $uri $uri/ /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf

# Document that the container listens on port 8080
EXPOSE 8080

# Start Nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]
