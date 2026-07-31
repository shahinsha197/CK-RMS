# Python 3.13 Base Image
FROM python:3.13-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY . .

# Create uploads directory (for local dev — production uses Supabase Storage)
RUN mkdir -p uploads/products

# Railway sets PORT env var — default to 8000 for local Docker
ENV PORT=8000
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

EXPOSE $PORT

CMD uvicorn app.main:app --host 0.0.0.0 --port $PORT
