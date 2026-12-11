import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { StoreDetails } from "@/components/stores/StoreDetails";
import { StoreReviews } from "@/components/stores/StoreReviews";
import { Section } from "@/components/ui/Section";
import { siteConfig } from "@/config/site.config";
import { formatAddress, getStoreBySlug, getStores, quickQuoteUrl } from "@/lib/stores";
import type { Seo, Store } from "@/types/content";
import { openingHoursSpecification } from "@/lib/opening-hours";
import { getStoreReviews } from "@/lib/store-reviews";
import { getPageByPath } from "@/lib/pages";
import { pageJsonLd } from "@/lib/structured-data";

type StorePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getStores().map((store) => ({ slug: store.slug }));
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
  const store = getStoreBySlug(slug);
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
  const store = getStoreBySlug(slug);
  if (!store) notFound();
  const reviews = getStoreReviews(store.slug);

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
