import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.json().catch(() => ({}));
        const parsed = z.object({ text: z.string().min(1).max(2000) }).safeParse(raw);
        if (!parsed.success) return new Response("bad request", { status: 400 });

        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("missing key", { status: 500 });

        const upstream = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: "openai/gpt-4o-mini-tts",
            input: parsed.data.text,
            voice: "alloy",
            response_format: "mp3",
          }),
        });

        if (!upstream.ok) {
          const t = await upstream.text();
          return new Response(t, { status: upstream.status });
        }
        return new Response(upstream.body, {
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
