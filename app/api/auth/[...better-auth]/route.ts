import { authHandler } from "@/lib/auth-session";

// toNextJsHandler() mengembalikan objek { GET, POST }, jadi di-destructure.
export const { GET, POST } = authHandler;
