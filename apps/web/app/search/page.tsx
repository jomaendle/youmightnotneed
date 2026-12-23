import {
  MIN_QUERY_LENGTH,
  resolveBaseline,
  rules,
  type SearchResult,
  searchRules,
} from "@jomae/catalog";
import type { Metadata } from "next";
import Link from "next/link";
import { BaselineBadge } from "@/components/baseline-badge";
import { SearchField } from "@/components/search-field";
import { ALL_PACKAGES } from "@/lib/packages";
import { readQuery } from "@/lib/search-query";
import { site } from "@/lib/site";

interface PageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

/** Package names people are most likely to recognise, one per area. */
const EXAMPLES = [
  "swiper",
  "uuid",
  "axios",
  "copy-to-clipboard",
  "@floating-ui/react",
] as const;

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const query = readQuery((await searchParams).q);

  return {
    title: query === "" ? "Search" : `Search: ${query}`,
    description: `Look up one of the ${ALL_PACKAGES.length} npm packages in the catalog and see which native feature covers it.`,
    /*
     * A result page per query is thin, near-duplicate content, and the query
     * string is open to anything a crawler cares to invent. The rule pages
     * are what should be indexed, and they already are.
     */
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ searchParams }: PageProps) {
  const query = readQuery((await searchParams).q);
  const results = searchRules(query);

  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <h1 className="text-page-title">
          {query === "" ? (
            "Search the catalog"
          ) : (
            <Headline query={query} count={results.length} />
          )}
        </h1>
        <SearchField variant="page" defaultValue={query} />
      </header>

      <Body query={query} results={results} />
    </div>
  );
}

function Body({
  query,
  results,
}: {
  query: string;
  results: readonly SearchResult[];
}) {
  if (query === "") return <Prompt />;
  if (query.length < MIN_QUERY_LENGTH) return <TooShort />;
  if (results.length === 0) return <NoMatch query={query} />;

  return (
    /*
     * One column, unlike /rules. The divider in .rule-columns follows
     * reading order, which is right for a long list and reads as a stray
     * line above the second column when a search returns three results.
     */
    <ul className="rule-list max-w-[52rem]">
      {results.map((result) => (
        <Result key={result.rule.id} result={result} />
      ))}
    </ul>
  );
}

function Headline({ query, count }: { query: string; count: number }) {
  if (query.length < MIN_QUERY_LENGTH) return <>Search the catalog</>;
  if (count === 0) return <>Nothing matches {query}</>;
  return (
    <>
      {count} {count === 1 ? "rule" : "rules"} for {query}
    </>
  );
}

function TooShort() {
  return (
    <p className="text-fg-muted max-w-[58ch]">
      One letter matches most of the catalog, so the search waits for{" "}
      {MIN_QUERY_LENGTH}. Keep typing, or{" "}
      <Link href="/packages">browse the {ALL_PACKAGES.length} names</Link>.
    </p>
  );
}

function Prompt() {
  return (
    <div className="space-y-5">
      <p className="text-fg-muted text-lede max-w-[58ch]">
        {ALL_PACKAGES.length} package names across {rules.length} rules. Type
        one you have installed, or the feature you are looking for.
      </p>
      <p className="text-compact">
        <Link href="/packages">
          Browse all {ALL_PACKAGES.length} package names
        </Link>
      </p>
      <p className="text-metadata flex flex-wrap items-baseline gap-x-3 gap-y-2">
        <span className="text-fg-faint">Try</span>
        {EXAMPLES.map((name) => (
          <Link
            key={name}
            // A UrlObject rather than a template literal: typed routes do not
            // accept a query string spliced into the path.
            href={{ pathname: "/search", query: { q: name } }}
            className="plain text-fg-muted hover:text-fg font-mono no-underline hover:underline"
          >
            {name}
          </Link>
        ))}
      </p>
    </div>
  );
}

function NoMatch({ query }: { query: string }) {
  return (
    <div className="text-fg-muted max-w-[58ch] space-y-3">
      <p>
        The catalog has {ALL_PACKAGES.length} package names in it and{" "}
        <span className="text-fg font-mono">{query}</span> is not one of them.
        That is a gap in the catalog rather than a verdict on the package.
      </p>
      <p>
        A rule gets written once there is a native feature that covers the same
        ground, with the cases where the package is still the better choice
        written next to it. If you know of one,{" "}
        <a href={site.repo} target="_blank" rel="noreferrer">
          the catalog takes pull requests
        </a>
        .
      </p>
      <p className="text-compact">
        <Link href="/packages">
          Browse all {ALL_PACKAGES.length} package names
        </Link>
        , or <Link href="/rules">all {rules.length} rules</Link>.
      </p>
    </div>
  );
}

function Result({ result }: { result: SearchResult }) {
  const { rule, packages } = result;

  return (
    <li>
      <Link
        href={`/rules/${rule.id}`}
        className="plain group flex flex-col gap-y-1 py-3.5 no-underline"
      >
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="group-hover:underline">{rule.title}</span>
          <BaselineBadge status={resolveBaseline(rule).status} short={true} />
        </span>
        <span className="text-accent text-metadata block font-mono">
          {rule.native}
        </span>
        {packages.length === 0 ? null : (
          <span className="text-fg-faint text-metadata block font-mono">
            {packages.join(", ")}
          </span>
        )}
      </Link>
    </li>
  );
}
