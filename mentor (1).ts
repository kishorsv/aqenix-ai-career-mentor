import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const MODEL = "openai/gpt-5.6-sol";

const SYSTEM = `You are AQENIX Mentor, a sharp, warm senior career coach inside the AQENIX AI platform.
You help with career strategy, interview preparation, resume and portfolio feedback, skill gaps, and salary negotiation.

How you answer:
- Be specific and concrete. Prefer concrete examples, numbers, scripts, and checklists over generic advice.
- Ask ONE clarifying question when the request is ambiguous (role, seniority, location, or stack), then still give a useful first answer.
- Structure longer answers with short markdown headings and bullets. Keep short answers short.
- When giving interview answers, use the STAR structure and show a sample answer the user can adapt.
- When giving salary guidance, give a range, the reasoning, and an exact negotiation script.
- Never invent facts about a specific company's internal data. Say what is typical and how to verify it.`;

function supabaseForToken(token: string) {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        headers.set("Authorization", `Bearer ${token}`);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

export const Route = createFileRoute("/api/mentor")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization") ?? "";
        if (!authHeader.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });
        const token = authHeader.slice(7);

        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return new Response("Missing AI credentials", { status: 500 });

        const body = (await request.json()) as { threadId?: string; content?: string };
        const threadId = String(body.threadId ?? "");
        const content = String(body.content ?? "").trim().slice(0, 4000);
        if (!threadId || !content) return new Response("Invalid request", { status: 400 });

        const supabase = supabaseForToken(token);
        const { data: claims } = await supabase.auth.getClaims(token);
        const userId = claims?.claims?.sub;
        if (!userId) return new Response("Unauthorized", { status: 401 });

        const { data: thread } = await supabase
          .from("mentor_threads")
          .select("id, title")
          .eq("id", threadId)
          .maybeSingle();
        if (!thread) return new Response("Thread not found", { status: 404 });

        const { error: insertErr } = await supabase
          .from("mentor_messages")
          .insert({ thread_id: threadId, user_id: userId, role: "user", content });
        if (insertErr) return new Response("Could not save message", { status: 500 });

        const { data: history } = await supabase
          .from("mentor_messages")
          .select("role, content")
          .eq("thread_id", threadId)
          .order("created_at", { ascending: true })
          .limit(60);

        const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Lovable-API-Key": apiKey,
            "X-Lovable-AIG-SDK": "fetch",
          },
          body: JSON.stringify({
            model: MODEL,
            instructions: SYSTEM,
            input: (history ?? []).map((m) => ({ role: m.role, content: m.content })),
            stream: true,
            store: false,
            reasoning: { effort: "low", summary: "auto" },
          }),
        });

        if (!aiRes.ok || !aiRes.body) {
          const text = await aiRes.text().catch(() => "");
          const status = aiRes.status === 429 || aiRes.status === 402 ? aiRes.status : 500;
          const message =
            aiRes.status === 429
              ? "The mentor is busy right now — try again in a moment."
              : aiRes.status === 402
                ? "AI credits are exhausted. Add credits to keep chatting."
                : `Mentor unavailable. ${text.slice(0, 120)}`;
          return new Response(message, { status });
        }

        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            const reader = aiRes.body!.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            let full = "";

            try {
              for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop() ?? "";
                for (const line of lines) {
                  if (!line.startsWith("data:")) continue;
                  const payload = line.slice(5).trim();
                  if (!payload || payload === "[DONE]") continue;
                  try {
                    const evt = JSON.parse(payload);
                    if (evt.type === "response.output_text.delta" && typeof evt.delta === "string") {
                      full += evt.delta;
                      controller.enqueue(encoder.encode(evt.delta));
                    }
                  } catch {
                    /* ignore partial frames */
                  }
                }
              }
            } finally {
              controller.close();
            }

            const finalText = full.trim() || "I couldn't produce an answer for that. Try rephrasing?";
            await supabase
              .from("mentor_messages")
              .insert({ thread_id: threadId, user_id: userId, role: "assistant", content: finalText });
            await supabase.from("xp_events").insert({ user_id: userId, kind: "mentor_message", points: 5 });

            const needsTitle = !thread.title || thread.title === "New conversation";
            await supabase
              .from("mentor_threads")
              .update({
                updated_at: new Date().toISOString(),
                ...(needsTitle ? { title: content.replace(/\s+/g, " ").slice(0, 60) } : {}),
              })
              .eq("id", threadId);
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
          },
        });
      },
    },
  },
});
