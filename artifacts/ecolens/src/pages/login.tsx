import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { Loader2, Mail } from "lucide-react";

export default function Login() {
  const { signIn, signUp } = useAuth();
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsConfirmation(false);
    setLoading(true);

    if (mode === "login") {
      const { error } = await signIn(email, password);
      if (error) {
        setError(error);
      } else {
        setLocation("/");
      }
    } else {
      const { error, needsConfirmation: confirm } = await signUp(email, password);
      if (error) {
        setError(error);
      } else if (confirm) {
        setNeedsConfirmation(true);
      } else {
        // Auto-signed in (email confirmation disabled) — redirect directly
        setLocation("/");
      }
    }
    setLoading(false);
  };

  if (needsConfirmation) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm text-center"
        >
          <div className="text-5xl mb-4">📬</div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Check your inbox</h2>
          <p className="text-muted-foreground text-sm mb-6">
            We sent a confirmation link to <span className="text-primary font-medium">{email}</span>.
            Click it to activate your account, then come back to sign in.
          </p>
          <Card className="bg-card border-card-border p-4 mb-4 text-left text-sm text-muted-foreground">
            <div className="flex gap-2 items-start">
              <Mail className="w-4 h-4 mt-0.5 text-primary shrink-0" />
              <span>
                Don't see it? Check your spam folder. If you still can't sign up,
                ask the app admin to disable <strong className="text-foreground">email confirmation</strong> in
                the Supabase Auth settings.
              </span>
            </div>
          </Card>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => { setNeedsConfirmation(false); setMode("login"); }}
          >
            Back to Sign In
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-8">
          <span className="text-5xl">🌿</span>
          <h1 className="text-3xl font-bold text-primary mt-3">EcoLens</h1>
          <p className="text-muted-foreground mt-1 text-sm">Track your carbon footprint, the Indian way.</p>
        </div>

        <Card className="bg-card border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">
              {mode === "login" ? "Welcome back" : "Create account"}
            </CardTitle>
            <CardDescription>
              {mode === "login" ? "Sign in to your EcoLens account" : "Start your carbon-tracking journey"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-input border-border h-11"
                  autoComplete="email"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Password</label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="bg-input border-border h-11"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
                {mode === "signup" && (
                  <p className="text-xs text-muted-foreground">At least 6 characters</p>
                )}
              </div>

              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-md">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-11 font-medium"
                disabled={loading}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                {mode === "login" ? "Sign In" : "Create Account"}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm text-muted-foreground">
              {mode === "login" ? (
                <>
                  No account?{" "}
                  <button
                    onClick={() => { setMode("signup"); setError(null); }}
                    className="text-primary font-medium hover:underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    onClick={() => { setMode("login"); setError(null); }}
                    className="text-primary font-medium hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
