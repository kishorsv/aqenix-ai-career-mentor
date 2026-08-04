import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "./Logo";
import { useEffect, useState } from "react";

export function Nav({ authed = false }: { authed?: boolean }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!authed) return;
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, [authed]);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <nav className="border-b border-white/5 bg-panel/60 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Logo to={authed ? "/dashboard" : "/"} />
        {authed ? (
          <div className="flex items-center gap-5 text-sm font-medium text-slate-400">
            <Link to="/dashboard" className="hover:text-brand transition-colors" activeProps={{ className: "text-brand" }}>Dashboard</Link>
            <Link to="/mentor" className="hover:text-brand transition-colors" activeProps={{ className: "text-brand" }}>AI Mentor</Link>
            <div className="h-4 w-px bg-white/10" />
            <div className="flex items-center gap-2 bg-brand/10 text-brand px-3 py-1 rounded-full border border-brand/20">
              <span className="size-1.5 bg-brand rounded-full animate-pulse" />
              Ready
            </div>
            {email && <span className="text-slate-500 text-xs text-mono hidden md:inline">{email}</span>}
            <button onClick={signOut} className="text-slate-400 hover:text-white transition-colors">Sign out</button>
          </div>
        ) : (
          <div className="flex items-center gap-5 text-sm font-medium text-slate-400">
            <Link to="/auth" className="hover:text-brand transition-colors">Sign in</Link>
            <Link to="/auth" className="rounded-full bg-brand px-4 py-2 text-bg-deep font-semibold hover:opacity-90 transition">Get started</Link>
          </div>
        )}
      </div>
    </nav>
  );
}
