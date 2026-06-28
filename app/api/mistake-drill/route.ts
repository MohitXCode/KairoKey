import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { aiChat } from "@/lib/ai/provider";
import { checkAIRateLimit, getIP } from "@/lib/rate-limit";

const schema = z.object({
  /** The 3-7 characters the user struggles with most, e.g. ["q","z","x","p"] */
  weakKeys: z.array(z.string().max(4)).min(1).max(10),
});

// ── Rule-based fallback drill — no AI needed ──────────────────
const WORD_POOLS: Record<string, string[]> = {
  q: ["quote","quick","quiet","quite","query","queue","quest","quart","quill","quake"],
  w: ["write","where","while","world","would","water","words","waste","watch","wound"],
  e: ["every","event","exact","extra","enter","eight","error","equal","elder","eager"],
  r: ["right","river","range","ready","round","rider","radio","raise","reach","refer"],
  t: ["their","there","these","think","three","throw","trust","track","train","trial"],
  y: ["years","young","yield","yours","yacht","yearn","yummy","yells","youth","yonder"],
  u: ["under","until","usual","upper","ultra","union","units","uncle","urban","urged"],
  i: ["items","ideas","image","inner","index","input","issue","inter","ideal","ivory"],
  o: ["other","often","order","offer","opens","ought","occur","ocean","orbit","olive"],
  p: ["place","plant","point","power","proof","probe","patch","pause","plain","press"],
  a: ["about","after","again","above","along","alone","aside","aware","avoid","adapt"],
  s: ["small","sound","space","spend","state","still","study","style","solve","stage"],
  d: ["daily","deals","depth","digit","doing","doors","drama","drive","draft","drawn"],
  f: ["fetch","field","files","first","fixed","flash","float","focus","fresh","frame"],
  g: ["given","goals","grade","graph","great","green","group","grown","greet","grasp"],
  h: ["hands","happy","heard","helps","hence","holds","hopes","hours","heavy","human"],
  j: ["joint","judge","jumps","joins","jelly","jetty","jewel","joker","jaded","jaunt"],
  k: ["keeps","known","knack","karma","kayak","knelt","knobs","kudos","kiosk","kneel"],
  l: ["large","later","learn","leave","level","light","limit","local","logic","loyal"],
  z: ["zones","zeros","zesty","zonal","zilch","zingy","zooms","zippy","zoned","zappy"],
  x: ["exact","extra","exert","exist","exile","exude","expel","extol","exalt","excel"],
  c: ["carry","catch","cause","check","clean","clear","close","count","craft","crisp"],
  v: ["value","valid","visit","vocal","voter","vault","valve","vague","vivid","vital"],
  b: ["below","bench","built","burst","batch","bland","bound","broad","brave","brief"],
  n: ["never","night","noted","novel","named","north","nurse","nudge","nerve","noble"],
  m: ["might","minor","model","money","month","moved","multi","macro","merit","moral"],
};

function ruleDrill(keys: string[]): string {
  const words: string[] = [];
  for (const key of keys.slice(0, 5)) {
    const pool = WORD_POOLS[key.toLowerCase()] ?? [];
    words.push(...pool.slice(0, 6));
  }
  const shuffled = words.sort(() => Math.random() - 0.5);
  while (shuffled.length < 40) shuffled.push(...words.sort(() => Math.random() - 0.5));
  return shuffled.slice(0, 40).join(" ") + ".";
}

/**
 * POST /api/mistake-drill
 * Given a list of weak characters, generates a 40-60 word drill passage
 * dense with those characters so the user can practice them in context.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Rate limit (unauthenticated users get tighter limit)
  const ip = getIP(request.headers);
  const rateLimitKey = user?.id ?? ip;
  const rateLimit = checkAIRateLimit(rateLimitKey, "mistake-drill");
  if (!rateLimit.success) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { weakKeys } = parsed.data;
  const keyList = weakKeys.map((k) => `'${k}'`).join(", ");

  const systemPrompt = `You are KairoKey's typing drill generator. Create a natural-sounding prose drill (40-60 words, no markdown, no titles, no bullet points, no code) that is DENSE with words containing the user's weak characters. Every sentence must naturally feature multiple target characters. Output ONLY the drill text — nothing else.`;

  const userMessage = `Generate a 40-60 word typing drill passage dense with words containing: ${keyList}. Plain prose only.`;

  const aiResult = await aiChat(
    [
      { role: "system", content: systemPrompt },
      { role: "user",   content: userMessage },
    ],
    { maxTokens: 200, temperature: 0.72 }
  );

  // Strip any markdown that leaked through
  const rawText = aiResult?.text ?? "";
  const clean = rawText
    .replace(/^#+\s+.*$/gm, "")
    .replace(/\*\*|__|`/g, "")
    .trim();

  const text = clean.length > 20 ? clean : ruleDrill(weakKeys);

  return NextResponse.json({
    text,
    weakKeys,
    provider: aiResult?.provider ?? "fallback",
  });
}
