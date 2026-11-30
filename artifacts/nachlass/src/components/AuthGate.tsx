import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";

interface AuthUser {
  id: number;
  username: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthGate");
  }
  return ctx;
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"checking" | "authenticated" | "locked">("checking");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [registrationCode, setRegistrationCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/auth/status")
      .then((res) => res.json())
      .then((data) => {
        setUser(data.user ?? null);
        setStatus(data.authenticated ? "authenticated" : "locked");
      })
      .catch(() => setStatus("locked"));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body: Record<string, string> = { username, password };
      if (mode === "register" && registrationCode) {
        body.registrationCode = registrationCode;
      }
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setUser({ id: data.id, username: data.username });
        setStatus("authenticated");
      } else {
        setError(data.error || "Etwas ist schiefgelaufen");
      }
    } catch {
      setError("Verbindungsfehler, bitte erneut versuchen");
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local state regardless of network failure.
    }
    setUser(null);
    setUsername("");
    setPassword("");
    setRegistrationCode("");
    setStatus("locked");
  }

  if (status === "checking") {
    return null;
  }

  if (status === "authenticated") {
    return <AuthContext.Provider value={{ user, logout }}>{children}</AuthContext.Provider>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <Lock className="h-5 w-5" />
          </div>
          <CardTitle>{mode === "login" ? "Anmelden" : "Konto erstellen"}</CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Bitte melde dich an, um fortzufahren"
              : "Erstelle ein Konto, um LifeHub zu nutzen"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Benutzername</Label>
              <Input
                id="username"
                autoFocus
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Passwort</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {mode === "register" && (
              <div className="space-y-2">
                <Label htmlFor="registrationCode">Einladungscode (falls erforderlich)</Label>
                <Input
                  id="registrationCode"
                  value={registrationCode}
                  onChange={(e) => setRegistrationCode(e.target.value)}
                />
              </div>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={submitting || !username || !password}>
              {submitting ? "Bitte warten..." : mode === "login" ? "Anmelden" : "Konto erstellen"}
            </Button>
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {mode === "login"
                ? "Noch kein Konto? Jetzt registrieren"
                : "Bereits ein Konto? Jetzt anmelden"}
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
