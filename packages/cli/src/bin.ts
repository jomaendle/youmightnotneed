#!/usr/bin/env node
/**
 * npx youmightnotneed
 *
 * Reads a package.json, runs the catalog's detect(), prints a report. All the
 * I/O lives here; the rendering and the detection are both pure.
 */
import { readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  analyze,
  BASELINE_DATA_DATE,
  type PackageJsonLike,
  packageSizes,
  type Report,
  renderRuleMarkdown,
  rulesById,
  splitSince,
  summarize,
  WEB_FEATURES_VERSION,
} from "@jomae/catalog";
import { createPalette } from "./colors.ts";
import { renderJson, renderReport, type SinceView } from "./render.ts";

const HELP = `
youmightnotneed  ·  is it CSS yet?

Finds the CSS, HTML, or Web API that replaces your JavaScript dependencies.

Usage
  npx youmightnotneed [path] [options]

  path            A package.json, or a directory containing one.
                  Defaults to the nearest package.json from the current
                  directory upwards.

Options
  -p, --package   Check one npm package by name instead of reading a
                  package.json. Use it before you install something.
  -r, --rule      Print one rule in full by its id, including the conditions
                  and the shapes people hand-roll instead. Use it when you are
                  holding code rather than a package name.
  -v, --verbose   Print every condition under which the dependency is still
                  the right call. Recommended before you change anything.
      --since     Show only the findings whose native replacement reached its
                  current Baseline status on or after a YYYY-MM-DD date. Put
                  the date in a package.json script and bump it when you read
                  the report, and each run covers the platform's moves since
                  the last one.
      --json      Machine-readable output.
      --no-color  Disable colour. Also respects the NO_COLOR variable.
  -h, --help      Show this.
      --version   Print the version.

Notes
  A dependency in package.json is not proof of what it is used for, so every
  finding is a "this may apply", not an instruction. Read the conditions.
  npx youmightnotneed works with or without an install. The bare
  youmightnotneed command only works after a global install.
`;

export interface Args {
  path: string | undefined;
  /** A single npm package to check, instead of reading a package.json. */
  package: string | undefined;
  /**
   * A rule id to print in full, for when you are holding code rather than a
   * package name. This is the offline route for a hand-rolled shape: there is
   * no package to look up, so --package cannot answer it.
   */
  rule: string | undefined;
  /**
   * A YYYY-MM-DD date. Narrows the report to rules whose native replacement
   * reached its current Baseline status on or after it.
   */
  since: string | undefined;
  verbose: boolean;
  json: boolean;
  color: boolean;
  help: boolean;
  version: boolean;
}

/**
 * Reads a flag that takes a value, in both the `--flag value` and
 * `--flag=value` spellings. Returns how many argv entries it consumed, or 0
 * when this argument is not that flag.
 */
function readValueFlag(
  argv: readonly string[],
  index: number,
  spec: { long: string; short?: string; noun: string; example: string },
): { value: string; consumed: number } | null {
  const arg = argv[index] as string;
  const prefix = `${spec.long}=`;

  const attached = arg.startsWith(prefix);
  if (!(attached || arg === spec.short || arg === spec.long)) return null;

  // Both spellings go through one check, or --package= and --package=-v slip
  // past it and the run reports on the empty string instead of erroring.
  const value = attached ? arg.slice(prefix.length) : argv[index + 1];
  if (value === undefined || value === "" || value.startsWith("-")) {
    console.error(
      `${spec.long} needs a ${spec.noun}, for example: ${spec.example}`,
    );
    process.exit(2);
  }
  return { value, consumed: attached ? 1 : 2 };
}

/**
 * Prints one rule in full, for `--rule <id>`.
 *
 * The route for someone holding code rather than a package name: a hand-rolled
 * focus trap has no dependency to look up, so --package cannot answer it and
 * the id is the only handle there is.
 */
function printRule(id: string): void {
  const rule = rulesById.get(id);
  if (!rule) {
    console.error(`No rule with id "${id}".`);
    console.error(
      "Run without --rule to scan a package.json, or see https://youmightnotneed.dev/rules",
    );
    process.exit(1);
  }
  console.info(renderRuleMarkdown(rule));
}

/**
 * Accepts only a real YYYY-MM-DD calendar date.
 *
 * Guessing is the thing to avoid here. `--since 2026` could mean the start of
 * the year and `--since yesterday` could mean anything, and a report built on
 * a guessed date is worse than one that refused to run, because nothing in
 * the output says which date it used.
 */
function readDate(value: string, flag: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(value);
  if (parts) {
    // Round-tripping through Date rejects a well-formed impossible date such
    // as 2026-02-30, which the pattern alone accepts. UTC so the answer does
    // not change with the machine's timezone.
    const parsed = new Date(`${value}T00:00:00Z`);
    if (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().startsWith(value)
    ) {
      return value;
    }
  }
  console.error(
    `${flag} needs a YYYY-MM-DD date, for example: ${flag} 2026-03-01`,
  );
  console.error(`Received: ${value}`);
  process.exit(2);
}

/**
 * Handles a bare positional argument: an unknown flag, or the scan path.
 *
 * A second path used to silently overwrite the first, so the reader asked to
 * scan one project, got a different one, and the exit code said it worked.
 * That is the same silent-conflict shape ruleConflict() below refuses for
 * --rule, applied to the one case parseArgs handles inline rather than via
 * a flag.
 */
function readPositional(args: Args, arg: string): void {
  if (arg.startsWith("-")) {
    console.error(`Unknown option: ${arg}`);
    console.error("Run with --help to see the available options.");
    process.exit(2);
  }
  if (args.path !== undefined) {
    console.error(`Pass one path, not several: ${args.path} and ${arg}`);
    process.exit(2);
  }
  args.path = arg;
}

export function parseArgs(argv: readonly string[]): Args {
  const args: Args = {
    path: undefined,
    package: undefined,
    rule: undefined,
    since: undefined,
    verbose: false,
    json: false,
    color: !process.env.NO_COLOR,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] as string;

    const pkgFlag = readValueFlag(argv, i, {
      long: "--package",
      short: "-p",
      noun: "package name",
      example: "--package swiper",
    });
    if (pkgFlag) {
      args.package = pkgFlag.value;
      i += pkgFlag.consumed - 1;
      continue;
    }

    const ruleFlag = readValueFlag(argv, i, {
      long: "--rule",
      short: "-r",
      noun: "rule id",
      example: "--rule inert",
    });
    if (ruleFlag) {
      args.rule = ruleFlag.value;
      i += ruleFlag.consumed - 1;
      continue;
    }

    const sinceFlag = readValueFlag(argv, i, {
      long: "--since",
      noun: "date",
      example: "--since 2026-03-01",
    });
    if (sinceFlag) {
      args.since = readDate(sinceFlag.value, "--since");
      i += sinceFlag.consumed - 1;
      continue;
    }

    switch (arg) {
      case "-v":
      case "--verbose":
        args.verbose = true;
        break;
      case "--json":
        args.json = true;
        break;
      case "--no-color":
        args.color = false;
        break;
      case "-h":
      case "--help":
        args.help = true;
        break;
      case "--version":
        args.version = true;
        break;
      default:
        readPositional(args, arg);
        break;
    }
  }

  return args;
}

/** Walks up from a directory looking for a package.json. */
export function findPackageJson(start: string): string | null {
  let dir = resolve(start);
  for (let depth = 0; depth < 40; depth += 1) {
    const candidate = join(dir, "package.json");
    try {
      readFileSync(candidate, "utf8");
      return candidate;
    } catch {
      const parent = dirname(dir);
      if (parent === dir) return null;
      dir = parent;
    }
  }
  return null;
}

export function resolveTarget(input: string | undefined): string {
  if (!input) {
    const found = findPackageJson(process.cwd());
    if (!found) {
      console.error(
        "No package.json found here or in any parent directory.\nPass a path: npx youmightnotneed ./path/to/package.json",
      );
      process.exit(1);
    }
    return found;
  }

  const target = resolve(input);
  if (basename(target) === "package.json") return target;

  // A file path under any other name: read it directly rather than assuming
  // it must be a directory. Covers a renamed manifest, or one written by
  // another tool.
  try {
    readFileSync(target, "utf8");
    return target;
  } catch {
    // Not a readable file. Fall through and try it as a directory.
  }

  const inDir = join(target, "package.json");
  try {
    readFileSync(inDir, "utf8");
    return inDir;
  } catch {
    console.error(`No package.json at ${target}`);
    process.exit(1);
  }
}

/**
 * Lockfiles that are not JSON, so the parse fails before the lockfileVersion
 * check below can recognise them. Without this, pointing at pnpm-lock.yaml
 * reports "not valid JSON", which is true and tells the reader nothing about
 * what they did wrong.
 */
const LOCKFILE_NAMES = new Set([
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "npm-shrinkwrap.json",
  "package-lock.json",
]);

function readPackageJson(file: string): PackageJsonLike {
  if (LOCKFILE_NAMES.has(basename(file))) {
    console.error(
      `${file} is a lockfile, not a package.json. Point at the manifest instead.`,
    );
    process.exit(1);
  }

  let raw: string;
  try {
    raw = readFileSync(file, "utf8");
  } catch {
    console.error(`Could not read ${file}`);
    process.exit(1);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.error(`${file} is not valid JSON.`);
    process.exit(1);
  }

  // typeof [] is "object", so an array would otherwise pass and produce a
  // confident "nothing found" for a file that is not a manifest at all.
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    console.error(`${file} is valid JSON but not a package.json object.`);
    process.exit(1);
  }

  const record = parsed as Record<string, unknown>;

  // A lockfile's top-level `dependencies` is the whole transitive tree, so
  // reading one would report hundreds of packages nothing here depends on
  // directly, dev-only entries included.
  if ("lockfileVersion" in record) {
    console.error(
      `${file} is a lockfile, not a package.json. Point at the manifest instead.`,
    );
    process.exit(1);
  }

  // `name` is whatever the file says. Anything but a string would render as
  // "[object Object]" in the report header.
  if (typeof record.name !== "string") delete record.name;

  return record as PackageJsonLike;
}

function readOwnVersion(): string {
  try {
    const pkg = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { version?: string };
    return pkg.version ?? "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * What --rule was combined with, or null when it was used on its own.
 *
 * --rule prints one rule and reads no project, so anything selecting a project
 * is a contradiction rather than something to quietly drop. Silently winning
 * is the bad outcome: the reader asked for two things, got one, and the exit
 * code said it worked.
 */
function ruleConflict(args: Args): string | null {
  // --version before the others because runDirectMode answers it first, so
  // without this the run prints a version and exits 0 while quietly dropping
  // the rule that was asked for. --help is deliberately not here: winning
  // over everything is what --help is for.
  if (args.version) return "--version";
  if (args.package !== undefined) return "--package";
  if (args.path !== undefined) return "a path";
  if (args.json) return "--json";
  // --since narrows a report and --rule produces none, so combining them asks
  // for a filter over nothing.
  if (args.since !== undefined) return "--since";
  return null;
}

/**
 * The modes that print one thing and stop, rather than scanning anything.
 * Returns true when one of them handled the run.
 */
function runDirectMode(args: Args): boolean {
  if (args.help) {
    console.info(HELP);
    return true;
  }

  if (args.rule !== undefined) {
    const conflict = ruleConflict(args);
    if (conflict !== null) {
      console.error(
        `--rule prints one rule and reads no project, so it cannot be combined with ${conflict}.`,
      );
      process.exit(2);
    }
    printRule(args.rule);
    return true;
  }

  if (args.version) {
    console.info(readOwnVersion());
    return true;
  }

  return false;
}

/**
 * Applies --since, or passes the report through untouched when it is absent.
 *
 * The filter narrows rather than annotates, and the headline is recomputed
 * from what survives: leaving the full total above a filtered list would
 * attribute kilobytes to findings the reader can no longer see.
 */
function narrow(
  full: Report,
  since: string | undefined,
): { report: Report; sinceView: SinceView | undefined } {
  if (since === undefined) return { report: full, sinceView: undefined };
  const window = splitSince(full.findings, since);
  return {
    report: { findings: window.since, summary: summarize(window.since) },
    sinceView: {
      date: since,
      earlier: window.earlier.length,
      undated: window.undated.length,
    },
  };
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));

  // Never process.exit(0) after writing: stdout to a pipe is asynchronous in
  // Node, and exiting discards whatever is still buffered. That silently
  // truncated --json past the 64 KiB pipe buffer. Returning lets Node flush
  // and exit 0 on its own.
  if (runDirectMode(args)) return;

  if (args.package !== undefined && args.path !== undefined) {
    console.error(
      "--package checks one name and ignores a path. Pass one or the other.",
    );
    process.exit(2);
  }

  // --package builds a one-entry dependency map so a single lookup goes
  // through exactly the same detect() and renderers as a whole project.
  const single = args.package;
  const target = single === undefined ? resolveTarget(args.path) : null;
  const pkg: PackageJsonLike =
    single === undefined
      ? readPackageJson(target as string)
      : { name: single, dependencies: { [single]: "*" } };
  const full = analyze(pkg);
  const provenance = {
    baselineOn: BASELINE_DATA_DATE,
    webFeaturesVersion: WEB_FEATURES_VERSION,
    sizesOn: packageSizes.fetchedOn,
  };

  const { report, sinceView } = narrow(full, args.since);

  if (args.json) {
    console.info(renderJson(report, provenance, sinceView));
  } else {
    const useColor = args.color && process.stdout.isTTY === true;
    console.info(
      renderReport(report, {
        palette: createPalette(useColor),
        subject: single === undefined ? "project" : "package",
        projectName: single ?? pkg.name ?? basename(dirname(target as string)),
        provenance,
        verbose: args.verbose,
        since: sinceView,
      }),
    );
  }

  // The report is informational, so a clean run always exits 0, which is what
  // returning gives us. See the note above on why this is not process.exit(0).
}

// Only run as a side effect when this file is the process entry point, not
// when a test imports it to exercise resolveTarget() or findPackageJson().
// import.meta.url is a properly percent-encoded file:// URL, so argv[1] is
// resolved through realpathSync (npm/npx invoke through a node_modules/.bin
// symlink) and converted with pathToFileURL rather than plain string
// concatenation, or a path containing a space never matches. A missing
// argv[1] target (a broken symlink) means this isn't the entry point either,
// not an uncaught crash.
function isEntryPoint(): boolean {
  const argv1 = process.argv[1];
  if (argv1 === undefined) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(argv1)).href;
  } catch {
    return false;
  }
}

if (isEntryPoint()) main();
