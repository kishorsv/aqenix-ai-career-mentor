import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/brand/Logo";
import { Nav } from "@/components/brand/Nav";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AQENIX AI — Voice-first Mock Interviews" },
      { name: "description", content: "Practice real interviews with an AI voice interviewer. Get scores, feedback, and a personalized roadmap in minutes." },
      { property: "og:title", content: "AQENIX AI — Voice-first Mock Interviews" },
      { property: "og:description", content: "Practice real interviews with an AI voice interviewer. Get scores, feedback, and a personalized roadmap in minutes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen aurora-bg text-slate-200">
      <Nav />
      <main className="max-w-7xl mx-auto px-6 pt-24 pb-32">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/10 px-3 py-1 text-xs text-brand text-mono uppercase tracking-widest mb-8">
              <span className="size-1.5 rounded-full bg-brand animate-pulse" />
              Enterprise Edition · v1.0
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.05]">
              The AI interviewer<br />
              that actually <span className="text-brand">listens</span>.
            </h1>
            <p className="mt-6 text-lg text-slate-400 max-w-xl leading-relaxed">
              Practice HR, technical, behavioral, and system-design interviews with a real-time voice AI. Get scores on communication, confidence, and technical depth — with a personalized study plan.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/auth" className="rounded-full bg-brand px-8 py-4 text-bg-deep font-bold hover:scale-[1.02] transition-transform inline-flex items-center gap-2">
                Start free session
                <span aria-hidden>→</span>
              </Link>
              <a href="#features" className="rounded-full border border-white/10 px-8 py-4 font-medium text-slate-300 hover:bg-white/5 transition">
                How it works
              </a>
            </div>

            <div className="mt-16 grid grid-cols-3 gap-6 max-w-lg">
              {[
                ["8+", "Interview types"],
                ["30+", "Tech stacks"],
                ["<2s", "AI response"],
              ].map(([n, l]) => (
                <div key={l}>
                  <div className="text-3xl font-bold text-white">{n}</div>
                  <div className="text-xs text-mono uppercase tracking-widest text-slate-500 mt-1">{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 animate-fade-up" style={{ animationDelay: "150ms" }}>
            <div className="relative">
              <div className="absolute inset-0 bg-brand blur-[80px] opacity-15" />
              <div className="relative rounded-3xl bg-panel border border-white/5 p-8">
                <div className="flex items-center justify-between mb-6">
                  <span className="text-mono text-[10px] uppercase tracking-widest text-slate-500">Session Live · 04:22</span>
                  <span className="flex items-center gap-2 text-mono text-[10px] text-red-400">
                    <span className="size-1.5 rounded-full bg-red-500 animate-pulse" /> REC
                  </span>
                </div>
                <div className="grid place-items-center py-8">
                  <div className="relative">
                    <div className="absolute inset-0 bg-brand blur-[40px] opacity-40 animate-orb" />
                    <div className="relative size-40 rounded-full border border-white/20 bg-panel grid place-items-center">
                      <div className="flex items-end gap-1 h-10">
                        {[8, 12, 5, 10, 6, 9, 4].map((h, i) => (
                          <div key={i} className="w-1 bg-brand rounded-full animate-bar" style={{ height: `${h * 4}px`, animationDelay: `${i * 0.12}s` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-center text-white italic text-lg leading-relaxed">
                  "Walk me through how you'd design a rate limiter for a global API…"
                </p>
              </div>
            </div>
          </div>
        </div>

        <section id="features" className="mt-32">
          <div className="text-mono text-xs uppercase tracking-widest text-brand mb-4">The Platform</div>
          <h2 className="text-4xl font-bold text-white max-w-2xl">Everything you need to interview like the top 1%.</h2>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {[
              { t: "Voice-first sessions", d: "Speak your answers. The AI adapts questions in real time based on how you respond." },
              { t: "8 interview modes", d: "HR, Technical, Behavioral, Coding, System Design, Aptitude — mapped to real hiring loops." },
              { t: "Deep AI feedback", d: "Scores for communication, confidence, structure, and technical depth. Plus a study plan." },
            ].map((f) => (
              <div key={f.t} className="rounded-2xl bg-panel border border-white/5 p-8 hover:border-brand/30 transition">
                <div className="size-10 rounded-lg bg-brand/10 border border-brand/20 grid place-items-center mb-6">
                  <div className="size-4 rounded-full border-2 border-brand" />
                </div>
                <h3 className="text-white font-semibold text-lg">{f.t}</h3>
                <p className="text-slate-400 text-sm mt-2 leading-relaxed">{f.d}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-10 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-sm text-slate-500">
          <Logo />
          <span className="text-mono text-xs">© 2026 AQENIX AI</span>
        </div>
      </footer>
    </div>
  );
}
