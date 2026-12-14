import crypto from "crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

const ADMIN_COOKIE_NAME = "unr_admin_session";

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "change-me-admin";
}

export async function isAuthenticated(): Promise<boolean> {
  await connection();
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return false;
  }

  return sessionToken === getExpectedToken();
}

export function getExpectedToken(): string {
  const pass = getAdminPassword();
  return crypto.createHash("sha256").update(`unr-admin-auth-${pass}`).digest("hex");
}

export { ADMIN_COOKIE_NAME };
