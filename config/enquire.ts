// Where "Enquire now" style buttons go: the instant quote once it's on this site (QUOTE_ORIGIN set, see next.config.ts),
// else the store finder, as on the old site. "Find your nearest store" buttons always go to the store finder.
// NEXT_PUBLIC_QUOTE_ON is set by next.config.ts at build time, so server and browser code agree.
export const QUOTE_PATH = "/quote/";
export const STORE_FINDER_PATH = "/contact-a-store/";
export const ENQUIRE_HREF = process.env.NEXT_PUBLIC_QUOTE_ON === "1" ? QUOTE_PATH : STORE_FINDER_PATH;
