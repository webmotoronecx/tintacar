import { STORES_TAG } from "./store-directory";

/*
 * The national store page wording, edited by head office in the franchise portal (site_settings.store_page_intro,
 * migration 44). Plain text with a tiny markup, never HTML:  blank line = paragraph · **bold** · [text](/path or https://…)
 * The portal has the same parser and test cases (apps/portal/features/site-settings/lib/intro.ts): keep them in step.
 */

export type IntroPart = { text: string; bold?: boolean; href?: string };
export type IntroBlock = { kind: "p"; parts: IntroPart[] };

const TOKEN = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(((?:https:\/\/|\/)[^\s)]*)\)/g;

function parts(paragraph: string): IntroPart[] {
  const out: IntroPart[] = [];
  let last = 0;
  for (const m of paragraph.matchAll(TOKEN)) {
    if (m.index > last) out.push({ text: paragraph.slice(last, m.index) });
    out.push(m[1] !== undefined ? { text: m[1], bold: true } : { text: m[2], href: m[3] });
    last = m.index + m[0].length;
  }
  if (last < paragraph.length) out.push({ text: paragraph.slice(last) });
  return out;
}

export function introToBlocks(text: string): IntroBlock[] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => ({ kind: "p", parts: parts(p) }));
}

/** The portal's wording ("" = none set), or null when it can't be read (store pages then keep their own). */
export async function fetchStorePageIntro(): Promise<string | null> {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/store_page_intro`, {
      headers: { apikey: key, authorization: `Bearer ${key}`, accept: "application/json" },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 3600, tags: [STORES_TAG] },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const text: unknown = await res.json();
    return typeof text === "string" ? text : null;
  } catch (error) {
    console.warn("[stores] portal page wording not readable:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}
