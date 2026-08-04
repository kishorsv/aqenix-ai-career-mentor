import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getInterview, nextTurn, finishInterview } from "@/lib/interview.functions";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";

export const Route = createFileRoute("/_authenticated/interview/$id")({
  head: () => ({
    meta: [
      { title: "Interview in progress · AQENIX AI" },
      { name: "description", content: "Live AI mock interview session." },
      { property: "og:title", content: "Interview in progress · AQENIX AI" },
      { property: "og:description", content: "Live AI mock interview session." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InterviewRoom,
});

type Msg = { role: "interviewer" | "candidate"; content: string; id?: string };

function InterviewRoom() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const getFn = useServerFn(getInterview);
  const nextFn = useServerFn(nextTurn);
  const finishFn = useServerFn(finishInterview);

  const [messages, setMessages] = useState<Msg[]>([]);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [thinking, setThinking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedRef = useRef(Date.now());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recogRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // load history
  useEffect(() => {
    (async () => {
      const { messages: m, interview } = await getFn({ data: { id } });
      if (interview?.status === "completed") { nav({ to: "/results/$id", params: { id } }); return; }
      setMessages(m as Msg[]);
      const last = m[m.length - 1];
      if (last?.role === "interviewer") await speak(last.content);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // timer
  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, transcript]);

  const speak = useCallback(async (text: string) => {
    if (muted) return;
    try {
      setAiSpeaking(true);
      const r = await fetch("/api/tts", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!r.ok) throw new Error("tts failed");
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      if (audioRef.current) { audioRef.current.pause(); }
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => { setAiSpeaking(false); URL.revokeObjectURL(url); };
      audio.onerror = () => { setAiSpeaking(false); URL.revokeObjectURL(url); };
      await audio.play().catch(() => setAiSpeaking(false));
    } catch {
      setAiSpeaking(false);
    }
  }, [muted]);

  const startListening = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error("Voice input not supported. Use Chrome/Edge/Safari."); return; }
    if (recogRef.current) recogRef.current.stop();
    const r = new SR();
    r.continuous = true;
    r.interimResults = true;
    r.lang = "en-US";
    let finalText = "";
    r.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t + " ";
        else interim += t;
      }
      setTranscript(finalText + interim);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    r.start();
    recogRef.current = r;
    setListening(true);
    setTranscript("");
  }, []);

  const stopAndSend = useCallback(async () => {
    if (recogRef.current) recogRef.current.stop();
    setListening(false);
    const answer = transcript.trim();
    if (!answer) { toast.error("Didn't catch that — try again."); return; }
    setMessages((m) => [...m, { role: "candidate", content: answer }]);
    setTranscript("");
    setThinking(true);
    try {
      const { reply } = await nextFn({ data: { interviewId: id, userReply: answer } });
      setMessages((m) => [...m, { role: "interviewer", content: reply }]);
      setThinking(false);
      await speak(reply);
    } catch (e: any) {
      setThinking(false);
      toast.error(e.message ?? "AI error");
    }
  }, [transcript, id, nextFn, speak]);

  async function finish() {
    if (audioRef.current) audioRef.current.pause();
    if (recogRef.current) recogRef.current.stop();
    setThinking(true);
    try {
      await finishFn({ data: { interviewId: id, durationSeconds: elapsed } });
      nav({ to: "/results/$id", params: { id } });
    } catch (e: any) {
      toast.error(e.message ?? "Failed to finish");
      setThinking(false);
    }
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="min-h-screen aurora-bg flex flex-col">
      <header className="border-b border-white/5 bg-panel/60 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Logo to="/dashboard" />
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-mono text-xs px-3 py-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400">
              <span className="size-1.5 rounded-full bg-red-500 animate-pulse" /> LIVE · {mm}:{ss}
            </div>
            <button onClick={() => setMuted((m) => !m)} className="text-xs text-slate-400 hover:text-white transition">
              {muted ? "🔇 Muted" : "🔊 Voice on"}
            </button>
            <button onClick={finish} disabled={thinking} className="rounded-full bg-white/5 border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/10 transition">
              End & get feedback
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 grid lg:grid-cols-5 gap-8">
        {/* Orb column */}
        <div className="lg:col-span-2 flex flex-col items-center justify-center">
          <div className="relative">
            <div className={`absolute inset-0 bg-brand blur-[80px] transition-opacity ${aiSpeaking ? "opacity-70" : "opacity-20"}`} />
            <div className={`relative size-64 rounded-full border border-white/10 bg-panel grid place-items-center ${aiSpeaking ? "animate-orb" : ""}`}>
              <div className="flex items-end gap-1.5 h-16">
                {[10, 16, 8, 14, 6, 12, 9].map((h, i) => (
                  <div
                    key={i}
                    className={`w-1.5 bg-brand rounded-full ${aiSpeaking || listening ? "animate-bar" : ""}`}
                    style={{ height: `${h * 4}px`, animationDelay: `${i * 0.1}s`, opacity: aiSpeaking || listening ? 1 : 0.3 }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="mt-8 text-center">
            <div className="text-mono text-xs uppercase tracking-widest text-slate-500">Status</div>
            <div className="text-xl font-semibold text-white mt-1">
              {thinking ? "Thinking…" : aiSpeaking ? "AI speaking" : listening ? "Listening…" : "Your turn"}
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 w-full max-w-xs">
            {!listening ? (
              <button
                onClick={startListening}
                disabled={aiSpeaking || thinking}
                className="rounded-full bg-brand text-bg-deep font-bold py-4 hover:opacity-90 disabled:opacity-40 transition"
              >
                🎙 Speak your answer
              </button>
            ) : (
              <button
                onClick={stopAndSend}
                className="rounded-full bg-red-500 text-white font-bold py-4 hover:opacity-90 transition"
              >
                ⏹ Stop & send
              </button>
            )}
          </div>
        </div>

        {/* Transcript column */}
        <div className="lg:col-span-3 rounded-2xl bg-panel border border-white/5 flex flex-col overflow-hidden min-h-[500px]">
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <span className="text-mono text-xs uppercase tracking-widest text-slate-500">Live transcript</span>
            <span className="text-mono text-xs text-slate-500">{messages.length} turns</span>
          </div>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={`animate-fade-up ${m.role === "candidate" ? "text-right" : ""}`}>
                <div className={`text-mono text-[10px] uppercase tracking-widest mb-1 ${m.role === "interviewer" ? "text-brand" : "text-slate-500"}`}>
                  {m.role === "interviewer" ? "AQENIX" : "You"}
                </div>
                <div className={`inline-block max-w-[85%] px-4 py-3 rounded-2xl ${
                  m.role === "interviewer"
                    ? "bg-white/[0.04] text-white"
                    : "bg-brand/15 text-white border border-brand/20"
                }`}>{m.content}</div>
              </div>
            ))}
            {listening && transcript && (
              <div className="text-right animate-fade-up">
                <div className="text-mono text-[10px] uppercase tracking-widest mb-1 text-slate-500">You (live)</div>
                <div className="inline-block max-w-[85%] px-4 py-3 rounded-2xl bg-white/[0.02] text-slate-400 italic border border-dashed border-white/10">
                  {transcript}
                </div>
              </div>
            )}
            {thinking && (
              <div className="text-brand text-sm text-mono">AQENIX is thinking…</div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
