import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { startInterview } from "@/lib/interview.functions";
import { useState } from "react";
import { Nav } from "@/components/brand/Nav";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/interview/new")({
  head: () => ({
    meta: [
      { title: "New interview · AQENIX AI" },
      { name: "description", content: "Configure and start a new AI mock interview." },
      { property: "og:title", content: "New interview · AQENIX AI" },
      { property: "og:description", content: "Configure and start a new AI mock interview." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewInterview,
});

const TYPES = [
  { id: "hr", label: "HR Round", desc: "Motivation, culture fit, communication." },
  { id: "technical", label: "Technical", desc: "Core concepts and problem solving." },
  { id: "behavioral", label: "Behavioral", desc: "STAR-method situational questions." },
  { id: "system_design", label: "System Design", desc: "Scale, tradeoffs, architecture." },
  { id: "coding", label: "Coding (verbal)", desc: "Walk through algorithms out loud." },
  { id: "aptitude", label: "Aptitude", desc: "Logic and quick reasoning." },
] as const;

function NewInterview() {
  const nav = useNavigate();
  const startFn = useServerFn(startInterview);
  const [type, setType] = useState<(typeof TYPES)[number]["id"]>("hr");
  const [role, setRole] = useState("Software Engineer");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);

  async function start() {
    setLoading(true);
    try {
      const res = await startFn({ data: { type, roleTitle: role.trim(), company: company.trim() || undefined } });
      nav({ to: "/interview/$id", params: { id: res.interviewId } });
    } catch (e: any) {
      toast.error(e.message ?? "Failed to start");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen aurora-bg">
      <Nav authed />
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="text-mono text-xs uppercase tracking-widest text-brand mb-3">Configure Session</div>
        <h1 className="text-4xl font-bold text-white">Set the stage.</h1>
        <p className="mt-2 text-slate-400">Pick the format and target role. The AI adapts everything else.</p>

        <div className="mt-10">
          <label className="text-mono text-xs uppercase tracking-widest text-slate-500 mb-3 block">Interview type</label>
          <div className="grid md:grid-cols-3 gap-3">
            {TYPES.map((t) => (
              <button
                key={t.id}
                onClick={() => setType(t.id)}
                className={`text-left p-5 rounded-xl border transition ${
                  type === t.id
                    ? "border-brand bg-brand/5 shadow-[0_0_0_1px_var(--color-brand)]"
                    : "border-white/10 hover:border-white/20 bg-white/[0.02]"
                }`}
              >
                <div className="text-white font-semibold">{t.label}</div>
                <div className="text-xs text-slate-400 mt-1">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-mono text-xs uppercase tracking-widest text-slate-500 mb-2 block">Target role</label>
            <input
              value={role} onChange={(e) => setRole(e.target.value)}
              maxLength={100} placeholder="Senior Frontend Engineer"
              className="w-full rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 text-white focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="text-mono text-xs uppercase tracking-widest text-slate-500 mb-2 block">Company (optional)</label>
            <input
              value={company} onChange={(e) => setCompany(e.target.value)}
              maxLength={100} placeholder="Stripe"
              className="w-full rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 text-white focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-brand/20 bg-brand/5 p-5 text-sm text-slate-300 flex gap-4">
          <span className="text-brand text-mono text-xs">i</span>
          <p>You'll need a microphone. This session uses voice input (browser speech recognition) and voice output. Chrome, Edge, and Safari work best.</p>
        </div>

        <button
          onClick={start} disabled={loading || !role.trim()}
          className="mt-8 rounded-full bg-brand text-bg-deep px-8 py-4 font-bold hover:opacity-90 disabled:opacity-50 transition inline-flex items-center gap-2"
        >
          {loading ? "Preparing…" : "Enter interview room"} →
        </button>
      </main>
    </div>
  );
}
