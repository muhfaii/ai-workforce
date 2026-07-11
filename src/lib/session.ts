import "server-only";
import { cookies } from "next/headers";

// No login for this prototype — persona is just a plain cookie set by the
// picker on "/". There's no credential to protect, so no encryption/signing.
export type Persona =
  | { role: "HR" }
  | { role: "BRANCH_MANAGER"; branchId: string; branchName: string };

const COOKIE_NAME = "persona";

export async function getPersona(): Promise<Persona | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Persona;
  } catch {
    return null;
  }
}

export async function setPersona(persona: Persona) {
  const store = await cookies();
  store.set(COOKIE_NAME, JSON.stringify(persona), {
    sameSite: "lax",
    path: "/",
  });
}

export async function clearPersona() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
