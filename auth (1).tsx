import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Logo } from "@/components/brand/Logo";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in · AQENIX AI" },
      { name: "description", content: "Sign in to AQENIX AI to start a voice-first mock interview." },
      { property: "og:title", content: "Sign in · AQENIX AI" },
      { property: "og:description", content: "Sign in to AQENIX AI to start a voice-first mock interview." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) nav({ to: "/dashboard", replace: true });
    });
  }, [nav]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: { full_name: name },
          },
        });
        if (error) throw error;
        toast.success("Account created. You're in.");
        nav({ to: "/dashboard", replace: true });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        nav({ to: "/dashboard", replace: true });
      }
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (res.error) { toast.error(res.error.message ?? "Google sign-in failed"); return; }
    if (res.redirected) return;
    nav({ to: "/dashboard", replace: true });
  }

  return (
    <div className="min-h-screen aurora-bg grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 border-r border-white/5">
        <Logo />
        <div className="animate-fade-up">
          <div className="text-mono text-xs uppercase tracking-widest text-brand mb-4">Enterprise Edition</div>
          <h2 className="text-4xl font-bold text-white leading-tight">
            Sit across from an AI interviewer that adapts to every word.
          </h2>
          <p className="mt-4 text-slate-400 max-w-md">Real voice. Real pressure. Real feedback — before the real interview.</p>
        </div>
        <p className="text-xs text-slate-600 text-mono">© 2026 AQENIX AI</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-fade-up">
          <div className="lg:hidden mb-8"><Logo /></div>
          <h1 className="text-3xl font-bold text-white">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-2 text-slate-400 text-sm">
            {mode === "signin" ? "Sign in to continue your interview prep." : "Start free — no credit card needed."}
          </p>

          <button
            onClick={google}
            className="mt-8 w-full rounded-xl border border-white/10 bg-white/[0.02] py-3 px-4 text-white font-medium hover:bg-white/[0.06] transition flex items-center justify-center gap-3"
          >
            <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 35.5 24 35.5c-6.4 0-11.5-5.1-11.5-11.5S17.6 12.5 24 12.5c2.9 0 5.6 1.1 7.7 2.9l5.7-5.7C33.6 6.4 29 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5 43.5 34.8 43.5 24c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12.5 24 12.5c2.9 0 5.6 1.1 7.7 2.9l5.7-5.7C33.6 6.4 29 4.5 24 4.5 16.3 4.5 9.6 8.9 6.3 14.7z"/><path fill="#4CAF50" d="M24 43.5c5 0 9.5-1.9 12.9-5l-6-4.9c-2 1.4-4.4 2.4-6.9 2.4-5.3 0-9.7-3-11.3-7.4l-6.6 5.1C9.3 39 16 43.5 24 43.5z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6 4.9c-.4.4 6.7-4.9 6.7-14.4 0-1.2-.1-2.3-.4-3.5z"/></svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-mono text-[10px] uppercase tracking-widest text-slate-500">or</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <input
                type="text" required value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Full name" maxLength={100}
                className="w-full rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-brand"
              />
            )}
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@work.com" maxLength={255}
              className="w-full rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-brand"
            />
            <input
              type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Password" minLength={6} maxLength={72}
              className="w-full rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-brand"
            />
            <button
              type="submit" disabled={loading}
              className="w-full rounded-xl bg-brand text-bg-deep font-bold py-3 hover:opacity-90 disabled:opacity-50 transition"
            >
              {loading ? "…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-400 text-center">
            {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="text-brand hover:underline font-medium"
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>

          <p className="mt-8 text-xs text-slate-600 text-center">
            <Link to="/" className="hover:text-slate-400">← Back to home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
