import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { users, type Role, type User } from "../data/mockData";

const LOCAL_SESSION_KEY = "resq-auth-persistent-v1";
const TAB_SESSION_KEY = "resq-auth-session-v1";

export type LoginInterface = "web" | "mobile";
export type LoginResult =
  | { ok: true; user: User }
  | { ok: false; reason: "invalid" | "wrong-interface"; userRole?: Role };

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  login: (
    email: string,
    password: string,
    remember: boolean,
    loginInterface: LoginInterface,
  ) => Promise<LoginResult>;
  demoLogin: (
    userId: string,
    loginInterface: LoginInterface,
  ) => Promise<LoginResult>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): User | null {
  const userId =
    localStorage.getItem(LOCAL_SESSION_KEY) ??
    sessionStorage.getItem(TAB_SESSION_KEY);
  return users.find((item) => item.id === userId && item.accountStatus === "Active") ?? null;
}

function interfacePermits(role: Role, loginInterface: LoginInterface) {
  return loginInterface === "mobile"
    ? role === "responder"
    : role === "helpline" || role === "coordinator";
}

export function dashboardPath(role: Role) {
  if (role === "helpline") return "/app/helpline";
  if (role === "coordinator") return "/app/coordinator";
  if (role === "responder") return "/responder/dashboard";
  return "/access-denied";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readSession);

  const authenticate = async (
    account: User | undefined,
    remember: boolean,
    loginInterface: LoginInterface,
  ): Promise<LoginResult> => {
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    if (!account || account.accountStatus !== "Active") {
      return { ok: false, reason: "invalid" };
    }
    if (!interfacePermits(account.role, loginInterface)) {
      return { ok: false, reason: "wrong-interface", userRole: account.role };
    }

    localStorage.removeItem(LOCAL_SESSION_KEY);
    sessionStorage.removeItem(TAB_SESSION_KEY);
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(remember ? LOCAL_SESSION_KEY : TAB_SESSION_KEY, account.id);
    setUser(account);
    return { ok: true, user: account };
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login: (email, password, remember, loginInterface) => {
        const normalizedEmail = email.trim().toLowerCase();
        const account = users.find(
          (item) =>
            item.email.toLowerCase() === normalizedEmail &&
            item.password === password,
        );
        return authenticate(account, remember, loginInterface);
      },
      demoLogin: (userId, loginInterface) =>
        authenticate(
          users.find((item) => item.id === userId),
          false,
          loginInterface,
        ),
      logout: () => {
        localStorage.removeItem(LOCAL_SESSION_KEY);
        sessionStorage.removeItem(TAB_SESSION_KEY);
        setUser(null);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
