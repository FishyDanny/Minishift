FROM node:18-alpine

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

# Expose port
EXPOSE 3000

# Start the development server
CMD ["npm", "start"]