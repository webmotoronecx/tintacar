import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pagination } from "@/components/articles/ArticleList";
import { SearchForm } from "@/components/search/SearchForm";
import { Section } from "@/components/ui/Section";
import { siteConfig } from "@/config/site.config";
import { MAX_QUERY_LENGTH, searchSite } from "@/lib/search";
import { formatDate } from "@/lib/utils";

// Reached through the /?s= and /page/N/?s= rewrites in next.config.ts
type SearchPageProps = {
  searchParams: Promise<{ s?: string | string[]; page?: string | string[] }>;
};

const RESULTS_PER_PAGE = 10;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const readQuery = (value: string | string[] | undefined) => first(value).trim().slice(0, MAX_QUERY_LENGTH);
const pageHref = (query: string, page: number) => `${page > 1 ? `/page/${page}/` : "/"}?s=${encodeURIComponent(query)}`;

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const query = readQuery((await searchParams).s);
  return {
    title: { absolute: `${query || "Search"} - ${siteConfig.name}` },
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = readQuery(params.s);
  const results = query ? await searchSite(query) : [];
  const pageCount = Math.max(1, Math.ceil(results.length / RESULTS_PER_PAGE));
  const page = Number(first(params.page) || 1);
  if (!Number.isInteger(page) || page < 1 || page > pageCount) notFound();
  const shown = results.slice((page - 1) * RESULTS_PER_PAGE, page * RESULTS_PER_PAGE);

  return (
    <Section spacing="md">
      <h1 className="text-[28px] font-bold uppercase leading-tight text-heading md:text-[32px]">
        {query ? `${results.length} search results for: ${query}` : "Search"}
      </h1>
      <h2 className="mt-8 text-[18px] font-bold uppercase text-heading">New search</h2>
      <p className="mt-2 text-[14px] text-muted">If you are not happy with the results below please do another search</p>
      <SearchForm defaultValue={query} className="mt-4 max-w-xl" />

      {query && results.length === 0 && <p className="mt-10">Nothing matched your search. Please try again with different words.</p>}
      {shown.length > 0 && (
        <ol className="mt-10 border-t border-line">
          {shown.map((result) => (
            <li key={result.href} className="border-b border-line py-6">
              <p className="text-[13px] text-muted">
                {result.kind}
                {result.date && (
                  <>
                    {" · "}
                    <time dateTime={result.date}>{formatDate(result.date)}</time>
                  </>
                )}
              </p>
              <h2 className="mt-1 text-[20px] font-bold leading-snug text-heading">
                <Link href={result.href} className="hover:text-brand">
                  {result.title}
                </Link>
              </h2>
              {result.excerpt && <p className="mt-2 leading-6">{result.excerpt}</p>}
            </li>
          ))}
        </ol>
      )}
      <Pagination page={page} pageCount={pageCount} hrefFor={(n) => pageHref(query, n)} />
    </Section>
  );
}
