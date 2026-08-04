import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listInterviews } from "@/lib/interview.functions";
import { getProgress } from "@/lib/progress.functions";
import { Nav } from "@/components/brand/Nav";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Career hub · AQENIX AI" },
      { name: "description", content: "Your XP, level, streak, interview scores, and next practice session." },
      { property: "og:title", content: "Career hub · AQENIX AI" },
      { property: "og:description", content: "Your XP, level, streak, interview scores, and next practice session." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const TYPE_LABELS: Record<string, string> = {
  hr: "HR", technical: "Technical", behavioral: "Behavioral",
  system_design: "System Design", coding: "Coding", aptitude: "Aptitude",
};

function Dashboard() {
  const fetchFn = useServerFn(listInterviews);
  const progressFn = useServerFn(getProgress);
  const { data: interviews = [], isLoading } = useQuery({
    queryKey: ["interviews"],
    queryFn: () => fetchFn(),
  });
  const { data: progress } = useQuery({ queryKey: ["progress"], queryFn: () => progressFn() });

  const completed = interviews.filter((i: any) => i.status === "completed");
  const avg = completed.length
    ? (completed.reduce((s: number, i: any) => s + Number(i.overall_score ?? 0), 0) / completed.length).toFixed(1)
    : "—";
  const best = completed.length
    ? Math.max(...completed.map((i: any) => Number(i.overall_score ?? 0))).toFixed(1)
    : "—";

  const levelPct = progress ? (progress.intoLevel / progress.levelSpan) * 100 : 0;

  return (
    <div className="min-h-screen aurora-bg">
      <Nav authed />
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10 animate-fade-up">
          <div>
            <div className="text-mono text-xs uppercase tracking-widest text-brand mb-2">Career Hub</div>
            <h1 className="text-4xl font-bold text-white">Ready when you are.</h1>
            <p className="mt-2 text-slate-400">Track your progress, practice, and ask your mentor anything.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/mentor" className="rounded-full border border-brand/30 bg-brand/10 text-brand px-6 py-3 font-semibold hover:bg-brand/20 transition">
              Ask AI Mentor
            </Link>
            <Link to="/interview/new" className="rounded-full bg-brand text-bg-deep px-6 py-3 font-bold hover:opacity-90 transition inline-flex items-center gap-2">
              <span className="size-2 bg-bg-deep rounded-full animate-pulse" />
              Start new session
            </Link>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 rounded-2xl bg-panel border border-white/5 p-8 animate-fade-up">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-mono text-[10px] uppercase tracking-widest text-slate-500">Career level</div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl font-extrabold text-brand" style={{ textShadow: "0 0 20px color-mix(in oklab, var(--color-brand) 40%, transparent)" }}>
                    {progress?.level ?? 1}
                  </span>
                  <span className="text-white font-semibold">{progress?.levelTitle ?? "Explorer"}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-mono text-[10px] uppercase tracking-widest text-slate-500">Total XP</div>
                <div className="text-2xl font-bold text-white text-mono">{progress?.xp ?? 0}</div>
              </div>
            </div>
            <div className="mt-5 h-2.5 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand rounded-full transition-all duration-700"
                style={{ width: `${levelPct}%`, boxShadow: "0 0 12px var(--color-brand)" }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs text-slate-500 text-mono">
              <span>{progress?.intoLevel ?? 0} XP into level</span>
              <span>{(progress?.levelSpan ?? 250) - (progress?.intoLevel ?? 0)} XP to level {(progress?.level ?? 1) + 1}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-panel border border-white/5 p-8 flex flex-col justify-center items-center text-center animate-fade-up">
            <div className="text-mono text-[10px] uppercase tracking-widest text-slate-500">Activity streak</div>
            <div className="text-5xl font-extrabold text-white mt-2">{progress?.streak ?? 0}</div>
            <div className="text-slate-500 text-sm mt-1">day{(progress?.streak ?? 0) === 1 ? "" : "s"} in a row</div>
            <div className="text-xs text-slate-600 text-mono mt-3">{progress?.activeDays ?? 0} active days total</div>
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          {[
            ["Sessions", interviews.length],
            ["Completed", completed.length],
            ["Avg. score", avg],
            ["Best score", best],
          ].map(([l, v]) => (
            <div key={l as string} className="rounded-2xl bg-panel border border-white/5 p-6 animate-fade-up">
              <div className="text-mono text-[10px] uppercase tracking-widest text-slate-500">{l}</div>
              <div className="text-3xl font-bold text-white mt-2">{v}</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 rounded-2xl bg-panel border border-white/5 p-6">
            <div className="text-mono text-[10px] uppercase tracking-widest text-slate-500 mb-4">Score trend</div>
            {progress && progress.trend.length > 1 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progress.trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 10]} tick={{ fill: "#64748b", fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, color: "#fff" }} />
                    <Line type="monotone" dataKey="score" stroke="var(--color-brand)" strokeWidth={2.5} dot={{ r: 3, fill: "var(--color-brand)" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 grid place-items-center text-slate-500 text-sm">
                Complete two interviews to see your trend.
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-panel border border-white/5 p-6">
            <div className="text-mono text-[10px] uppercase tracking-widest text-slate-500 mb-4">Badges</div>
            <div className="space-y-3">
              {(progress?.badges ?? []).map((b) => (
                <div key={b.id} className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                  b.earned ? "border-brand/25 bg-brand/5" : "border-white/5 bg-white/[0.01] opacity-50"
                }`}>
                  <span className={`text-lg ${b.earned ? "text-brand" : "text-slate-600"}`}>{b.earned ? "★" : "☆"}</span>
                  <div>
                    <div className="text-sm font-semibold text-white">{b.label}</div>
                    <div className="text-xs text-slate-400">{b.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-panel border border-white/5 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-white font-semibold">Recent sessions</h2>
            <span className="text-mono text-[10px] uppercase tracking-widest text-slate-500">{interviews.length} total</span>
          </div>
          {isLoading ? (
            <div className="p-10 text-center text-slate-500">Loading…</div>
          ) : interviews.length === 0 ? (
            <div className="p-16 text-center">
              <p className="text-slate-400">No sessions yet.</p>
              <Link to="/interview/new" className="mt-4 inline-block text-brand hover:underline">Start your first interview →</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-mono text-[10px] uppercase tracking-widest text-slate-500 bg-white/[0.02]">
                  <tr>
                    <th className="text-left px-6 py-3">Type</th>
                    <th className="text-left px-6 py-3">Role</th>
                    <th className="text-left px-6 py-3">Date</th>
                    <th className="text-left px-6 py-3">Score</th>
                    <th className="text-left px-6 py-3">Status</th>
                    <th className="px-6 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {interviews.map((i: any) => (
                    <tr key={i.id} className="border-t border-white/5 hover:bg-white/[0.02] transition">
                      <td className="px-6 py-4 text-white font-medium">{TYPE_LABELS[i.type] ?? i.type}</td>
                      <td className="px-6 py-4 text-slate-300">{i.role_title}</td>
                      <td className="px-6 py-4 text-slate-500 text-mono text-xs">
                        {new Date(i.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="px-6 py-4">
                        {i.overall_score != null ? (
                          <span className="text-brand font-bold text-mono">{Number(i.overall_score).toFixed(1)}</span>
                        ) : <span className="text-slate-600">—</span>}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-mono text-[10px] uppercase tracking-widest px-2 py-1 rounded-full border ${
                          i.status === "completed"
                            ? "border-brand/30 bg-brand/10 text-brand"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-400"
                        }`}>{i.status.replace("_", " ")}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {i.status === "completed" ? (
                          <Link to="/results/$id" params={{ id: i.id }} className="text-brand hover:underline text-xs font-medium">View →</Link>
                        ) : (
                          <Link to="/interview/$id" params={{ id: i.id }} className="text-brand hover:underline text-xs font-medium">Resume →</Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
