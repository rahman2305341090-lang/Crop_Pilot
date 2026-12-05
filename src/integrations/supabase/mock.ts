import type { AuthChangeEvent, Session, SupabaseClient, User } from "@supabase/supabase-js";
import type { AppRole } from "@/lib/auth-schemas";
import type { Database } from "./types";

type MockAccount = {
  id: string;
  email: string;
  password: string;
  role: AppRole;
  user_metadata: Record<string, unknown>;
  created_at: string;
  email_confirmed_at: string | null;
};

type MockTokenPayload = {
  sub: string;
  email: string;
  role: AppRole;
};

const STORAGE_USERS_KEY = "croppilot.mock.users.v1";
const STORAGE_SESSION_KEY = "croppilot.mock.session.v1";
const DAY_MS = 86_400_000;
const BASE_TIME = Date.now();

const SEED_ACCOUNTS: MockAccount[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    email: "admin@croppilot.local",
    password: "Admin123!",
    role: "admin",
    user_metadata: {
      full_name: "Dr. Tariq Rahman",
      location: "Dhaka",
    },
    created_at: new Date(BASE_TIME - 6 * DAY_MS).toISOString(),
    email_confirmed_at: new Date(BASE_TIME - 6 * DAY_MS).toISOString(),
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    email: "farmer@croppilot.local",
    password: "Farmer123!",
    role: "farmer",
    user_metadata: {
      full_name: "Kamrul Hasan",
      role: "farmer",
      location: "Bogura Sadar, Bogura",
    },
    created_at: new Date(BASE_TIME - 4 * DAY_MS).toISOString(),
    email_confirmed_at: new Date(BASE_TIME - 4 * DAY_MS).toISOString(),
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    email: "officer@croppilot.local",
    password: "Officer123!",
    role: "officer",
    user_metadata: {
      full_name: "Nusrat Jahan",
      role: "officer",
      organization: "Department of Agricultural Extension",
      designation: "Upazila Agriculture Officer",
    },
    created_at: new Date(BASE_TIME - 3 * DAY_MS).toISOString(),
    email_confirmed_at: new Date(BASE_TIME - 3 * DAY_MS).toISOString(),
  },
  {
    id: "00000000-0000-4000-8000-000000000004",
    email: "rahim.farmer@croppilot.local",
    password: "Farmer123!",
    role: "farmer",
    user_metadata: {
      full_name: "Abdur Rahim",
      role: "farmer",
      location: "Paba, Rajshahi",
    },
    created_at: new Date(BASE_TIME - 2 * DAY_MS).toISOString(),
    email_confirmed_at: new Date(BASE_TIME - 2 * DAY_MS).toISOString(),
  },
  {
    id: "00000000-0000-4000-8000-000000000005",
    email: "salma.farmer@croppilot.local",
    password: "Farmer123!",
    role: "farmer",
    user_metadata: {
      full_name: "Salma Begum",
      role: "farmer",
      location: "Mithapukur, Rangpur",
    },
    created_at: new Date(BASE_TIME - 1 * DAY_MS).toISOString(),
    email_confirmed_at: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000006",
    email: "faruk.officer@croppilot.local",
    password: "Officer123!",
    role: "officer",
    user_metadata: {
      full_name: "Md. Faruk Ahmed",
      role: "officer",
      organization: "Bangladesh Agricultural Research Institute",
      designation: "Senior Scientific Officer",
    },
    created_at: new Date(BASE_TIME - 1 * DAY_MS).toISOString(),
    email_confirmed_at: new Date(BASE_TIME - 1 * DAY_MS).toISOString(),
  },
  {
    id: "00000000-0000-4000-8000-000000000007",
    email: "sumaiya.farmer@croppilot.local",
    password: "Farmer123!",
    role: "farmer",
    user_metadata: {
      full_name: "Sumaiya Akter",
      role: "farmer",
      location: "Beanibazar, Sylhet",
    },
    created_at: new Date(BASE_TIME).toISOString(),
    email_confirmed_at: new Date(BASE_TIME).toISOString(),
  },
  {
    id: "00000000-0000-4000-8000-000000000008",
    email: "mahmud.officer@croppilot.local",
    password: "Officer123!",
    role: "officer",
    user_metadata: {
      full_name: "Mahmudul Haque",
      role: "officer",
      organization: "Bangladesh Rice Research Institute",
      designation: "Agronomist",
    },
    created_at: new Date(BASE_TIME).toISOString(),
    email_confirmed_at: null,
  },
];

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i) ?? 0;
  }
  return new TextDecoder().decode(bytes);
}

function encodeMockToken(account: MockAccount): string {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = toBase64Url(
    JSON.stringify({
      sub: account.id,
      email: account.email,
      role: account.role,
    } satisfies MockTokenPayload),
  );
  return `${header}.${payload}.mock`;
}

export function decodeMockToken(token: string): MockTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(parts[1])) as Partial<MockTokenPayload>;
    if (
      typeof parsed.sub !== "string" ||
      typeof parsed.email !== "string" ||
      (parsed.role !== "farmer" && parsed.role !== "officer" && parsed.role !== "admin")
    ) {
      return null;
    }
    return { sub: parsed.sub, email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

function toSupabaseUser(account: MockAccount): User {
  const user: User = {
    id: account.id,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: account.user_metadata,
    aud: "authenticated",
    created_at: account.created_at,
    email: account.email,
    role: "authenticated",
    updated_at: account.created_at,
  };
  if (account.email_confirmed_at !== null) {
    user.email_confirmed_at = account.email_confirmed_at;
  }
  return user;
}

function toSupabaseSession(account: MockAccount): Session {
  return {
    access_token: encodeMockToken(account),
    refresh_token: `mock-refresh-${account.id}`,
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: toSupabaseUser(account),
  };
}

function loadAccounts(): MockAccount[] {
  if (typeof window === "undefined") return SEED_ACCOUNTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_USERS_KEY);
    if (!raw) return [...SEED_ACCOUNTS];
    const extra = JSON.parse(raw) as MockAccount[];
    const merged = [...SEED_ACCOUNTS];
    for (const acc of extra) {
      if (!merged.some((item) => item.email.toLowerCase() === acc.email.toLowerCase())) {
        merged.push(acc);
      }
    }
    return merged;
  } catch {
    return [...SEED_ACCOUNTS];
  }
}

function saveCustomAccount(account: MockAccount): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORAGE_USERS_KEY);
    const extra = raw ? (JSON.parse(raw) as MockAccount[]) : [];
    extra.push(account);
    window.localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(extra));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function loadSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function saveSession(session: Session | null): void {
  if (typeof window === "undefined") return;
  try {
    if (session) {
      window.localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(STORAGE_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function createUserRolesQuery(accounts: MockAccount[]) {
  const rows = accounts.map((acc) => ({
    user_id: acc.id,
    role: acc.role,
  }));

  return {
    select: (_columns: string) => {
      const result = Promise.resolve({ data: rows, error: null });
      return Object.assign(result, {
        eq: (column: string, value: string) =>
          Promise.resolve({
            data: column === "user_id" ? rows.filter((row) => row.user_id === value) : rows,
            error: null,
          }),
      });
    },
  };
}

export function createMockSupabaseClient(): SupabaseClient<Database> {
  const listeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();

  const notify = (event: AuthChangeEvent, session: Session | null) => {
    for (const listener of listeners) {
      listener(event, session);
    }
  };

  const client = {
    auth: {
      onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void) {
        listeners.add(callback);
        return {
          data: {
            subscription: {
              id: "mock-subscription",
              callback,
              unsubscribe: () => {
                listeners.delete(callback);
              },
            },
          },
        };
      },
      async getUser() {
        const session = loadSession();
        return { data: { user: session?.user ?? null }, error: null };
      },
      async getSession() {
        return { data: { session: loadSession() }, error: null };
      },
      async signUp(params: {
        email: string;
        password: string;
        options?: { data?: Record<string, unknown> };
      }) {
        const accounts = loadAccounts();
        const normalizedEmail = params.email.trim().toLowerCase();
        if (accounts.some((acc) => acc.email.toLowerCase() === normalizedEmail)) {
          return {
            data: { user: null, session: null },
            error: { message: "User already registered" },
          };
        }
        const meta = params.options?.data ?? {};
        const requestedRole = meta["role"] === "officer" ? "officer" : "farmer";
        const now = new Date().toISOString();
        const account: MockAccount = {
          id:
            typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
              ? crypto.randomUUID()
              : `mock-${Date.now()}`,
          email: normalizedEmail,
          password: params.password,
          role: requestedRole,
          user_metadata: { ...meta, role: requestedRole },
          created_at: now,
          email_confirmed_at: now,
        };
        saveCustomAccount(account);
        const session = toSupabaseSession(account);
        saveSession(session);
        notify("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      async signInWithPassword(params: { email: string; password: string }) {
        const accounts = loadAccounts();
        const normalizedEmail = params.email.trim().toLowerCase();
        const account = accounts.find(
          (acc) => acc.email.toLowerCase() === normalizedEmail && acc.password === params.password,
        );
        if (!account) {
          return {
            data: { user: null, session: null },
            error: { message: "Invalid login credentials" },
          };
        }
        const session = toSupabaseSession(account);
        saveSession(session);
        notify("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      async signOut() {
        saveSession(null);
        notify("SIGNED_OUT", null);
        return { error: null };
      },
    },
    from(table: string) {
      if (table === "user_roles") {
        return createUserRolesQuery(loadAccounts());
      }
      return {
        select: () => Promise.resolve({ data: [], error: null }),
      };
    },
  };

  return client as unknown as SupabaseClient<Database>;
}

export function createMockServerSupabaseClient(roleForClaims: AppRole): SupabaseClient<Database> {
  const client = {
    rpc: async (fn: string, args: { _user_id?: string; _role?: AppRole }) => {
      if (fn === "has_role") {
        return { data: args._role === roleForClaims, error: null };
      }
      return { data: false, error: null };
    },
    from: (table: string) => {
      if (table === "user_roles") {
        return createUserRolesQuery(SEED_ACCOUNTS);
      }
      return {
        select: () => Promise.resolve({ data: [], error: null }),
      };
    },
  };

  return client as unknown as SupabaseClient<Database>;
}

export function createMockSupabaseAdminClient(): SupabaseClient<Database> {
  const client = {
    auth: {
      admin: {
        listUsers: async ({
          page = 1,
          perPage = 1000,
        }: { page?: number; perPage?: number } = {}) => {
          if (page > 1) return { data: { users: [] }, error: null };
          return {
            data: { users: SEED_ACCOUNTS.slice(0, perPage).map(toSupabaseUser) },
            error: null,
          };
        },
      },
    },
  };

  return client as unknown as SupabaseClient<Database>;
}
