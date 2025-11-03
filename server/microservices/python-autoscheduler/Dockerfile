# Development stage
FROM python:3.11-slim AS development

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port
EXPOSE 3081

# Run with uvicorn auto-reload for FastAPI
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "3081", "--reload"]

# Production stage
FROM python:3.11-slim AS production

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port
EXPOSE 3081

# Run the application
CMD ["python", "main.py"]