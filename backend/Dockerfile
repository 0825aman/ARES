# ==============================================================================
# MAAR Backend — Multi-Stage Production Dockerfile
# ==============================================================================

# Stage 1: Build dependencies
FROM python:3.12-slim AS builder

WORKDIR /install

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libmagic1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

# Stage 2: Production runtime
FROM python:3.12-slim AS runner

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libmagic1 \
    curl \
    libpango-1.0-0 \
    libpangoft2-1.0-0 \
    libharfbuzz0b \
    libcairo2 \
    libgdk-pixbuf-2.0-0 \
    libffi8 \
    libjpeg62-turbo \
    libopenjp2-7 \
    shared-mime-info \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN groupadd -g 1001 ares && \
    useradd -u 1001 -g ares -m -s /bin/bash ares

# Copy installed Python packages from builder
COPY --from=builder /install /usr/local

# Build-time smoke check: fail the build if WeasyPrint native libs are missing
RUN python -c "import weasyprint"

# Copy application files (includes app/services/report_templates & app/assets/fonts)
COPY alembic.ini .
COPY alembic ./alembic
COPY app ./app

# Create persistent storage directories with correct ownership
RUN mkdir -p /app/data /app/uploads /app/exports && \
    chown -R ares:ares /app

USER ares

EXPOSE 8000

ENV PYTHONUNBUFFERED=1 \
    DATABASE_URL=sqlite+aiosqlite:////app/data/ares.db \
    CHECKPOINT_DB_URL=/app/data/ares_checkpoints.db \
    UPLOAD_DIR=/app/uploads \
    EXPORT_DIR=/app/exports

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:8000/health/live || exit 1

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
