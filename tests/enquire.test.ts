import { afterEach, describe, expect, test, vi } from "vitest";

type Link = { label: string; href: string };

// Every { label, href } pair in nested page data
function links(value: unknown, found: Link[] = []): Link[] {
  if (Array.isArray(value)) value.forEach((item) => links(item, found));
  else if (value && typeof value === "object") {
    const { label, href } = value as Partial<Link>;
    if (typeof label === "string" && typeof href === "string") found.push({ label, href });
    Object.values(value).forEach((v) => links(v, found));
  }
  return found;
}

const ENQUIRY_LABEL = /enquir|quick quote/i;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("enquiry buttons", () => {
  test("with the quote on, no enquiry button still goes to the store finder or Quick Quote", async () => {
    vi.stubEnv("NEXT_PUBLIC_QUOTE_ON", "1");
    const pages = (await import("@/lib/pages")).getAllPages();
    const enquiries = pages.flatMap((page) => links(page.sections).map((link) => ({ page: page.path, ...link })));
    const toQuote = enquiries.filter((link) => ENQUIRY_LABEL.test(link.label) && link.href === "/quote/");
    const leftBehind = enquiries.filter((link) => ENQUIRY_LABEL.test(link.label) && /^\/(contact-a-store|quick-quote)\//.test(link.href));
    expect(toQuote.length).toBeGreaterThan(20);
    expect(leftBehind).toEqual([]);
  });

  test("go to the store finder until the quote is on, then to /quote/", async () => {
    vi.stubEnv("NEXT_PUBLIC_QUOTE_ON", "");
    expect((await import("@/config/enquire")).ENQUIRE_HREF).toBe("/contact-a-store/");
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_QUOTE_ON", "1");
    expect((await import("@/config/enquire")).ENQUIRE_HREF).toBe("/quote/");
  });
});

describe("/quick-quote/ without a store", () => {
  async function destination(quoteOrigin: string) {
    vi.stubEnv("QUOTE_ORIGIN", quoteOrigin);
    const config = (await import("@/next.config")).default;
    const rules = (await config.redirects?.()) ?? [];
    const rule = rules.find((r) => r.source === "/quick-quote/" && "missing" in r && r.missing?.length === 2);
    return { to: rule?.destination, env: config.env?.NEXT_PUBLIC_QUOTE_ON };
  }

  test("goes to the store finder while the quote is off", async () => {
    expect(await destination("")).toEqual({ to: "/contact-a-store/", env: "" });
  });

  test("goes to the quote once it's on", async () => {
    expect(await destination("https://tintacar-quote.vercel.app")).toEqual({ to: "/quote/", env: "1" });
  });
});
