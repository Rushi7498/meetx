"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AuthFormProps = { mode: "login" | "signup" };

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();

      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: new URL("/auth/callback", window.location.origin).toString(),
          },
        });

        if (authError) throw authError;
        if (data.session) {
          router.push("/account");
          router.refresh();
        } else {
          setMessage("Registration received. Please open the confirmation link sent to your email, then sign in.");
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        const requestedNext = new URLSearchParams(window.location.search).get("next");
        const next = requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/account";
        router.push(next);
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const isSignup = mode === "signup";

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-brand"><Link className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></Link></div>
        <h1>{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-intro">{isSignup ? "Sign up to create and join MeetX rooms." : "Log in to continue to your MeetX workspace."}</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && <div className="auth-field"><label htmlFor="fullName">Full name</label><input id="fullName" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={80} placeholder="Your name" /></div>}
          <div className="auth-field"><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" /></div>
          <div className="auth-field"><label htmlFor="password">Password</label><input id="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} placeholder="At least 8 characters" /></div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-message" role="status">{message}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait..." : isSignup ? "Create account" : "Log in"}</button>
        </form>
        <p className="auth-switch">{isSignup ? "Already have an account?" : "New to MeetX?"} <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create account"}</Link></p>
        <Link className="auth-back" href="/">← Back to MeetX home</Link>
      </section>
    </main>
  );
}
