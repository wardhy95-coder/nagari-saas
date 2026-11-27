#!/usr/bin/env bash
###############################################################################
# scripts/dev-start.sh
#
# Pengelola layanan lokal untuk Nagari SaaS (Next.js + PostgreSQL via Docker).
#
# Perintah:
#   ./scripts/dev-start.sh up       : Start database + Next.js dev (jika belum berjalan)
#   ./scripts/dev-start.sh restart  : Stop lalu start ulang semua layanan (idempotent)
#   ./scripts/dev-start.sh down     : Stop semua layanan yang dielola
#   ./scripts/dev-start.sh status   : Tampilkan status layanan
#
# Variabel lingkungan dibaca dari .env (jika ada) dengan fallback default.
###############################################################################
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

ENV_FILE="${PROJECT_DIR}/.env"
ENV_EXAMPLE="${PROJECT_DIR}/.env.example"
DOCKER_COMPOSE_FILE="${PROJECT_DIR}/docker-compose.yml"
CONTAINER_NAME="nagari-saas-db"

APP_PORT="${APP_PORT:-3000}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-nagari_saas}"
DB_USER="${DB_USER:-user}"
DB_PASSWORD="${DB_PASSWORD:-password}"
DB_HOST="${DB_HOST:-localhost}"

PID_DIR="${PROJECT_DIR}/.pids"
APP_PID_FILE="${PID_DIR}/nextjs.pid"

mkdir -p "${PID_DIR}"

log() { echo "[$(date '+%H:%M:%S')] $*"; }
warn() { echo "[$(date '+%H:%M:%S')] ⚠️  $*" >&2; }
error() { echo "[$(date '+%H:%M:%S')] ❌ $*" >&2; exit 1; }

load_env() {
  if [[ -f "${ENV_FILE}" ]]; then
    log "Memuat konfigurasi dari ${ENV_FILE}"
    set -a; . "${ENV_FILE}"; set +a
  elif [[ -f "${ENV_EXAMPLE}" ]]; then
    warn "File .env tidak ditemukan. Menggunakan nilai default dari .env.example"
  fi
  if [[ -n "${DATABASE_URL:-}" ]]; then
    if [[ "${DATABASE_URL}" =~ ^[^:]+://([^:@]+):([^@]*)@([^:/]+)(:([0-9]+))?/([^?]+)(\?.*)?$ ]]; then
      DB_USER="${BASH_REMATCH[1]}"
      DB_PASSWORD="${BASH_REMATCH[2]}"
      DB_HOST="${BASH_REMATCH[3]}"
      if [[ -n "${BASH_REMATCH[5]:-}" ]]; then DB_PORT="${BASH_REMATCH[5]}"; fi
      DB_NAME="${BASH_REMATCH[6]}"
    else
      warn "Format DATABASE_URL tidak dikenali; menggunakan nilai database dari konfigurasi fallback."
    fi
  fi
  APP_PORT="${PORT:-${APP_PORT}}"
}

check_tools() {
  local missing=0
  for tool in node npm npx docker; do
    if ! command -v "${tool}" >/dev/null 2>&1; then
      warn "Tool '${tool}' tidak ditemukan di PATH."
      missing=1
    fi
  done
  if [[ ${missing} -ne 0 ]]; then
    error "Pasang Node.js, npm, dan Docker terlebih dahulu."
  fi
}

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

is_port_in_use() { [[ -n "$(get_pid_by_port "$1")" ]]; }

kill_by_port() {
  local port="$1" pid
  pid="$(get_pid_by_port "${port}")"
  if [[ -n "${pid}" ]]; then
    log "Menghentikan proses pada port ${port} (PID ${pid})..."
    kill "${pid}" 2>/dev/null || true
    sleep 2
    if kill -0 "${pid}" 2>/dev/null; then kill -9 "${pid}" 2>/dev/null || true; fi
  fi
}

db_is_running() {
  docker ps --filter "name=${CONTAINER_NAME}" --filter "status=running" --format "{{.Names}}" 2>/dev/null | grep -q "${CONTAINER_NAME}"
}

db_is_ready() {
  if command -v pg_isready >/dev/null 2>&1; then
    pg_isready -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" >/dev/null 2>&1
  else
    docker exec "${CONTAINER_NAME}" pg_isready -U "${DB_USER}" -d "${DB_NAME}" >/dev/null 2>&1
  fi
}

wait_for_db() {
  local max_wait="${1:-60}" waited=0
  log "Menunggu database siap di ${DB_HOST}:${DB_PORT} (maks. ${max_wait} detik)..."
  while [[ ${waited} -lt ${max_wait} ]]; do
    if db_is_ready; then log "Database siap."; return 0; fi
    sleep 2; waited=$((waited + 2))
  done
  warn "Database belum siap setelah ${max_wait} detik."; return 1
}

ensure_database_exists() {
  if docker ps --filter "name=${CONTAINER_NAME}" --format "{{.Names}}" 2>/dev/null | grep -q "${CONTAINER_NAME}"; then
    if ! docker exec "${CONTAINER_NAME}" psql -U "${DB_USER}" -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" 2>/dev/null | grep -q 1; then
      log "Membuat database '${DB_NAME}'..."
      docker exec "${CONTAINER_NAME}" createdb -U "${DB_USER}" "${DB_NAME}" 2>/dev/null || \
        docker exec "${CONTAINER_NAME}" psql -U "${DB_USER}" -d postgres -c "CREATE DATABASE ${DB_NAME}" 2>/dev/null || \
        warn "Tidak dapat membuat database otomatis."
    fi
  fi
}

app_is_running() {
  if [[ -f "${APP_PID_FILE}" ]]; then
    local pid; pid="$(cat "${APP_PID_FILE}" 2>/dev/null || true)"
    if [[ -n "${pid}" ]] && kill -0 "${pid}" 2>/dev/null; then return 0; fi
  fi
  return 1
}

start_app() {
  if app_is_running; then
    log "Next.js sudah berjalan (PID $(cat "${APP_PID_FILE}"))."; return 0
  fi
  if is_port_in_use "${APP_PORT}"; then
    warn "Port ${APP_PORT} sudah digunakan. Menghentikan..."; kill_by_port "${APP_PORT}"
  fi
  log "Memulai Next.js development server di port ${APP_PORT}..."
  cd "${PROJECT_DIR}"
  nohup npx next dev -p "${APP_PORT}" > "${PID_DIR}/nextjs.log" 2>&1 &
  echo $! > "${APP_PID_FILE}"
  sleep 3
  if app_is_running; then
    log "Next.js berjalan di http://localhost:${APP_PORT} (PID $(cat "${APP_PID_FILE}"))."
  else
    warn "Next.js gagal start. Lihat ${PID_DIR}/nextjs.log"
  fi
}

stop_app() {
  if app_is_running; then
    local pid; pid="$(cat "${APP_PID_FILE}" 2>/dev/null || true)"
    log "Menghentikan Next.js (PID ${pid})..."
    kill "${pid}" 2>/dev/null || true
    sleep 2
    if kill -0 "${pid}" 2>/dev/null; then kill -9 "${pid}" 2>/dev/null || true; fi
    rm -f "${APP_PID_FILE}"
    log "Next.js dihentikan."
  else
    if is_port_in_use "${APP_PORT}"; then
      log "Port ${APP_PORT} digunakan. Menghentikan proses..."; kill_by_port "${APP_PORT}"
    fi
    rm -f "${APP_PID_FILE}"
  fi
}

cmd_up() {
  check_tools; load_env
  if db_is_running; then
    log "Database container sudah berjalan (${CONTAINER_NAME})."
  else
    log "Memulai database container via Docker Compose..."
    docker compose -f "${DOCKER_COMPOSE_FILE}" up -d
    wait_for_db; ensure_database_exists
  fi
  start_app
  log ""
  log "============================================================"
  log "🚀 Nagari SaaS berjalan secara lokal!"
  log "   Aplikasi: http://localhost:${APP_PORT}"
  log "   Database: ${DB_HOST}:${DB_PORT} (${DB_NAME})"
  log "   Subdomain dev: nagari-ujicoba.localhost:${APP_PORT}"
  log "============================================================"
  log ""
  log "Akses superadmin lokal:"
  log "   http://localhost:${APP_PORT}/superadmin"
  log "   Email:    ${SUPERADMIN_EMAIL:-superadmin@local.test}"
  log "   Password: ${SUPERADMIN_PASSWORD:-superadmin123}"
  log ""
}

cmd_restart() {
  log "🔄 Memulai restart semua layanan..."
  cmd_down
  sleep 2
  cmd_up
}

cmd_down() {
  log "🛑 Menghentikan semua layanan..."
  stop_app
  if db_is_running; then
    log "Menghentikan database container (${CONTAINER_NAME})..."
    docker compose -f "${DOCKER_COMPOSE_FILE}" down 2>/dev/null || docker stop "${CONTAINER_NAME}" 2>/dev/null || true
    log "Database container dihentikan."
  else
    log "Database container tidak berjalan."
  fi
  rm -f "${APP_PID_FILE}"
  log "✅ Semua layanan telah dihentikan."
}

cmd_status() {
  check_tools; load_env
  echo ""
  echo "============================================================"
  echo "📊 Status Layanan Nagari SaaS"
  echo "============================================================"
  if db_is_running; then echo "  [✓] Database (Docker):    ${CONTAINER_NAME} di ${DB_HOST}:${DB_PORT}"; else echo "  [✗] Database (Docker):    Tidak berjalan"; fi
  if app_is_running; then echo "  [✓] Next.js:              Berjalan (PID $(cat "${APP_PID_FILE}")) di http://localhost:${APP_PORT}"; else echo "  [✗] Next.js:              Tidak berjalan"; fi
  if is_port_in_use "${APP_PORT}"; then echo "  [•] Port ${APP_PORT}:     Digunakan PID $(get_pid_by_port "${APP_PORT}")"; else echo "  [•] Port ${APP_PORT}:     Tidak terpakai"; fi
  if is_port_in_use "${DB_PORT}"; then echo "  [•] Port ${DB_PORT}:      Digunakan PID $(get_pid_by_port "${DB_PORT}")"; else echo "  [•] Port ${DB_PORT}:      Tidak terpakai"; fi
  echo "============================================================"
  echo ""
}

CMD="${1:-}"
case "${CMD}" in
  up) cmd_up ;;
  restart) cmd_restart ;;
  down) cmd_down ;;
  status) cmd_status ;;
  *) echo "Penggunaan: $0 {up|restart|down|status}"; exit 1 ;;
esac
