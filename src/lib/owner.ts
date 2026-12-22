import { cookies } from "next/headers";

export const OWNER_COOKIE = "owner_id";

export async function getOwnerId(): Promise<string | null> {
  const store = await cookies();
  const v = store.get(OWNER_COOKIE)?.value;
  return v && /^[a-f0-9-]{36}$/.test(v) ? v : null;
}
