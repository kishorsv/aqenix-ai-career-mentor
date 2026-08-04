import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getInterview } from "@/lib/interview.functions";
import { Nav } from "@/components/brand/Nav";

export const Route = createFileRoute("/_authenticated/results/$id")({
  head: () => ({
    meta: [
      { title: "Interview results · AQENIX AI" },
      { name: "description", content: "Scores, strengths, gaps, and a personalized study plan for your mock interview." },
      { property: "og:title", content: "Interview results · AQENIX AI" },
      { property: "og:description", content: "Scores, strengths, gaps, and a personalized study plan for your mock interview." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Results,
});

function ScoreBar({ label, score }: { label: string; score: number | null | undefined }) {
  const v = score == null ? 0 : Number(score);
  const pct = Math.max(0, Math.min(100, (v / 10) * 100));
  return (
    <div>
      <div className="flex justify-between items-baseline mb-2">
        <span className="text-slate-400 text-sm">{label}</span>
        <span className="text-mono font-bold text-white text-lg">{v.toFixed(1)}<span className="text-slate-600 text-xs">/10</span></span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full bg-brand rounded-full transition-all" style={{ width: `${pct}%`, boxShadow: `0 0 12px var(--color-brand)` }} />
      </div>
    </div>
  );
}

function Results() {
  const { id } = Route.useParams();
  const fn = useServerFn(getInterview);
  const { data, isLoading } = useQuery({ queryKey: ["interview", id], queryFn: () => fn({ data: { id } }) });

  if (isLoading || !data?.interview) {
    return <div className="min-h-screen aurora-bg grid place-items-center text-slate-500">Loading…</div>;
  }

  const i: any = data.interview;
  const messages = data.messages;

  return (
    <div className="min-h-screen aurora-bg">
      <Nav authed />
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-mono text-xs uppercase tracking-widest text-brand mb-2">Session Report</div>
            <h1 className="text-4xl font-bold text-white">{i.role_title}</h1>
            <p className="text-slate-400 mt-1">
              {i.type.replace("_", " ")} interview · {new Date(i.created_at).toLocaleDateString()} · {Math.floor(i.duration_seconds / 60)}m {i.duration_seconds % 60}s
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/dashboard" className="rounded-full border border-white/10 px-5 py-2.5 text-sm text-white hover:bg-white/5">← Dashboard</Link>
            <Link to="/interview/new" className="rounded-full bg-brand text-bg-deep px-5 py-2.5 text-sm font-bold hover:opacity-90">Practice again</Link>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-1 rounded-2xl bg-panel border border-white/5 p-8 text-center">
            <div className="text-mono text-xs uppercase tracking-widest text-slate-500 mb-3">Overall score</div>
            <div className="text-7xl font-extrabold text-brand" style={{ textShadow: "0 0 24px color-mix(in oklab, var(--color-brand) 40%, transparent)" }}>
              {i.overall_score != null ? Number(i.overall_score).toFixed(1) : "—"}
            </div>
            <div className="text-slate-500 text-mono text-xs mt-1">out of 10</div>
          </div>

          <div className="lg:col-span-2 rounded-2xl bg-panel border border-white/5 p-8 space-y-5">
            <div className="text-mono text-xs uppercase tracking-widest text-slate-500">Skill breakdown</div>
            <ScoreBar label="Communication" score={i.communication_score} />
            <ScoreBar label="Confidence" score={i.confidence_score} />
            <ScoreBar label="Technical depth" score={i.technical_score} />
            <ScoreBar label="Structure" score={i.structure_score} />
          </div>
        </div>

        {i.summary && (
          <div className="rounded-2xl bg-panel border border-white/5 p-8 mb-8">
            <div className="text-mono text-xs uppercase tracking-widest text-brand mb-3">Summary</div>
            <p className="text-slate-200 leading-relaxed">{i.summary}</p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="rounded-2xl bg-panel border border-white/5 p-8">
            <div className="text-mono text-xs uppercase tracking-widest text-emerald-400 mb-4">✓ Strengths</div>
            <ul className="space-y-3">
              {(i.strengths ?? []).map((s: string, k: number) => (
                <li key={k} className="text-slate-200 text-sm leading-relaxed flex gap-3">
                  <span className="text-emerald-400 mt-1">▸</span>{s}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-panel border border-white/5 p-8">
            <div className="text-mono text-xs uppercase tracking-widest text-amber-400 mb-4">△ Improve</div>
            <ul className="space-y-3">
              {(i.weaknesses ?? []).map((s: string, k: number) => (
                <li key={k} className="text-slate-200 text-sm leading-relaxed flex gap-3">
                  <span className="text-amber-400 mt-1">▸</span>{s}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {Array.isArray(i.recommendations) && i.recommendations.length > 0 && (
          <div className="rounded-2xl bg-panel border border-white/5 p-8 mb-8">
            <div className="text-mono text-xs uppercase tracking-widest text-brand mb-4">Study plan</div>
            <div className="grid md:grid-cols-2 gap-4">
              {i.recommendations.map((r: any, k: number) => (
                <div key={k} className="rounded-xl border border-white/5 bg-white/[0.02] p-5">
                  <div className="text-white font-semibold">{r.topic}</div>
                  <div className="text-slate-400 text-sm mt-1">{r.why}</div>
                  <div className="text-brand text-xs text-mono mt-3">▸ {r.resource}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-panel border border-white/5 p-8">
          <div className="text-mono text-xs uppercase tracking-widest text-slate-500 mb-4">Full transcript</div>
          <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
            {messages.map((m: any) => (
              <div key={m.id}>
                <div className={`text-mono text-[10px] uppercase tracking-widest mb-1 ${m.role === "interviewer" ? "text-brand" : "text-slate-500"}`}>
                  {m.role === "interviewer" ? "AQENIX" : "You"}
                </div>
                <div className="text-slate-200 text-sm leading-relaxed">{m.content}</div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
