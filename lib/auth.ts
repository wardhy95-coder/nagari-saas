import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { db } from "@/db/index";
import * as authSchema from "@/db/schema/auth-schema";

/**
 * BETTER AUTH CONFIGURATION
 * Multi-tenant SaaS Digitalisasi Desa / Nagari.
 */
export const auth = betterAuth({
  advanced: { database: { generateId: "uuid" } },
  trustedOrigins: [
    "http://localhost:3000",
    "http://*.localhost:3000",
    // Codespaces (hanya non-produksi) dan origin tambahan lewat env TRUSTED_ORIGINS (pisah koma).
    ...(process.env.NODE_ENV !== "production" ? ["https://*.app.github.dev"] : []),
    ...(process.env.TRUSTED_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean) ?? []),
  ],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: authSchema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url }) => {
      console.log(`[AUTH] Reset password link untuk ${user.email}: ${url}`);
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        input: false,
      },
      tenantId: {
        type: "string",
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
});

export type Session = typeof auth.$Infer.Session;