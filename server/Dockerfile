# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy shared types first
COPY shared ./shared

# Copy server package files
COPY server/package*.json ./server/
COPY server/tsconfig.json ./server/

# Install dependencies
WORKDIR /app/server
RUN npm ci

# Copy server source code
COPY server ./

# Build TypeScript
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY server/package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev

# Copy built files from builder stage
COPY --from=builder /app/server/dist ./dist

# Expose port
EXPOSE 3080

# Start the server
CMD ["node", "dist/server/src/app.js"]