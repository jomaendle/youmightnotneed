/**
 * Fails CI when a support claim has gone stale.
 *
 * Browser support moves monthly and a hardcoded or hand-verified claim will
 * eventually be wrong in public. This script is the backstop:
 *
 *    1. Any rule with a `manualBaseline` older than 90 days is an error.
 *    2. A rule whose featureIds are missing from the snapshot is an error.
 *    3. A feature ID the website itself renders, missing from the snapshot,
 *       is an error: /native would badge it "Unverified".
 *    4. A package in `replaces` with no size measurement is an error, since a
 *       typo there contributes 0 to the headline kilobytes and says nothing.
 *    5. A rule pointing at a modern-web-guidance guide that no longer exists
 *       upstream is an error, so a report never links to a dead guide.
 *    6. A browser version cited in rule prose that no longer matches the
 *       source data is an error. No version is ever written by hand.
 *    7. The agent skill's generated catalog reference differing by one byte
 *       from a fresh render is an error, so the skill can never describe a
 *       catalog that moved on.
 *    8. The skill's hand-written SKILL.md restating a count that the generated
 *       reference already carries is an error, because it goes stale silently.
 *    9. A snapshot older than its warning age, or generated from an older
 *       web-features than the one installed, is a warning telling you to run
 *       the refresh. A version mismatch is an error.
 *   10. A Baseline history snapshot whose last entry does not describe the
 *       current catalog is a warning: the homepage prints live rule counts
 *       beside percentages taken from it.
 *
 *   11. A changeset naming both an ignored package and a released one is an
 *       error: changesets rejects the mix and the Release workflow fails on
 *       main rather than on the PR that caused it.
 *
 * Run: pnpm check:freshness
 */
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { NATIVE_FEATURE_IDS } from "../apps/web/lib/native-usage.ts";
import { resolveBaseline } from "../packages/catalog/src/baseline.ts";
import { baselineSnapshot } from "../packages/catalog/src/generated/baseline.ts";
import { baselineHistory } from "../packages/catalog/src/generated/baseline-history.ts";
import { guideSnapshot } from "../packages/catalog/src/generated/guides.ts";
import { lintRuleSnapshot } from "../packages/catalog/src/generated/lint-rules.ts";
import { packageSizes } from "../packages/catalog/src/generated/sizes.ts";
import { supportClaims } from "../packages/catalog/src/generated/support-claims.ts";
import { rules } from "../packages/catalog/src/rules/index.ts";
import { renderCatalogReference, SKILL_CATALOG_FILE } from "./build-skill.ts";
import {
  ARCHIVE_FILE,
  buildSkillArchive,
  buildSkillIndex,
  INDEX_FILE,
} from "./refresh-skill-archive.ts";
import { resolveAllClaims, sourceVersions } from "./refresh-support.ts";
import { UNSIZEABLE } from "./unsizeable.ts";

const MANUAL_BASELINE_MAX_AGE_DAYS = 90;
const SNAPSHOT_WARN_AGE_DAYS = 45;
const SIZES_WARN_AGE_DAYS = 120;
const GUIDES_WARN_AGE_DAYS = 90;
const LINT_RULES_WARN_AGE_DAYS = 90;

const require = createRequire(import.meta.url);
const errors: string[] = [];
const warnings: string[] = [];

function daysSince(isoDate: string): number {
  const then = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(then)) return Number.POSITIVE_INFINITY;
  return Math.floor((Date.now() - then) / 86_400_000);
}

/** A date in the future makes every `age > limit` test below unreachable. */
function isInTheFuture(isoDate: string): boolean {
  return daysSince(isoDate) < 0;
}

// 1. Hand-verified claims expire.
for (const rule of rules) {
  const manual = rule.manualBaseline;
  if (!manual) continue;
  const age = daysSince(manual.verifiedOn);
  if (isInTheFuture(manual.verifiedOn)) {
    errors.push(
      `Rule "${rule.id}" has a manualBaseline verified on ${manual.verifiedOn}, which is in the future. That date can never expire, so the claim would never be re-checked.`,
    );
  } else if (age > MANUAL_BASELINE_MAX_AGE_DAYS) {
    errors.push(
      `Rule "${rule.id}" has a manualBaseline verified ${age} days ago (limit is ${MANUAL_BASELINE_MAX_AGE_DAYS}). Re-check the support and update verifiedOn, or move it onto a web-features ID.`,
    );
  }
}

// 2. Every referenced feature must be in the snapshot.
for (const rule of rules) {
  for (const id of rule.featureIds) {
    if (!Object.hasOwn(baselineSnapshot.features, id)) {
      errors.push(
        `Rule "${rule.id}" references web-features ID "${id}", which is not in the snapshot. Run \`pnpm refresh:baseline\`.`,
      );
    }
  }
}

// 3. Features the site itself uses must resolve, or /native claims a feature
// is widely available while its badge reads "Unverified".
for (const id of NATIVE_FEATURE_IDS) {
  if (!Object.hasOwn(baselineSnapshot.features, id)) {
    errors.push(
      `The site uses web-features ID "${id}" but it is not in the snapshot. Run \`pnpm refresh:baseline\`.`,
    );
  }
}

// 4. Every claimed package needs a measurement, or a typo in `replaces` just
// contributes 0 to the headline kilobytes and nothing ever says so.

for (const rule of rules) {
  for (const pkg of rule.replaces) {
    if (Object.hasOwn(packageSizes.sizes, pkg) || UNSIZEABLE.has(pkg)) continue;
    errors.push(
      `Rule "${rule.id}" claims "${pkg}", which has no size measurement. Run \`pnpm refresh:sizes\`; if the name is right and bundlephobia simply cannot build it, add it to UNSIZEABLE in scripts/unsizeable.ts.`,
    );
  }
}

// 4b. A changeset may not mix an ignored package with a released one.
// changesets refuses those outright, so the whole Release workflow fails on
// push to main, long after the PR that introduced it went green. apps/web is
// unversioned and deploys through Vercel, so naming it in a changeset buys
// nothing and costs the release.
const changesetDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "../.changeset",
);
const ignored: string[] =
  JSON.parse(readFileSync(join(changesetDir, "config.json"), "utf8")).ignore ??
  [];
for (const file of readdirSync(changesetDir)) {
  if (!file.endsWith(".md") || file === "README.md") continue;
  const front = /^---\n([\s\S]*?)\n---/.exec(
    readFileSync(join(changesetDir, file), "utf8"),
  )?.[1];
  if (!front) continue;
  const named = [...front.matchAll(/^"([^"]+)":/gm)].map((m) => m[1] as string);
  const blocked = named.filter((name) => ignored.includes(name));
  if (blocked.length > 0 && blocked.length < named.length) {
    errors.push(
      `Changeset ".changeset/${file}" names both ignored (${blocked.join(", ")}) and released packages. changesets rejects that and the Release workflow fails on main. Drop the ignored entries.`,
    );
  }
}

// 5. Guide references must still exist upstream.
for (const rule of rules) {
  for (const id of rule.guides ?? []) {
    if (!Object.hasOwn(guideSnapshot.guides, id)) {
      errors.push(
        `Rule "${rule.id}" points at modern-web-guidance guide "${id}", which is not in the snapshot. Run \`pnpm refresh:guides\`, and drop or repoint the reference if it was renamed upstream.`,
      );
    }
  }
}

// 5b. Lint rule references must still exist upstream, same reasoning as the
// guides above: a rule renamed in a linter release would otherwise ship as a
// dead link on the site and as advice that silently does nothing in CI.
for (const rule of rules) {
  const name = rule.lintRule;
  if (name === undefined) continue;
  const [prefix = "", ruleName = ""] = name.split("/");
  const source = lintRuleSnapshot.sources.find((s) => s.prefix === prefix);
  if (!source) {
    errors.push(
      `Rule "${rule.id}" names lint rule "${name}", but "${prefix}" is not a linter the snapshot tracks. Add it to SOURCES in scripts/refresh-lint-rules.ts, or drop the reference.`,
    );
    continue;
  }
  if (!source.rules.includes(ruleName)) {
    errors.push(
      `Rule "${rule.id}" names lint rule "${name}", which ${source.package}@${source.version} does not publish. Run \`pnpm refresh:lint-rules\`, and drop or repoint the reference if it was renamed upstream.`,
    );
  }
}

// 6. Every browser version the prose cites must still match the source data.
// This is the gate that makes "never guess a version" real: the snapshot is
// re-derived from web-features and BCD and compared, so a hand-edited number
// cannot survive, and a version that moved upstream fails until it is
// regenerated.
const { claims: freshClaims, failures: claimFailures } = resolveAllClaims();
for (const failure of claimFailures) {
  errors.push(`Support claim does not resolve. ${failure}`);
}

const committedClaims = supportClaims.claims;
for (const [token, version] of Object.entries(freshClaims)) {
  const committed = committedClaims[token];
  if (committed === undefined) {
    errors.push(
      `Rule prose cites {{${token}}} but the snapshot has no entry for it. Run \`pnpm refresh:support\`.`,
    );
  } else if (committed !== version) {
    errors.push(
      `{{${token}}} is committed as "${committed}" but the source data says "${version}". Run \`pnpm refresh:support\` and read the diff.`,
    );
  }
}
for (const token of Object.keys(committedClaims)) {
  if (!(token in freshClaims)) {
    errors.push(
      `The snapshot carries {{${token}}}, which no rule cites any more. Run \`pnpm refresh:support\`.`,
    );
  }
}

// The newest history entry is recomputable from the current catalog, so
// recompute it. Only `month` and `ruleCount` were compared before, leaving the
// tally the homepage chart draws from unverified.
const newest = baselineHistory.entries.at(-1);
if (newest) {
  const recomputed = { widely: 0, newly: 0, limited: 0, unknown: 0 };
  for (const rule of rules) recomputed[resolveBaseline(rule).status] += 1;

  for (const tier of ["widely", "newly", "limited", "unknown"] as const) {
    if (newest.tally[tier] !== recomputed[tier]) {
      errors.push(
        `The newest Baseline history entry says ${newest.tally[tier]} ${tier} rules but the catalog has ${recomputed[tier]}. Run \`pnpm refresh:baseline\`.`,
      );
    }
  }
}

const sources = sourceVersions();
const claimsAge = daysSince(supportClaims.generatedOn);
if (claimsAge > SNAPSHOT_WARN_AGE_DAYS) {
  warnings.push(
    `Support claims were resolved ${claimsAge} days ago (${supportClaims.generatedOn}). Run \`pnpm refresh:support\`.`,
  );
}

if (supportClaims.webFeaturesVersion !== baselineSnapshot.webFeaturesVersion) {
  errors.push(
    `Support claims came from web-features@${supportClaims.webFeaturesVersion} but the Baseline snapshot is from @${baselineSnapshot.webFeaturesVersion}. Run \`pnpm refresh:support\`.`,
  );
}

if (supportClaims.bcdVersion !== sources.bcdVersion) {
  errors.push(
    `Support claims came from browser-compat-data@${supportClaims.bcdVersion} but @${sources.bcdVersion} is installed. Run \`pnpm refresh:support\`.`,
  );
}

// 7. The skill's generated catalog reference must match the catalog exactly.
// Comparing against a fresh render, rather than grepping for rule ids, is what
// catches an edited `when` line or a moved support tier.
try {
  const committed = readFileSync(SKILL_CATALOG_FILE, "utf8");
  if (committed !== renderCatalogReference()) {
    errors.push(
      "skills/youmightnotneed/references/catalog.md does not match the rules. Run `pnpm refresh:skill`.",
    );
  }
} catch {
  errors.push(
    "skills/youmightnotneed/references/catalog.md is missing. Run `pnpm refresh:skill`.",
  );
}

// 8. The hand-written part of the skill must not restate a generated number.
const skillDoc = join(
  dirname(fileURLToPath(import.meta.url)),
  "../skills/youmightnotneed/SKILL.md",
);
try {
  const doc = readFileSync(skillDoc, "utf8");
  const hardcoded = doc.match(/\b\d+\s+(?:rules|packages)\b/u);
  if (hardcoded) {
    errors.push(
      `skills/youmightnotneed/SKILL.md hardcodes "${hardcoded[0]}". Counts live in the generated references/catalog.md, or they go stale the next time a rule lands.`,
    );
  }
  // And a section it sends the agent to has to exist in the generated file.
  // SKILL.md tells an agent to grep the **By package** section for a
  // dependency name; renaming that heading in the generator would leave the
  // instruction pointing at nothing, and nothing else compares the two files.
  const referenced = [...doc.matchAll(/\*\*([^*]+)\*\* (?:section|table)/g)];
  const headings = new Set(
    [...renderCatalogReference().matchAll(/^## (.+)$/gm)].map(
      (match) => match[1],
    ),
  );
  for (const [, name] of referenced) {
    if (!headings.has(name as string)) {
      errors.push(
        `skills/youmightnotneed/SKILL.md sends the agent to a "${name}" section, which references/catalog.md does not have. Rename it back, or update SKILL.md.`,
      );
    }
  }
} catch {
  errors.push("skills/youmightnotneed/SKILL.md is missing.");
}

// 8b. The published skill archive and its discovery index must be what the
// skill directory produces now. The tars are compared after decompression, so
// a Node upgrade that changes zlib's output cannot flap this check. The index
// digest is compared against the committed archive's own bytes, because those
// are the bytes the site serves.
function readCommitted(path: string): Buffer | null {
  try {
    return readFileSync(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

const committedArchive = readCommitted(ARCHIVE_FILE);
const committedIndex = readCommitted(INDEX_FILE);
if (committedArchive === null || committedIndex === null) {
  errors.push(
    "The skill archive or its index.json is missing. Run `pnpm refresh:skill-archive`.",
  );
} else {
  if (!gunzipSync(committedArchive).equals(gunzipSync(buildSkillArchive()))) {
    errors.push(
      "apps/web/public/.well-known/agent-skills/youmightnotneed.tar.gz does not match skills/youmightnotneed. Run `pnpm refresh:skill-archive`.",
    );
  }
  if (committedIndex.toString("utf8") !== buildSkillIndex(committedArchive)) {
    errors.push(
      "apps/web/public/.well-known/agent-skills/index.json does not match the committed archive. Run `pnpm refresh:skill-archive`.",
    );
  }
}

// 9. Snapshot age is a warning. A version mismatch is not: it means the
// committed data and its source have actually diverged.
const snapshotAge = daysSince(baselineSnapshot.generatedOn);
if (snapshotAge > SNAPSHOT_WARN_AGE_DAYS) {
  warnings.push(
    `The Baseline snapshot is ${snapshotAge} days old (${baselineSnapshot.generatedOn}). Run \`pnpm refresh:baseline\`.`,
  );
}

const sizesAge = daysSince(packageSizes.fetchedOn);
if (sizesAge > SIZES_WARN_AGE_DAYS) {
  warnings.push(
    `Bundle sizes were fetched ${sizesAge} days ago (${packageSizes.fetchedOn}). Run \`pnpm refresh:sizes\`.`,
  );
}

function installedWebFeaturesVersion(): string | null {
  let dir = dirname(require.resolve("web-features"));
  for (let depth = 0; depth < 5; depth += 1) {
    try {
      const pkg = JSON.parse(
        readFileSync(join(dir, "package.json"), "utf8"),
      ) as {
        name?: string;
        version?: string;
      };
      if (pkg.name === "web-features" && pkg.version) return pkg.version;
    } catch {
      // Keep walking up.
    }
    dir = dirname(dir);
  }
  return null;
}

const guidesAge = daysSince(guideSnapshot.fetchedOn);
if (guidesAge > GUIDES_WARN_AGE_DAYS) {
  warnings.push(
    `The modern-web-guidance index was taken ${guidesAge} days ago (${guideSnapshot.fetchedOn}, v${guideSnapshot.version}). Run \`pnpm refresh:guides\`.`,
  );
}

const lintRulesAge = daysSince(lintRuleSnapshot.fetchedOn);
if (lintRulesAge > LINT_RULES_WARN_AGE_DAYS) {
  warnings.push(
    `The lint rule names were taken ${lintRulesAge} days ago (${lintRuleSnapshot.fetchedOn}). Run \`pnpm refresh:lint-rules\`.`,
  );
}

const installed = installedWebFeaturesVersion();
if (installed && installed !== baselineSnapshot.webFeaturesVersion) {
  // Nothing else compares the committed snapshot against web-features, so this
  // is the only signal that the two have diverged. A warning is invisible in a
  // green check.
  errors.push(
    `The snapshot came from web-features@${baselineSnapshot.webFeaturesVersion} but web-features@${installed} is installed. Run \`pnpm refresh:baseline\`.`,
  );
}

// 10. The history snapshot should track the current run, not a stale or
// hand-edited one.
const lastEntry = baselineHistory.entries.at(-1) ?? null;
const lastHistoryMonth = lastEntry?.month ?? null;
const currentMonth = baselineSnapshot.generatedOn.slice(0, 7);
if (lastHistoryMonth !== currentMonth) {
  warnings.push(
    `The history snapshot's last entry (${lastHistoryMonth ?? "none"}) does not match the current baseline snapshot month (${currentMonth}). Run \`pnpm refresh:baseline\`.`,
  );
}

// The month is too coarse on its own: add a rule in the same month as the
// last refresh and the check above stays quiet while the homepage prints
// live rule counts next to percentages taken from a snapshot that no longer
// describes the catalog. The entry stores its rule count for exactly this.
if (lastEntry && lastEntry.ruleCount !== rules.length) {
  warnings.push(
    `The history snapshot's last entry counts ${lastEntry.ruleCount} rules but the catalog has ${rules.length}. Run \`pnpm refresh:baseline\`.`,
  );
}

for (const warning of warnings) console.warn(`warning: ${warning}`);
for (const error of errors) console.error(`error: ${error}`);

if (errors.length > 0) {
  console.error(`\n${errors.length} freshness check(s) failed.`);
  process.exit(1);
}

console.info(
  `Freshness OK. Baseline data from ${baselineSnapshot.generatedOn} (web-features@${baselineSnapshot.webFeaturesVersion}), sizes from ${packageSizes.fetchedOn}. ${warnings.length} warning(s).`,
);
