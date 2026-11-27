import QRCode from "qrcode";

/**
 * Generate QR Code data URL untuk verifikasi surat.
 * QR mengarah ke endpoint publik /verify/[qrToken]
 */
export async function generateQrCodeDataUrl(
  qrToken: string,
  verifyBaseUrl: string
): Promise<string> {
  const verifyUrl = `${verifyBaseUrl}/verify/${qrToken}`;
  return await QRCode.toDataURL(verifyUrl, {
    width: 300,
    margin: 2,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });
}

/**
 * Generate QR Code sebagai buffer (untuk embed ke PDF)
 */
export async function generateQrCodeBuffer(
  qrToken: string,
  verifyBaseUrl: string
): Promise<Buffer> {
  const verifyUrl = `${verifyBaseUrl}/verify/${qrToken}`;
  return await QRCode.toBuffer(verifyUrl, {
    width: 300,
    margin: 2,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });
}