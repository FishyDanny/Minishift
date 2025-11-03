# Development stage
FROM node:18-alpine AS development

WORKDIR /app

# Copy shared types first
COPY shared ./shared

# Copy client package files
COPY client/package*.json ./client/

# Install dependencies
WORKDIR /app/client
RUN npm install

# Copy client source code
COPY client ./

# Build argument for backend URL
ARG REACT_APP_BACKEND_URL=http://localhost:3080
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL

# Enable polling for file watching in Docker
ENV CHOKIDAR_USEPOLLING=true
ENV WATCHPACK_POLLING=true

# Expose port
EXPOSE 3000

# Start the development server
CMD ["npm", "start"]

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

# Copy shared types first
COPY shared ./shared

# Copy client package files
COPY client/package*.json ./client/

# Install dependencies
WORKDIR /app/client
RUN npm ci

# Copy client source code
COPY client ./

# Build argument for backend URL
ARG REACT_APP_BACKEND_URL=http://localhost:3080
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL

# Build the app
RUN npm run build

# Expose port
EXPOSE 3000

# Serve using a simple HTTP server
RUN npm install -g serve
CMD ["serve", "-s", "build", "-l", "3000"]