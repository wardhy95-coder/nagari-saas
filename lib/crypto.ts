import crypto from "crypto";

/**
 * UTILITAS KRYPTOGRAFI PII (Aturan #4 UU PDP)
 *
 * - hashIdentifier: HMAC-SHA256 blind index untuk pencarian eksak & keunikan NIK / No KK.
 * - encryptPII / decryptPII: AES-256-GCM. Output base64(IV || TAG || CIPHERTEXT).
 *   Dekripsi hanya dilakukan di server memori saat penerbitan surat, dengan audit log.
 * - maskNik: masking tampilan UI (130605******0001).
 */

const ENCRYPTION_KEY_B64 = process.env.PII_ENCRYPTION_KEY;
const HMAC_KEY_B64 = process.env.PII_HMAC_KEY;

if (!ENCRYPTION_KEY_B64 || !HMAC_KEY_B64) {
  throw new Error("PII_ENCRYPTION_KEY dan PII_HMAC_KEY wajib diisi di .env");
}

const ENC_KEY = Buffer.from(ENCRYPTION_KEY_B64, "base64");
const HMAC_KEY = Buffer.from(HMAC_KEY_B64, "base64");

if (ENC_KEY.length !== 32) {
  throw new Error("PII_ENCRYPTION_KEY harus 32 bytes (AES-256)");
}

/**
 * Blind index HMAC-SHA256. Tidak reversible. Digunakan sebagai indeks pencarian eksak.
 */
export function hashIdentifier(val: string | null): string | null {
  if (!val) return null;
  return crypto.createHmac("sha256", HMAC_KEY).update(val).digest("hex");
}

/**
 * Enkripsi simetris AES-256-GCM.
 * Output: base64(IV(12) || AUTH_TAG(16) || CIPHERTEXT)
 */
export function encryptPII(val: string | null): string | null {
  if (!val) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", ENC_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(val, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

/**
 * Dekripsi ciphertext yang dihasilkan encryptPII.
 * Harus dipanggil dalam konteks transaksi yang sudah SET LOCAL app.current_tenant_id
 * dan selalu diikuti oleh penulisan log_aktivitas event DECRYPT_NIK.
 */
export function decryptPII(cipher: string | null): string | null {
  if (!cipher) return null;
  const data = Buffer.from(cipher, "base64");
  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const encrypted = data.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", ENC_KEY, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Enkripsi berkas hasil ekspor (Excel/PDF) dengan password (Aturan: data sensitif
 * tidak boleh menyebar dalam bentuk berkas teks biasa).
 * Format output: salt(16) || iv(12) || authTag(16) || ciphertext.
 * Kunci dipecahkan dari password melalui scrypt (AES-256-GCM).
 */
export function encryptFileBuffer(password: string, buffer: Buffer): Buffer {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(password, salt, 32);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([salt, iv, tag, ciphertext]);
}

/**
 * Dekripsi buffer yang dihasilkan encryptFileBuffer.
 * Melempar error jika password salah (auth tag tidak cocok).
 */
export function decryptFileBuffer(password: string, data: Buffer): Buffer {
  const salt = data.subarray(0, 16);
  const iv = data.subarray(16, 28);
  const tag = data.subarray(28, 44);
  const ciphertext = data.subarray(44);
  const key = crypto.scryptSync(password, salt, 32);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Masking NIK untuk tampilan UI standar.
 * Contoh: 130605******0001
 */
export function maskNik(nik: string | null): string | null {
  if (!nik) return null;
  if (nik.length < 8) return nik;
  return `${nik.slice(0, 6)}******${nik.slice(-4)}`;
}