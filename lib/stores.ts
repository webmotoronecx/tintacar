import { cache } from "react";
import { z } from "zod";
import storesData from "@/content/stores.json";
import { siteConfig } from "@/config/site.config";
import type { QuickQuoteStore } from "@/lib/quick-quote/types";
import type { Store } from "@/types/content";
import { storeSchema } from "./schemas";
import { fetchStoreDirectory, mergeStores, type StoreList } from "./store-directory";
import { fetchStorePageIntro, introToBlocks } from "./store-intro";

let bundled: Store[] | null = null;

/** The stores in content/stores.json: page wording, SEO and socials for every store, and the fallback list. */
export function getBundledStores(): Store[] {
  if (!bundled) {
    const result = z.array(storeSchema).safeParse(storesData);
    if (!result.success) throw new Error(`Invalid content in stores.json: ${result.error.message}`);
    bundled = result.data;
  }
  return bundled;
}

/**
 * Store list: facts from the franchise portal (address, phone, hours, services, open or closed; lib/store-directory.ts)
 * over the page content in stores.json. If the portal can't be read, stores.json as it is.
 */
export const getStoreList = cache(async (): Promise<StoreList> => {
  const [rows, intro] = await Promise.all([fetchStoreDirectory(), fetchStorePageIntro()]);
  if (!rows) return { open: withIntro(getBundledStores(), intro), closedSlugs: new Set() };
  const list = mergeStores(getBundledStores(), rows, siteConfig.name);
  return { ...list, open: withIntro(list.open, intro) };
});

/** Head office's national page wording on every store, when the portal has one; else each page keeps its own. */
export function withIntro(stores: Store[], intro: string | null): Store[] {
  const blocks = intro ? introToBlocks(intro) : [];
  return blocks.length ? stores.map((s) => ({ ...s, intro: blocks })) : stores;
}

/** Open stores, for the locator, sitemap and store pages. */
export async function getStores(): Promise<Store[]> {
  return (await getStoreList()).open;
}

export async function getStoreBySlug(slug: string): Promise<Store | undefined> {
  return (await getStores()).find((store) => store.slug === slug);
}

/** True when the portal has closed this store (its page then redirects to the store finder). */
export async function isClosedStore(slug: string): Promise<boolean> {
  return (await getStoreList()).closedSlugs.has(slug);
}

export async function getStoreBySparkId(sparkId: string): Promise<Store | undefined> {
  return (await getStores()).find((store) => store.sparkId === sparkId);
}

// Browser-safe store details for the Quick Quote form (no inbox address)
export function toQuickQuoteStore(store: Store): QuickQuoteStore {
  const { street, suburb, postcode, state } = store.address;
  return { id: store.sparkId, name: store.name, street, suburb, postcode, state, phone: store.phone };
}

/**
 * Where a store's "Enquire" button goes: the instant quote with this store picked once the quote is on the site
 * (QUOTE_ORIGIN set, see next.config.ts), else the old Quick Quote form. sparkId is the live site's store id, which the
 * quote also knows each store by.
 */
export function quickQuoteUrl(store: Store): string {
  if (process.env.QUOTE_ORIGIN) return `/quote/?store=${store.quoteId ?? store.sparkId}`;
  return `/quick-quote/?store_id=${store.sparkId}&id=${store.sparkId}`;
}

export function formatAddress(store: Store): string {
  const { street, suburb, state, postcode } = store.address;
  return [street, suburb, `${state} ${postcode}`.trim()].filter(Boolean).join(", ");
}

export function mapEmbedUrl(store: Store): string {
  const query = store.lat && store.lng ? `${store.lat},${store.lng}` : `${store.name}, ${formatAddress(store)}`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
}

export function directionsUrl(store: Store): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${store.name}, ${formatAddress(store)}`)}`;
}
