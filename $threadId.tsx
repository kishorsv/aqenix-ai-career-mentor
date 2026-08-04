import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getThread, listThreads, createThread, deleteThread } from "@/lib/mentor.functions";
import { MentorChat } from "@/components/mentor/MentorChat";
import { Nav } from "@/components/brand/Nav";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/mentor/$threadId")({
  head: () => ({
    meta: [
      { title: "AI Mentor · AQENIX AI" },
      { name: "description", content: "Your 24/7 AI career mentor for interview prep, resume feedback, and salary negotiation." },
      { property: "og:title", content: "AI Mentor · AQENIX AI" },
      { property: "og:description", content: "Your 24/7 AI career mentor for interview prep, resume feedback, and salary negotiation." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MentorThread,
});

function MentorThread() {
  const { threadId } = Route.useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const listFn = useServerFn(listThreads);
  const getFn = useServerFn(getThread);
  const newFn = useServerFn(createThread);
  const delFn = useServerFn(deleteThread);

  const { data: threads = [] } = useQuery({ queryKey: ["mentor-threads"], queryFn: () => listFn() });
  const { data, isLoading } = useQuery({
    queryKey: ["mentor-thread", threadId],
    queryFn: () => getFn({ data: { id: threadId } }),
  });

  async function startNew() {
    const res = await newFn();
    await qc.invalidateQueries({ queryKey: ["mentor-threads"] });
    nav({ to: "/mentor/$threadId", params: { threadId: res.id } });
  }

  async function remove(id: string) {
    await delFn({ data: { id } });
    const rest = threads.filter((t) => t.id !== id);
    await qc.invalidateQueries({ queryKey: ["mentor-threads"] });
    if (id === threadId) {
      if (rest[0]) nav({ to: "/mentor/$threadId", params: { threadId: rest[0].id } });
      else await startNew();
    }
    toast.success("Conversation deleted");
  }

  return (
    <div className="min-h-screen aurora-bg">
      <Nav authed />
      <div className="flex">
        <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-white/5 bg-panel/40 h-[calc(100vh-4rem)]">
          <div className="p-4">
            <button
              onClick={startNew}
              className="w-full rounded-xl bg-brand text-bg-deep px-4 py-2.5 text-sm font-bold hover:opacity-90 transition"
            >
              + New conversation
            </button>
          </div>
          <div className="px-4 pb-2 text-mono text-[10px] uppercase tracking-widest text-slate-500">History</div>
          <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
            {threads.map((t) => (
              <div
                key={t.id}
                className={`group flex items-center gap-1 rounded-lg pr-1 transition ${
                  t.id === threadId ? "bg-brand/10 border border-brand/25" : "hover:bg-white/[0.04] border border-transparent"
                }`}
              >
                <Link
                  to="/mentor/$threadId"
                  params={{ threadId: t.id }}
                  className={`flex-1 truncate px-3 py-2.5 text-sm ${t.id === threadId ? "text-brand" : "text-slate-300"}`}
                >
                  {t.title}
                </Link>
                <button
                  onClick={() => remove(t.id)}
                  aria-label="Delete conversation"
                  className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-destructive px-2 transition"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          {isLoading ? (
            <div className="h-[calc(100vh-4rem)] grid place-items-center text-slate-500">Loading conversation…</div>
          ) : !data?.thread ? (
            <div className="h-[calc(100vh-4rem)] grid place-items-center text-slate-500">
              Conversation not found.
            </div>
          ) : (
            <MentorChat
              key={threadId}
              threadId={threadId}
              initialMessages={data.messages}
              onExchangeComplete={() => {
                qc.invalidateQueries({ queryKey: ["mentor-threads"] });
                qc.invalidateQueries({ queryKey: ["progress"] });
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
