import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { listThreads, createThread } from "@/lib/mentor.functions";
import { useEffect, useRef } from "react";
import { Nav } from "@/components/brand/Nav";

export const Route = createFileRoute("/_authenticated/mentor/")({
  head: () => ({
    meta: [
      { title: "AI Mentor · AQENIX AI" },
      { name: "description", content: "Open your 24/7 AI career mentor chat." },
      { property: "og:title", content: "AI Mentor · AQENIX AI" },
      { property: "og:description", content: "Open your 24/7 AI career mentor chat." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MentorIndex,
});

function MentorIndex() {
  const nav = useNavigate();
  const listFn = useServerFn(listThreads);
  const newFn = useServerFn(createThread);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const threads = await listFn();
      const id = threads[0]?.id ?? (await newFn()).id;
      nav({ to: "/mentor/$threadId", params: { threadId: id }, replace: true });
    })();
  }, [listFn, newFn, nav]);

  return (
    <div className="min-h-screen aurora-bg">
      <Nav authed />
      <div className="grid place-items-center h-[60vh] text-slate-500">Opening your mentor…</div>
    </div>
  );
}
