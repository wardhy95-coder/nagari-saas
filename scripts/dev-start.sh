#!/usr/bin/env bash
###############################################################################
# scripts/dev-start.sh
#
# Pengelola layanan lokal untuk Nagari SaaS (Next.js + PostgreSQL).
#
# Perintah:
#   ./scripts/dev-start.sh up       : Start database + Next.js dev
#   ./scripts/dev-start.sh restart  : Stop lalu start ulang semua layanan
#   ./scripts/dev-start.sh down     : Stop semua layanan yang dielola
#
# Variabel lingkungan dibaca dari .env (jika ada) dengan fallback default.
###############################################################################
set -euo pipefail

# ---------------------------------------------------------------------------
# Konfigurasi default
# ---------------------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

ENV_FILE="${PROJECT_DIR}/.env"
ENV_EXAMPLE="${PROJECT_DIR}/.env.example"

APP_PORT="${APP_PORT:-3000}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-nagari_saas}"
DB_USER="${DB_USER:-user}"
DB_PASSWORD="${DB_PASSWORD:-password}"
DB_HOST="${DB_HOST:-localhost}"

DOCKER_COMPOSE_FILE="${PROJECT_DIR}/docker-compose.yml"
CONTAINER_NAME="nagari-saas-db"

# ---------------------------------------------------------------------------
# Utilitas
# ---------------------------------------------------------------------------
log() {
  echo "[$(date '+%H:%M:%S')] $*"
}

warn() {
  echo "[$(date '+%H:%M:%S')] ⚠️  $*" >&2
}

error() {
  echo "[$(date '+%H:%M:%S')] ❌ $*" >&2
  exit 1
}

# Muat .env jika ada (tidak menimpa env yang sudah ada di shell)
load_env() {
  if [[ -f "${ENV_FILE}" ]]; then
    log "Memuat konfigurasi dari ${ENV_FILE}"
    set -a
    . "${ENV_FILE}"
    set +a
  elif [[ -f "${ENV_EXAMPLE}" ]]; then
    warn "File .env tidak ditemukan. Salin dari .env.example dan isi nilai rahasia sebelum menjalankan produksi."
    log "Menggunakan nilai default dari .env.example"
  fi

  if [[ -n "${DATABASE_URL:-}" ]]; then
    DB_USER=$(echo "${DATABASE_URL}" | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
    DB_PASSWORD=$(echo "${DATABASE_URL}" | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
    DB_HOST=$(echo "${DATABASE_URL}" | sed -n 's/.*@\([^:]*\):.*/\1/p')
    DB_PORT=$(echo "${DATABASE_URL}" | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
    DB_NAME=$(echo "${DATABASE_URL}" | sed -n 's/.*\/\([^?]*\).*/\1/p')
  fi

  APP_PORT="${PORT:-${APP_PORT}}"
}

mkdir -p "${PID_DIR}"

# ---------------------------------------------------------------------------
# Cek ketersediaan tools
# ---------------------------------------------------------------------------
check_tools() {
  local missing=0
  for tool in node npm npx; do
    if ! command -v "${tool}" >/dev/null 2>&1; then
      warn "Tool '${tool}' tidak ditemukan di PATH."
      missing=1
    fi
  done

  if [[ ${missing} -ne 0 ]]; then
    error "Beberapa tools wajib tidak tersedia. Pasang Node.js dan npm terlebih dahulu."
  fi
}

# ---------------------------------------------------------------------------
# Deteksi proses yang memakai port
# ---------------------------------------------------------------------------
get_pid_by_port() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -ti tcp:"${port}" 2>/dev/null || true
  elif command -v fuser >/dev/null 2>&1; then
    fuser "${port}/tcp" 2>/dev/null || true
  elif command -v ss >/dev/null 2>&1; then
    ss -ltnp 2>/dev/null | grep ":${port}" | awk '{print $NF}' | sed 's/.*pid=\([0-9]*\).*/\1/' || true
  fi
}

is_port_in_use() {
  local port="$1"
  [[ -n "$(get_pid_by_port "${port}")" ]]
}

# ---------------------------------------------------------------------------
# Database: Docker Compose atau PostgreSQL lokal
# ---------------------------------------------------------------------------
db_is_ready() {
  if command -v pg_isready >/dev/null 2>&1; then
    pg_isready -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" >/dev/null 2>&1
  elif command -v psql >/dev/null 2>&1; then
    PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -c "SELECT 1" >/dev/null 2>&1
  else
    return 1
  fi
}

wait_for_db() {
  local max_wait="${1:-60}"
  local waited=0
  log "Menunggu database siap di ${DB_HOST}:${DB_PORT} (maks. ${max_wait} detik)..."
  while [[ ${waited} -lt ${max_wait} ]]; do
    if db_is_ready; then
      log "Database siap menerima koneksi."
      return 0
    fi
    sleep 2
    waited=$((waited + 2))
  done
  warn "Database belum siap setelah ${max_wait} detik."
  return 1
}

ensure_database_exists() {
  if command -v psql >/dev/null 2>&1; then
    if ! PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" 2>/dev/null | grep -q 1; then
      log "Membuat database '${DB_NAME}'..."
      PGPASSWORD="${DB_PASSWORD}" createdb -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" "${DB_NAME}" 2>/dev/null || \
        PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d postgres -c "CREATE DATABASE ${DB_NAME}" 2>/dev/null || \
        warn "Tidak dapat membuat database secara otomatis. Buat secara manual jika diperlukan."
    fi
  fi
}