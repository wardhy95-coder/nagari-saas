import { authHandler } from "@/lib/auth-session";

/**
 * Rute Better Auth: /api/auth/*
 * - sign-up/email
 * - sign-in/email
 * - sign-out
 * - session
 * - change-password
 * - ...
 *
 * Semua autentikasi dikelola better-auth. Setelah login berhasil,
 * Server Action requireAuth() akan mencocokkan session user dengan
 * tabel `pengguna` (tenant_id + peran) untuk otorisasi RBAC.
 */
export const GET = authHandler;
export const POST = authHandler;
export const PUT = authHandler;
export const PATCH = authHandler;
export const DELETE = authHandler;