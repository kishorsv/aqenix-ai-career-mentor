import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type ChatMessage = { id: string; role: string; content: string };

const SUGGESTIONS = [
  "Review my career plan for the next 12 months",
  "How do I answer 'tell me about yourself'?",
  "I have a competing offer — how do I negotiate?",
  "What skills am I missing for a senior role?",
];

export function MentorChat({
  threadId,
  initialMessages,
  onExchangeComplete,
}: {
  threadId: string;
  initialMessages: ChatMessage[];
  onExchangeComplete?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
    setDraft("");
    setInput("");
    inputRef.current?.focus();
  }, [threadId, initialMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, draft, pending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || streaming) return;

    setInput("");
    setMessages((m) => [...m, { id: `local-${Date.now()}`, role: "user", content }]);
    setPending(true);
    setStreaming(true);
    setDraft("");

    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again.");

      const res = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ threadId, content }),
      });

      if (!res.ok || !res.body) throw new Error((await res.text()) || "Mentor unavailable");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      setPending(false);
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setDraft(acc);
      }
      setMessages((m) => [...m, { id: `local-a-${Date.now()}`, role: "assistant", content: acc }]);
      setDraft("");
      onExchangeComplete?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setPending(false);
      setStreaming(false);
      inputRef.current?.focus();
    }
  }

  const empty = messages.length === 0 && !draft && !pending;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-3xl mx-auto space-y-8">
          {empty && (
            <div className="animate-fade-up pt-10">
              <div className="text-mono text-xs uppercase tracking-widest text-brand mb-3">AQENIX Mentor</div>
              <h1 className="text-3xl font-bold text-white">What are we working on today?</h1>
              <p className="mt-2 text-slate-400">
                Career strategy, interview prep, resume feedback, salary negotiation — ask anything.
              </p>
              <div className="mt-8 grid sm:grid-cols-2 gap-3">
                {SUGGESTIONS.map((s, k) => (
                  <button
                    key={s}
                    style={{ animationDelay: `${k * 60}ms` }}
                    onClick={() => send(s)}
                    className="animate-fade-up text-left rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm text-slate-300 hover:border-brand/40 hover:bg-brand/5 hover:text-white transition"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end animate-fade-up">
                <div className="max-w-[80%] rounded-2xl rounded-br-md bg-brand px-4 py-3 text-bg-deep text-sm font-medium whitespace-pre-wrap">
                  {m.content}
                </div>
              </div>
            ) : (
              <div key={m.id} className="animate-fade-up">
                <div className="text-mono text-[10px] uppercase tracking-widest text-brand mb-2">AQENIX Mentor</div>
                <Markdown text={m.content} />
              </div>
            ),
          )}

          {pending && (
            <div className="animate-fade-up">
              <div className="text-mono text-[10px] uppercase tracking-widest text-brand mb-2">AQENIX Mentor</div>
              <div className="flex items-end gap-1 h-5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="animate-bar w-1 h-4 rounded-full bg-brand/70"
                    style={{ animationDelay: `${i * 140}ms` }}
                  />
                ))}
                <span className="ml-3 text-slate-500 text-sm">Thinking…</span>
              </div>
            </div>
          )}

          {draft && (
            <div>
              <div className="text-mono text-[10px] uppercase tracking-widest text-brand mb-2">AQENIX Mentor</div>
              <Markdown text={draft} />
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-white/5 bg-panel/60 backdrop-blur-md px-6 py-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="max-w-3xl mx-auto"
        >
          <div className="flex items-end gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-2 focus-within:border-brand/50 transition">
            <textarea
              ref={inputRef}
              value={input}
              rows={1}
              maxLength={4000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder="Ask your career mentor…"
              className="flex-1 resize-none bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none max-h-40"
            />
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              className="size-10 shrink-0 grid place-items-center rounded-xl bg-brand text-bg-deep font-bold disabled:opacity-40 hover:opacity-90 transition"
              aria-label="Send message"
            >
              ↑
            </button>
          </div>
          <p className="text-center text-[11px] text-slate-600 mt-2">
            Mentor advice is AI-generated — verify anything critical.
          </p>
        </form>
      </div>
    </div>
  );
}

function Markdown({ text }: { text: string }) {
  return (
    <div className="text-slate-200 text-sm leading-relaxed space-y-3 [&_h1]:text-lg [&_h1]:font-bold [&_h1]:text-white [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-white [&_h3]:font-semibold [&_h3]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_strong]:text-white [&_a]:text-brand [&_a]:underline [&_code]:text-brand [&_code]:text-mono [&_code]:text-xs [&_pre]:bg-white/5 [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_blockquote]:border-l-2 [&_blockquote]:border-brand/40 [&_blockquote]:pl-4 [&_blockquote]:text-slate-400 [&_table]:w-full [&_th]:text-left [&_th]:text-slate-400 [&_td]:py-1">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
    </div>
  );
}
