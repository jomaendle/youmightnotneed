/**
 * Snapshots minified-and-gzipped bundle sizes for every package the catalog
 * claims it can replace.
 *
 * Sizes are never fetched at request time. This writes a committed snapshot
 * with the date it was taken, so a report can say where its numbers came from
 * and how old they are.
 *
 * Numbers come from bundlephobia. When it will not answer for a package that
 * has no size yet, `--missing` builds the package here instead and marks the
 * entry, so a new rule does not wait on a third party. A full run rebuilds
 * the marked entries bundlephobia still refuses.
 *
 * Existing entries survive a failed fetch, so one flaky request cannot quietly
 * erase the data. Packages that fail are reported at the end.
 *
 * Run: pnpm refresh:sizes
 */
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rules } from "../packages/catalog/src/rules/index.ts";
import { measureLocally } from "./measure-locally.ts";
import { UNSIZEABLE } from "./unsizeable.ts";

/**
 * This script writes committed snapshots at module scope. Importing it would
 * regenerate them as a side effect, which is exactly how a gate that imports a
 * refresh script would end up repairing the drift it exists to detect. Fail
 * loudly instead: a caller that needs the data should export a function from
 * here, the way build-skill.ts and refresh-support.ts do.
 */
if (
  import.meta.url !== pathToFileURL(realpathSync(process.argv[1] ?? "")).href
) {
  throw new Error(
    "refresh-sizes.ts writes files and must be run, not imported. Export a function instead.",
  );
}

const here = dirname(fileURLToPath(import.meta.url));
const outFile = join(here, "../packages/catalog/src/generated/sizes.ts");

const API = "https://bundlephobia.com/api/size";
const USER_AGENT =
  "youmightnotneed/refresh-sizes (+https://github.com/jomaendle/youmightnotneed)";

/**
 * `--missing` measures only packages that have no size yet, for a new rule.
 * The full run asks for every package, bundlephobia rate-limits that, and one
 * fall-back discards the lot, new measurements included. Existing entries and
 * their date are left alone here, so nothing old is stamped as fresh.
 */
const onlyMissing = process.argv.includes("--missing");

// A handful of packages can afford to go one at a time and wait out a rate
// limit. Hundreds cannot.
const CONCURRENCY = onlyMissing ? 1 : 3;
const DELAY_MS = onlyMissing ? 5000 : 350;
const ATTEMPTS = onlyMissing ? 6 : 4;
const MAX_WAIT_MS = 60_000;

interface SizeEntry {
  gzip: number;
  raw: number;
  version: string;
  measured?: "local";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Reads the previous snapshot so a failed fetch keeps its old value.
 *
 * An unreadable file is fatal rather than an empty object. Returning `{}`
 * looks harmless and is not: with no previous values nothing can fall back,
 * so the guard below sees a clean run, and a single successful fetch is
 * enough to write a one-package snapshot stamped today over three hundred
 * committed sizes. A missing file is different and genuinely fine, because
 * there is nothing to lose.
 */
function readExisting(): {
  fetchedOn: string;
  sizes: Record<string, SizeEntry>;
} {
  if (!existsSync(outFile)) {
    return { fetchedOn: new Date().toISOString().slice(0, 10), sizes: {} };
  }
  const source = readFileSync(outFile, "utf8");
  const start = source.indexOf("{", source.indexOf("packageSizes"));
  const end = source.lastIndexOf("}");
  try {
    if (start === -1) throw new Error("no packageSizes object found");
    const parsed = JSON.parse(source.slice(start, end + 1)) as {
      fetchedOn?: string;
      sizes?: Record<string, SizeEntry>;
    };
    if (!parsed.sizes) throw new Error("no sizes map in packageSizes");
    if (!parsed.fetchedOn) throw new Error("no fetchedOn in packageSizes");
    return { fetchedOn: parsed.fetchedOn, sizes: parsed.sizes };
  } catch (error) {
    console.error(
      `\nCould not read the committed snapshot at ${outFile}: ${error instanceof Error ? error.message : error}.`,
    );
    console.error(
      "Refusing to run: with no previous values every fetch failure looks like a clean result, and this would overwrite the file with whatever happened to succeed.",
    );
    process.exit(1);
  }
}

/** Why the last attempt for a package failed, for the summary. */
const reasons = new Map<string, string>();

/** `retryInMs` is absent when asking again is pointless. */
type Attempt = { entry: SizeEntry } | { reason: string; retryInMs?: number };

/** One request. Decides what the answer means, and leaves waiting to the caller. */
async function requestSize(pkg: string, backoff: number): Promise<Attempt> {
  const res = await fetch(`${API}?package=${encodeURIComponent(pkg)}`, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (res.status === 429) {
    const asked = Number(res.headers.get("retry-after")) * 1000 || 0;
    const reason = `rate limited, asked to wait ${asked / 1000}s`;
    // Longer than this run is willing to wait, so do not ask again early.
    if (asked > MAX_WAIT_MS) return { reason };
    return { reason, retryInMs: Math.max(asked, 2 * backoff) };
  }
  if (!res.ok) return { reason: `HTTP ${res.status}` };
  const json = (await res.json()) as Partial<{
    gzip: number;
    size: number;
    version: string;
  }>;
  if (typeof json.gzip !== "number") {
    return { reason: "no gzip size in the response" };
  }
  const { gzip, size: raw = gzip, version = "unknown" } = json;
  return { entry: { gzip, raw, version } };
}

async function fetchSize(pkg: string): Promise<SizeEntry | null> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const backoff = 1000 * 2 ** attempt;
    const result = await requestSize(pkg, backoff).catch(
      (error: unknown): Attempt => ({
        reason: error instanceof Error ? error.message : String(error),
        retryInMs: backoff,
      }),
    );
    if ("entry" in result) return result.entry;
    reasons.set(pkg, result.reason);
    if (result.retryInMs === undefined) return null;
    await sleep(result.retryInMs);
  }
  return null;
}

/** Builds the package here. Null when that fails too, with both reasons kept. */
async function buildSize(pkg: string): Promise<SizeEntry | null> {
  const refused = reasons.get(pkg) ?? "no answer";
  try {
    const entry = await measureLocally(pkg);
    builtHere.push(`${pkg} (bundlephobia: ${refused})`);
    return entry;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    reasons.set(
      pkg,
      `bundlephobia: ${refused}, local build: ${message.split("\n")[0]}`,
    );
    return null;
  }
}

/** Measured by a local build in this run, for the summary. */
const builtHere: string[] = [];

const claimed = [...new Set(rules.flatMap((r) => r.replaces))].sort();
const { fetchedOn: existingDate, sizes: existing } = readExisting();

const packages = onlyMissing
  ? claimed.filter((pkg) => !(existing[pkg] || UNSIZEABLE.has(pkg)))
  : claimed;
if (onlyMissing && packages.length === 0) {
  console.info("Every claimed package already has a size.");
  process.exit(0);
}
const sizes: Record<string, SizeEntry> = onlyMissing ? { ...existing } : {};
const failed: string[] = [];
/**
 * Claimed packages that had a size and could not fetch one now, so their old
 * value was carried forward. This, not the shape of `sizes`, is the signal a
 * run should not be committed: every one of these is already written into
 * `sizes` from `existing`, which is exactly why looking at `sizes` cannot
 * find them.
 */
const fellBack: string[] = [];

console.info(`Fetching sizes for ${packages.length} packages...`);

for (let i = 0; i < packages.length; i += CONCURRENCY) {
  const batch = packages.slice(i, i + CONCURRENCY);
  const results = await Promise.all(
    batch.map(async (pkg) => {
      const fetched = await fetchSize(pkg);
      // A full run stamps today's date, so an entry that was built here last
      // time is built again, not carried forward under a date it never had.
      const mayBuild = onlyMissing || existing[pkg]?.measured === "local";
      return [
        pkg,
        fetched ?? (mayBuild ? await buildSize(pkg) : null),
      ] as const;
    }),
  );
  for (const [pkg, entry] of results) {
    const previous = existing[pkg];
    if (entry) {
      sizes[pkg] = entry;
    } else if (previous) {
      sizes[pkg] = previous;
      // A package known to be unbuildable keeps its old number without
      // tripping the guard. Otherwise the first time a sized package joins
      // UNSIZEABLE, every later refresh bails and the snapshot freezes.
      // The same goes for one that bundlephobia refuses and that no longer
      // builds here.
      if (!(UNSIZEABLE.has(pkg) || previous.measured)) fellBack.push(pkg);
      failed.push(`${pkg} (kept previous value)`);
    } else {
      failed.push(`${pkg} (${reasons.get(pkg) ?? "unknown reason"})`);
    }
  }
  process.stdout.write(
    `\r  ${Math.min(i + CONCURRENCY, packages.length)}/${packages.length}`,
  );
  await sleep(DELAY_MS);
}
process.stdout.write("\n");

// A run where every fetch failed is indistinguishable from a clean no-change
// run once the file is rewritten: the old values are copied forward and
// fetchedOn is stamped today, which clears the staleness warning that should
// have fired. Bail instead, so the committed snapshot keeps its real date.
const fetched = packages.length - failed.length;
if (fetched === 0 && packages.length > 0) {
  console.error(
    `\nEvery one of the ${packages.length} fetches failed. Leaving the committed snapshot alone.`,
  );
  process.exit(1);
}

// Bailing only on 0-of-N missed the shape a rate-limited bundlephobia actually
// produces: 1-of-N succeeds, the other 122 fall back to their old values, and
// the file is stamped fresh anyway. A package that had a size and no longer
// fetches one is the signal that this run should not be committed.
// This used to read `Object.keys(existing).filter((pkg) => !sizes[pkg])`,
// which had two problems. It counted packages dropped from a rule's
// `replaces`, so removing a rule blocked every later refresh. And narrowing
// it to still-claimed packages made it match nothing at all: a claimed
// package that fails to fetch has its old value copied into `sizes` four
// lines above, so `!sizes[pkg]` can never be true for one. `fellBack` is the
// same question asked where the answer survives.
if (fellBack.length > 0) {
  console.error(
    `\n${fellBack.length} package(s) had a size and no longer fetch one: ${fellBack.slice(0, 5).join(", ")}. Leaving the committed snapshot alone.`,
  );
  process.exit(1);
}

// Belt and braces: never write an empty map. If the previous file failed to
// parse and the network is also down, this is the path that would erase it.
if (Object.keys(sizes).length === 0) {
  console.error("\nNo sizes to write. Leaving the committed snapshot alone.");
  process.exit(1);
}

const ordered: Record<string, SizeEntry> = {};
for (const key of Object.keys(sizes).sort()) {
  const value = sizes[key];
  if (value) ordered[key] = value;
}

// The oldest measurement decides the date, so a partial run keeps the old one.
const fetchedOn = onlyMissing
  ? existingDate
  : new Date().toISOString().slice(0, 10);

writeFileSync(
  outFile,
  `// Generated by scripts/refresh-sizes.ts. Do not edit by hand.
// Run \`pnpm refresh:sizes\` to update.

/** Minified and gzipped size of a package's main entry point. */
export interface PackageSize {
  /** Bytes, minified and gzipped. */
  gzip: number;
  /** Bytes, minified only. */
  raw: number;
  /** The version measured. */
  version: string;
  /** Set when bundlephobia gave no answer and a local build was measured. */
  measured?: "local";
}

export interface SizeSnapshot {
  /** Date these sizes were fetched, YYYY-MM-DD. */
  fetchedOn: string;
  /** Where the numbers came from, shown in the UI for provenance. */
  source: string;
  sizes: Record<string, PackageSize>;
}

export const packageSizes: SizeSnapshot = ${JSON.stringify(
    { fetchedOn, source: "bundlephobia.com", sizes: ordered },
    null,
    2,
  )};
`,
  "utf8",
);

console.info(`Wrote ${Object.keys(ordered).length} package sizes.`);
if (builtHere.length > 0) {
  console.info(`\nBuilt here instead, ${builtHere.length} package(s):`);
  for (const name of builtHere) console.info(`  ${name}`);
}
if (failed.length > 0) {
  console.warn(`\nNo size for ${failed.length} package(s):`);
  for (const name of failed) console.warn(`  ${name}`);
  console.warn(
    "\nCheck these names exist on npm. A typo in `replaces` means the rule can never match.",
  );
}
