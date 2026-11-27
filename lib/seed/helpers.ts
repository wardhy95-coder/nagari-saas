import { db } from "@/db/index";
import {
  user as authUser,
  account as authAccount,
} from "@/db/schema/auth-schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const SEED_PASSWORD = "rahasia123";

/**
 * Hash password dengan bcrypt untuk tabel `account` milik better-auth.
 * better-auth menyimpan password sebagai bcrypt hash di kolom `account.password`.
 */
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

/**
 * Buat user + account better-auth (email/password provider).
 * Mengembalikan { user, created }.
 * Jika user sudah ada (email duplikat), ambil data yang ada tanpa membuat duplikat.
 */
export async function createAuthUserAccount({
  email,
  password,
  name,
}: {
  email: string;
  password: string;
  name: string;
}) {
  const [user] = await db
    .insert(authUser)
    .values({
      email,
      emailVerified: true,
      name,
      image: null,
    })
    .onConflictDoNothing({
      target: authUser.email,
    })
    .returning();

  if (!user) {
    // User sudah ada, ambil data yang ada
    const [existing] = await db
      .select()
      .from(authUser)
      .where(eq(authUser.email, email))
      .limit(1);
    if (!existing) {
      throw new Error(`Gagal mengambil user ${email}`);
    }
    return { user: existing, created: false };
  }

  const hashedPassword = await hashPassword(password);
  await db.insert(authAccount).values({
    accountId: email,
    providerId: "email",
    userId: user.id,
    password: hashedPassword,
  });

  return { user, created: true };
}