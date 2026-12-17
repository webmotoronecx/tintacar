import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { StoreDetails } from "@/components/stores/StoreDetails";
import { StoreReviews } from "@/components/stores/StoreReviews";
import { Section } from "@/components/ui/Section";
import { siteConfig } from "@/config/site.config";
import { formatAddress, getStoreBySlug, getStores, isClosedStore, quickQuoteUrl } from "@/lib/stores";
import type { Seo, Store } from "@/types/content";
import { openingHoursSpecification } from "@/lib/opening-hours";
import { getStoreReviewsFor } from "@/lib/store-reviews";
import { getPageByPath } from "@/lib/pages";
import { pageJsonLd } from "@/lib/structured-data";

type StorePageProps = {
  params: Promise<{ slug: string }>;
};

// Store facts come from the franchise portal (lib/store-directory.ts): pages are rebuilt hourly, or at once when the
// portal saves a store. A store the portal adds later gets its page on first visit.
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getStores()).map((store) => ({ slug: store.slug }));
}

const storeSeo = (store: Store): Seo => ({
  title: store.seo.title || `${store.name} - ${siteConfig.name}`,
  // Some imported stores have no description, so fall back to one built from the store details
  description:
    store.seo.description ||
    `${store.name} at ${formatAddress(store)}: window tinting for cars, homes and offices.${store.phone ? ` Call ${store.phone} for a quote.` : ""}`,
});

export async function generateMetadata({ params }: StorePageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) return {};

  const seo = storeSeo(store);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: `/store/${store.slug}/` },
  };
}

function localBusinessJsonLd(store: Store) {
  const openingHours = openingHoursSpecification(store.hours ?? []);
  return {
    "@context": "https://schema.org",
    "@type": "AutoPartsStore",
    name: store.name,
    url: `${siteConfig.url}/store/${store.slug}/`,
    telephone: store.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: store.address.street,
      addressLocality: store.address.suburb,
      addressRegion: store.address.state,
      postalCode: store.address.postcode,
      addressCountry: "AU",
    },
    ...(store.lat && store.lng ? { geo: { "@type": "GeoCoordinates", latitude: store.lat, longitude: store.lng } } : {}),
    ...(openingHours.length > 0 ? { openingHoursSpecification: openingHours } : {}),
  };
}

// Stores sit under the store finder page (WordPress used a store category archive we don't have)
function storeCrumbs(store: Store) {
  const finder = getPageByPath("contact-a-store");
  return [...(finder ? [{ name: finder.title, path: finder.path }] : []), { name: store.name }];
}

export default async function StorePage({ params }: StorePageProps) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) {
    // A store the portal has closed: send visitors to the store finder rather than a dead page
    if (await isClosedStore(slug)) permanentRedirect("/contact-a-store/");
    notFound();
  }
  const reviews = await getStoreReviewsFor(store);

  return (
    <>
      <JsonLd data={localBusinessJsonLd(store)} />
      <JsonLd data={pageJsonLd(`/store/${store.slug}/`, storeSeo(store), storeCrumbs(store))} />
      <Section spacing="md">
        <StoreDetails store={store} enquireHref={quickQuoteUrl(store)}>
          {reviews && <StoreReviews {...reviews} className="mt-10" />}
        </StoreDetails>
      </Section>
    </>
  );
}
