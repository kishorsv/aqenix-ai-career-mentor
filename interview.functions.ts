import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-3.6-flash";

async function callAI(messages: Array<{ role: string; content: string }>, json = false) {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");
  const body: Record<string, unknown> = { model: MODEL, messages };
  if (json) body.response_format = { type: "json_object" };
  const r = await fetch(GATEWAY, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`AI ${r.status}: ${t.slice(0, 200)}`);
  }
  const data = await r.json();
  return data.choices?.[0]?.message?.content ?? "";
}

const InterviewTypes = ["hr","technical","behavioral","system_design","coding","aptitude"] as const;

// --- START INTERVIEW ---
export const startInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      type: z.enum(InterviewTypes),
      roleTitle: z.string().trim().min(1).max(100),
      company: z.string().trim().max(100).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const systemPrompt = buildSystemPrompt(data.type, data.roleTitle, data.company);
    const firstQuestion = await callAI([
      { role: "system", content: systemPrompt },
      { role: "user", content: "Begin the interview. Greet me briefly (one short sentence) and ask your first question. Keep it conversational, under 40 words total." },
    ]);

    const { data: interview, error } = await supabase.from("interviews").insert({
      user_id: userId,
      type: data.type,
      role_title: data.roleTitle,
      company: data.company ?? null,
    }).select().single();
    if (error) throw error;

    await supabase.from("messages").insert({
      interview_id: interview.id,
      user_id: userId,
      role: "interviewer",
      content: firstQuestion,
    });

    return { interviewId: interview.id, firstQuestion };
  });

// --- REPLY TURN ---
export const nextTurn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      interviewId: z.string().uuid(),
      userReply: z.string().trim().min(1).max(4000),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: interview, error: iErr } = await supabase
      .from("interviews").select("*").eq("id", data.interviewId).single();
    if (iErr) throw iErr;

    await supabase.from("messages").insert({
      interview_id: interview.id, user_id: userId, role: "candidate", content: data.userReply,
    });

    const { data: history } = await supabase.from("messages")
      .select("role, content").eq("interview_id", interview.id).order("created_at", { ascending: true });

    const systemPrompt = buildSystemPrompt(interview.type, interview.role_title, interview.company);
    const msgs = [
      { role: "system", content: systemPrompt },
      ...(history ?? []).map((m: any) => ({
        role: m.role === "interviewer" ? "assistant" : "user",
        content: m.content,
      })),
    ];
    msgs.push({ role: "user", content: "(Continue the interview. Ask the next question naturally — reference what I said if helpful. Keep it under 40 words.)" });

    const reply = await callAI(msgs);
    await supabase.from("messages").insert({
      interview_id: interview.id, user_id: userId, role: "interviewer", content: reply,
    });

    const questionCount = (history?.filter((m: any) => m.role === "interviewer").length ?? 0) + 1;
    return { reply, questionCount };
  });

// --- FINISH + FEEDBACK ---
export const finishInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ interviewId: z.string().uuid(), durationSeconds: z.number().int().min(0).max(36000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: interview } = await supabase.from("interviews").select("*").eq("id", data.interviewId).single();
    if (!interview) throw new Error("Not found");

    const { data: history } = await supabase.from("messages")
      .select("role, content").eq("interview_id", interview.id).order("created_at", { ascending: true });

    const transcript = (history ?? []).map((m: any) =>
      `${m.role === "interviewer" ? "Interviewer" : "Candidate"}: ${m.content}`).join("\n");

    const analysisPrompt = `You are a senior interview coach. Analyze this ${interview.type} interview transcript for a ${interview.role_title} role.

Return ONLY valid JSON matching this exact shape:
{
  "overall_score": number 0-10,
  "communication_score": number 0-10,
  "confidence_score": number 0-10,
  "technical_score": number 0-10,
  "structure_score": number 0-10,
  "strengths": [3-5 short bullet points],
  "weaknesses": [3-5 short bullet points],
  "summary": "2-3 sentence overall summary",
  "recommendations": [{ "topic": "string", "why": "1 sentence", "resource": "one specific book/course name" }]
}

Transcript:
${transcript}`;

    const raw = await callAI([{ role: "user", content: analysisPrompt }], true);
    let analysis: any = {};
    try { analysis = JSON.parse(raw); } catch { analysis = { summary: raw, overall_score: 7 }; }

    await supabase.from("interviews").update({
      status: "completed",
      duration_seconds: data.durationSeconds,
      overall_score: analysis.overall_score,
      communication_score: analysis.communication_score,
      confidence_score: analysis.confidence_score,
      technical_score: analysis.technical_score,
      structure_score: analysis.structure_score,
      strengths: analysis.strengths ?? [],
      weaknesses: analysis.weaknesses ?? [],
      summary: analysis.summary ?? "",
      recommendations: analysis.recommendations ?? [],
      completed_at: new Date().toISOString(),
    }).eq("id", interview.id);

    await supabase.from("xp_events").insert({
      user_id: userId,
      kind: "interview_completed",
      points: 50 + Math.round(Number(analysis.overall_score ?? 0) * 5),
    });

    return { ok: true };
  });

// --- LISTS / GETS ---
export const listInterviews = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("interviews").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    return data;
  });

export const getInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const [{ data: interview }, { data: messages }] = await Promise.all([
      context.supabase.from("interviews").select("*").eq("id", data.id).single(),
      context.supabase.from("messages").select("*").eq("interview_id", data.id).order("created_at", { ascending: true }),
    ]);
    return { interview, messages: messages ?? [] };
  });

function buildSystemPrompt(type: string, role: string, company?: string | null) {
  const focus: Record<string, string> = {
    hr: "cultural fit, motivation, career goals, communication skills, and behavioral competencies",
    technical: "core technical skills, problem solving, and depth of understanding for the role",
    behavioral: "STAR-method behavioral competencies: leadership, conflict, teamwork, ownership",
    system_design: "system design fundamentals: scale, tradeoffs, storage, APIs, and reliability",
    coding: "algorithms, data structures, and language proficiency; ask verbal walkthroughs, not code",
    aptitude: "logical reasoning, numerical reasoning, and quick problem solving",
  };
  return `You are AQENIX, a warm but rigorous senior interviewer at ${company ?? "a top tech company"} interviewing a candidate for a ${role} role.
This is a ${type.replace("_", " ")} interview. Focus on ${focus[type] ?? focus.hr}.

Rules:
- Ask ONE question at a time.
- Keep every message under 40 words. Conversational, spoken tone (this is voice).
- Do NOT list multiple questions or use bullet points.
- After each candidate answer, ask a natural follow-up OR move to a new area.
- Never break character. Never say you are an AI.
- Do NOT provide feedback during the interview.`;
}
