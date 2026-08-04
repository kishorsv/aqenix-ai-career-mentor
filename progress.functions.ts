import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type Progress = {
  xp: number;
  level: number;
  levelTitle: string;
  intoLevel: number;
  levelSpan: number;
  streak: number;
  activeDays: number;
  mentorMessages: number;
  badges: Array<{ id: string; label: string; desc: string; earned: boolean }>;
  trend: Array<{ date: string; score: number }>;
};

const LEVEL_TITLES = [
  "Explorer",
  "Apprentice",
  "Practitioner",
  "Contender",
  "Specialist",
  "Strategist",
  "Veteran",
  "Elite",
];

function levelFor(xp: number) {
  // 250 XP per level, capped title list
  const level = Math.floor(xp / 250) + 1;
  const intoLevel = xp % 250;
  return {
    level,
    intoLevel,
    levelSpan: 250,
    levelTitle: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)]!,
  };
}

function streakFrom(dates: string[]) {
  const days = new Set(dates.map((d) => new Date(d).toISOString().slice(0, 10)));
  let streak = 0;
  const cursor = new Date();
  // allow today to be missing without breaking yesterday's streak
  if (!days.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 1);
  for (;;) {
    if (!days.has(cursor.toISOString().slice(0, 10))) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { streak, activeDays: days.size };
}

export const getProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Progress> => {
    const { supabase } = context;

    const [{ data: events }, { data: interviews }] = await Promise.all([
      supabase.from("xp_events").select("kind, points, created_at").limit(1000),
      supabase
        .from("interviews")
        .select("overall_score, completed_at, status")
        .eq("status", "completed")
        .order("completed_at", { ascending: true })
        .limit(30),
    ]);

    const rows = events ?? [];
    const xp = rows.reduce((s, e) => s + (e.points ?? 0), 0);
    const { level, intoLevel, levelSpan, levelTitle } = levelFor(xp);
    const { streak, activeDays } = streakFrom(rows.map((e) => e.created_at));
    const mentorMessages = rows.filter((e) => e.kind === "mentor_message").length;
    const completed = interviews ?? [];
    const best = completed.reduce((m, i) => Math.max(m, Number(i.overall_score ?? 0)), 0);

    const badges = [
      { id: "first_step", label: "First Step", desc: "Complete your first interview", earned: completed.length >= 1 },
      { id: "regular", label: "Regular", desc: "Complete 5 interviews", earned: completed.length >= 5 },
      { id: "sharp", label: "Sharp Mind", desc: "Score 8.0 or higher", earned: best >= 8 },
      { id: "curious", label: "Curious", desc: "Ask the mentor 10 questions", earned: mentorMessages >= 10 },
      { id: "consistent", label: "Consistent", desc: "3-day activity streak", earned: streak >= 3 },
      { id: "committed", label: "Committed", desc: "7-day activity streak", earned: streak >= 7 },
    ];

    const trend = completed
      .filter((i) => i.overall_score != null)
      .map((i) => ({
        date: new Date(i.completed_at ?? Date.now()).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        score: Number(i.overall_score),
      }));

    return { xp, level, levelTitle, intoLevel, levelSpan, streak, activeDays, mentorMessages, badges, trend };
  });
