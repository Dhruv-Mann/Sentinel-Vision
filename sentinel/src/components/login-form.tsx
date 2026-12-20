"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Mode = "signin" | "signup" | "verify" | "forgot" | "reset";

const PASSWORD_HINT = "At least 8 characters, with upper and lower case, a number and a symbol.";

// Supabase enforces the real password policy. This only gives faster feedback.
function isPasswordValid(pw: string): boolean {
  return pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw);
}

interface LoginFormProps {
  /** Where to go afterwards. Already checked by safeNextPath on the server. */
  next: string;
  initialMode: "signin" | "signup";
  linkFailed: boolean;
}

export default function LoginForm({ next, initialMode, linkFailed }: LoginFormProps) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [codeAccepted, setCodeAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    linkFailed ? "That link has expired or was already used. Sign in, or ask for a new code." : null,
  );

  function goTo(target: Mode, note: string | null = null) {
    setMode(target);
    setMessage(note);
    setError(null);
    setPassword("");
    setCode("");
    setShowPassword(false);
    setCodeAccepted(false);
  }

  /** Full page load, so nothing cached for another session is reused. */
  function finish() {
    window.location.assign(next);
  }

  /** Runs a form step. A returned string is shown as the error. */
  async function run(step: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      setError(await step());
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  async function signIn(): Promise<string | null> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error?.code === "email_not_confirmed") {
      await supabase.auth.resend({ type: "signup", email });
      goTo("verify", "Your email isn't confirmed yet, so we sent you a new code.");
      return null;
    }
    if (error) return error.message;
    finish();
    return null;
  }

  async function signUp(): Promise<string | null> {
    if (!isPasswordValid(password)) return PASSWORD_HINT;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) return error.message;
    if (data.session) finish(); // email confirmation is switched off in Supabase
    else goTo("verify");
    return null;
  }

  async function verify(): Promise<string | null> {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) return error.message;
    finish();
    return null;
  }

  async function sendRecoveryCode(): Promise<string | null> {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) return error.message;
    goTo("reset");
    return null;
  }

  async function resetPassword(): Promise<string | null> {
    if (!isPasswordValid(password)) return PASSWORD_HINT;
    // The code works once. If saving the password then fails, don't send it again.
    if (!codeAccepted) {
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });
      if (error) return error.message;
      setCodeAccepted(true);
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return error.message;
    // Whoever knew the old password should not stay signed in elsewhere.
    await supabase.auth.signOut({ scope: "others" });
    finish();
    return null;
  }

  async function resendCode(): Promise<string | null> {
    const { error } =
      mode === "verify"
        ? await supabase.auth.resend({ type: "signup", email })
        : await supabase.auth.resetPasswordForEmail(email);
    if (error) return error.message;
    setMessage("New code sent.");
    return null;
  }

  const screens: Record<Mode, { title: string; intro: string; submit: string; action: () => Promise<string | null> }> = {
    signin: { title: "Sign in", intro: "See when your resume was opened.", submit: "Sign in", action: signIn },
    signup: { title: "Create an account", intro: "It's free. All you need is an email address.", submit: "Create account", action: signUp },
    verify: {
      title: "Check your email",
      intro: `If ${email} is new here, we sent it a code. If you already have an account, sign in instead.`,
      submit: "Confirm email",
      action: verify,
    },
    forgot: { title: "Reset your password", intro: "We'll email you a code to set a new one.", submit: "Send code", action: sendRecoveryCode },
    reset: {
      title: "Set a new password",
      intro: `If ${email} has an account, we sent it a code.`,
      submit: "Save new password",
      action: resetPassword,
    },
  };
  const screen = screens[mode];

  const asksEmail = mode === "signin" || mode === "signup" || mode === "forgot";
  const asksCode = mode === "verify" || mode === "reset";
  const asksPassword = mode === "signin" || mode === "signup" || mode === "reset";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(screen.action);
  }

  return (
    <>
      <h1 className="text-3xl">{screen.title}</h1>
      <p className="mt-2 leading-relaxed text-muted">{screen.intro}</p>

      <div aria-live="polite">
        {message && <p className="mt-5 rounded-md bg-hover px-3 py-2.5 text-sm font-medium">{message}</p>}
        {error && (
          <p className="mt-5 rounded-md border border-stamp px-3 py-2.5 text-sm font-medium text-stamp">{error}</p>
        )}
      </div>

      {/* Keyed by mode so the browser treats each step as a new form. */}
      <form key={mode} onSubmit={handleSubmit} className="mt-6 space-y-5">
        {asksEmail && (
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value.trim())}
              className="field"
            />
          </div>
        )}

        {asksCode && (
          <div>
            <label htmlFor="code" className="mb-1.5 block text-sm font-semibold">Code from the email</label>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              autoFocus
              minLength={6}
              maxLength={10}
              disabled={codeAccepted}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="field tracking-[0.2em]"
            />
          </div>
        )}

        {asksPassword && (
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor="password" className="text-sm font-semibold">
                {mode === "reset" ? "New password" : "Password"}
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                className="text-link text-sm text-muted"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby={mode === "signin" ? undefined : "password-hint"}
              className="field"
            />
            {mode !== "signin" && (
              <p id="password-hint" className="mt-2 text-sm leading-snug text-muted">{PASSWORD_HINT}</p>
            )}
          </div>
        )}

        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? "One moment…" : screen.submit}
        </button>
      </form>

      {mode === "signup" && (
        <p className="mt-4 text-sm leading-relaxed text-muted">
          By creating an account you agree to the <Link href="/terms" className="text-link">terms</Link> and
          have read the <Link href="/privacy" className="text-link">privacy policy</Link>.
        </p>
      )}

      <div className="mt-6 flex flex-wrap justify-between gap-x-5 gap-y-2 border-t border-rule pt-5 text-sm font-semibold">
        {mode === "signin" ? (
          <>
            <button type="button" onClick={() => goTo("signup")} className="text-link">Create an account</button>
            <button type="button" onClick={() => goTo("forgot")} className="text-link">Forgot your password?</button>
          </>
        ) : (
          <button type="button" onClick={() => goTo("signin")} className="text-link">Sign in instead</button>
        )}
        {asksCode && !codeAccepted && (
          <button type="button" disabled={busy} onClick={() => void run(resendCode)} className="text-link">
            Send a new code
          </button>
        )}
      </div>
    </>
  );
}
