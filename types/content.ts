export type ImageAsset = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type Seo = {
  title: string;
  description: string;
};

export type ArticleGroup = "car" | "home";

export type ArticleSummary = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  group: ArticleGroup;
  categories: string[];
  image?: ImageAsset;
};

export type Article = ArticleSummary & {
  modified: string;
  seo: Seo;
  html: string;
};

export type StoreHours = {
  day: string;
  hours: string;
};

export type StoreServiceGroup = {
  title: string;
  items: string[];
};

export type StoreAddress = {
  street: string;
  suburb: string;
  state: string;
  postcode: string;
};

export type Store = {
  slug: string;
  name: string;
  address: StoreAddress;
  phone?: string;
  /** Store inbox that receives Quick Quote enquiries */
  email: string;
  /** Spark store ID used in Quick Quote links and the referrals system */
  sparkId: string;
  /** The national wording from the franchise portal, in place of descriptionHtml (lib/store-intro.ts) */
  intro?: import("@/lib/store-intro").IntroBlock[];
  /** How the instant quote knows this store: the live store number, or the portal's id for stores added since */
  quoteId?: string;
  /** The store's id in the franchise portal (its synced Google reviews: lib/store-reviews.ts) */
  portalId?: string;
  /** Google Maps place id (from the portal), for the listing and write-a-review links */
  googlePlaceId?: string;
  /** Closed days from the portal (lib/store-closures.ts), shown above the opening hours */
  closures?: import("@/lib/store-closures").StoreClosure[];
  lat?: number;
  lng?: number;
  hours: StoreHours[];
  services: StoreServiceGroup[];
  descriptionHtml?: string;
  socials: { facebook?: string; instagram?: string };
  seo: Seo;
};
