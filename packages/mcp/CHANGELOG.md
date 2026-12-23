# youmightnotneed-mcp

## 0.5.2

### Patch Changes

- Updated dependencies [[`3b56ccd`](https://github.com/jomaendle/youmightnotneed/commit/3b56ccdd3ae4605f1f20a47bd237c5d6919c10d6)]:
  - @jomae/catalog@0.12.0

## 0.5.1

### Patch Changes

- [#63](https://github.com/jomaendle/youmightnotneed/pull/63) [`6b8f582`](https://github.com/jomaendle/youmightnotneed/commit/6b8f582b91dae11c02a0503f258fbe2ac67b4c11) Thanks [@jomaendle](https://github.com/jomaendle)! - Raise the minimum versions of `zod` and `@modelcontextprotocol/sdk` past their
  published security advisories.
- Updated dependencies [[`6b8f582`](https://github.com/jomaendle/youmightnotneed/commit/6b8f582b91dae11c02a0503f258fbe2ac67b4c11), [`6b8f582`](https://github.com/jomaendle/youmightnotneed/commit/6b8f582b91dae11c02a0503f258fbe2ac67b4c11), [`6b8f582`](https://github.com/jomaendle/youmightnotneed/commit/6b8f582b91dae11c02a0503f258fbe2ac67b4c11)]:
  - @jomae/catalog@0.11.0

## 0.5.0

### Minor Changes

- [#60](https://github.com/jomaendle/youmightnotneed/pull/60) [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e) Thanks [@jomaendle2](https://github.com/jomaendle2)! - Answer "what became replaceable recently" with `--since`
  
  The catalog already knew when each native replacement reached its current
  Baseline status, but nothing exposed it. `youmightnotneed --since 2026-03-01`
  now narrows a report to the rules that crossed on or after a date, and names
  what it held back rather than letting it vanish.
  
  Put the date in a package.json script and bump it when you read the report,
  and each run covers the platform's moves since the last one.
  
  The catalog gains `baselineSince()` and `splitSince()`, both pure. CLI `--json`
  carries `baseline.since` on every finding, and the MCP server carries `since`
  on each finding from `analyze_dependencies`, so an agent can answer the same
  question by filtering what it already has.

### Patch Changes

- [#60](https://github.com/jomaendle/youmightnotneed/pull/60) [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e) Thanks [@jomaendle2](https://github.com/jomaendle2)! - Fix the crossing date a rule reports
  
  baselineSince dated each feature against that feature's own tier, so a newly
  available rule that also needed an already-widely feature was dated by when
  that feature reached widely. light-dark read 2024-08-03 instead of
  2024-05-13, and a --since window in between listed it wrongly. The wrong date
  also shipped in CLI --json and the MCP since field.
  
  Also: an empty --since view no longer claims the window did the filtering
  when the package had no rule at all, and a single undated finding reads "1
  has" rather than "1 have".
- Updated dependencies [[`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e), [`880a660`](https://github.com/jomaendle/youmightnotneed/commit/880a660ead93656edde2a5fc5c0e79a8a86cdb7e)]:
  - @jomae/catalog@0.10.0

## 0.4.0

### Minor Changes

- [#52](https://github.com/jomaendle/youmightnotneed/pull/52) [`c910ed8`](https://github.com/jomaendle/youmightnotneed/commit/c910ed88b81b2f5dc6f22d3546070824d2a47f01) Thanks [@jomaendle2](https://github.com/jomaendle2)! - Two new rule fields, for the half of the problem a package.json cannot show.
  
  `agent.handRolled` describes the shapes people write by hand instead of using
  the native feature: a keydown handler cycling tabbable elements, a scroll
  listener dividing scrollLeft by item width, `body.style.overflow = "hidden"`.
  Nothing is installed for any of it, so no dependency scan ever fires. Ten rules
  carry these to start, 26 shapes in all.
  
  `lintRule` names a lint rule that already checks a shape, rather than this
  catalog growing a second implementation of the same check. Five rules point at
  eslint-plugin-unicorn. The names are snapshotted by `pnpm refresh:lint-rules`
  and verified by `check:freshness`, so a rule renamed upstream fails the build
  instead of shipping as a dead link. All five were confirmed to actually fire on
  the shapes claimed.
  
  The split is the useful part: a rule is either mechanically checkable today or
  it needs a person, and knowing which is most of deciding how to tackle it. The
  new /checks page says which is which, with a config to paste.
  
  The CLI gains `--rule <id>`, which prints one rule in full. It is the offline
  route for a hand-rolled shape, where there is no package name to pass to
  `--package`. `--verbose` now names the lint rule under a finding.
  
  The MCP server returns the resolved lint rule from `get_rule`, and `list_rules`
  returns every hand-rolled shape in one call so an agent holding code rather
  than a dependency list has the whole checklist.
  
  The agent skill gains a third direction, "starting from code you are about to
  write or just read", and the generated reference gains a table keyed by shape.

### Patch Changes

- [#55](https://github.com/jomaendle/youmightnotneed/pull/55) [`31650e8`](https://github.com/jomaendle/youmightnotneed/commit/31650e8f889071f467fdf473b1fdbfea0e086bf6) Thanks [@jomaendle2](https://github.com/jomaendle2)! - Hand-rolled shapes widened from 10 rules to 35, and corrected.
  
  Ten rules was too thin to test the idea that hand-written platform behaviour
  is the larger half of what a dependency scan misses, so 27 more carry shapes
  now, 56 in total.
  
  Three reviews then found how much of the widening was wrong. Six shapes
  described work the rule's own `unless` says the native feature does not do:
  `inert` listed storing `activeElement`, which its conditions say inert does not
  track and you still write yourself. A shape like that tells an agent a rule
  applies to code the rule cannot replace, which reads as confident and is
  exactly backwards. Nine more were loose enough to match ordinary unrelated
  code. All are fixed or gone.
  
  `intersection-observer`, `resize-observer` and `abortsignal-timeout` now name
  their lint rules, taking the total to eight. `unicorn/prefer-observer-apis` was
  already in the committed snapshot and matched two rules' shapes word for word,
  which is the third time this work proposed prose where a linter already
  existed.
  
  `lintRule` and `handRolled` may now appear on the same rule.
  `resize-observer` is why: the resize listener is matched by a linter and the
  interval polling is not, and losing either is worse than the risk they
  disagree.
  
  The CLI no longer exits 0 when `--rule` is combined with `--version`, which
  silently dropped the rule that was asked for. Lockfiles are refused by name, so
  pointing at `pnpm-lock.yaml` or `yarn.lock` says it is a lockfile rather than
  reporting invalid JSON.
  
  The MCP tool descriptions now mention the hand-rolled shape index and the
  resolved lint rule, which were returned but undiscoverable from `tools/list`.
- Updated dependencies [[`c910ed8`](https://github.com/jomaendle/youmightnotneed/commit/c910ed88b81b2f5dc6f22d3546070824d2a47f01), [`31650e8`](https://github.com/jomaendle/youmightnotneed/commit/31650e8f889071f467fdf473b1fdbfea0e086bf6)]:
  - @jomae/catalog@0.9.0

## 0.3.2

### Patch Changes

- [#50](https://github.com/jomaendle/youmightnotneed/pull/50) [`2e37ee6`](https://github.com/jomaendle/youmightnotneed/commit/2e37ee64c261178d3061777e76f6c34838bdbca1) Thanks [@jomaendle2](https://github.com/jomaendle2)! - Eight new rules, taking the catalog to 64.
  
  Baseline widely available: `web-locks` (async-mutex, await-lock, mutexify,
  p-mutex), `intl-display-names` (i18n-iso-countries, country-list, iso-639-1),
  `intl-list-format` (humanize-list) and `web-animations` (animejs, popmotion,
  velocity-animate).
  
  Baseline newly available: `intl-segmenter` (graphemer, grapheme-splitter,
  string-length, lodash.words, split-graphemes), `urlpattern` (path-to-regexp,
  url-pattern, route-parser), `promise-withresolvers` (p-defer, defer-promise)
  and `abortsignal-timeout` (p-timeout, promise-timeout).
  
  Each one has a live demo on the site.
  
  The MCP server now writes a short hint to stderr when it is started from a
  terminal with no client attached. It speaks stdio, so running it by hand
  printed nothing and looked like a crash. stdout stays the protocol channel and
  is untouched.
- Updated dependencies [[`2e37ee6`](https://github.com/jomaendle/youmightnotneed/commit/2e37ee64c261178d3061777e76f6c34838bdbca1)]:
  - @jomae/catalog@0.8.0

## 0.3.1

### Patch Changes

- [#44](https://github.com/jomaendle/youmightnotneed/pull/44) [`901eef7`](https://github.com/jomaendle/youmightnotneed/commit/901eef728cf9294d10fb8be73aaa719da3ecd18b) Thanks [@jomaendle2](https://github.com/jomaendle2)! - Point at youmightnotneed.dev. The site has its own domain now, so `homepage`
  on all three packages, the URL the CLI prints under a report, and the README
  links go there instead of at the Vercel deployment URL. The old URL is still
  attached and still resolves, so existing links keep working.
- Updated dependencies [[`8e0e45f`](https://github.com/jomaendle/youmightnotneed/commit/8e0e45fd828ce7812223f54fd9db2ffa14e63c14), [`aa13213`](https://github.com/jomaendle/youmightnotneed/commit/aa132135d0aeecd6edbc232d80615604d6b54085), [`901eef7`](https://github.com/jomaendle/youmightnotneed/commit/901eef728cf9294d10fb8be73aaa719da3ecd18b)]:
  - @jomae/catalog@0.7.0

## 0.3.0

### Minor Changes

- [#37](https://github.com/jomaendle/youmightnotneed/pull/37) [`8f39075`](https://github.com/jomaendle/youmightnotneed/commit/8f3907508bdd3c68a39f0303df7558c7cc020dfa) Thanks [@jomaendle](https://github.com/jomaendle)! - Point rules at long-form guides, add two rules, and check one package at a time.
  
  A rule can now carry `guides`: IDs of GoogleChrome/modern-web-guidance guides
  that cover the implementation this catalog leaves out. Their guides are keyed
  by use case and ours by package name, so the two meet without overlapping.
  Only IDs are stored. `pnpm refresh:guides` snapshots their index from the
  published npm package, and a rule pointing at a guide that no longer exists
  fails the freshness check instead of shipping as a dead link. 23 rules carry
  guides today, and the CLI, the MCP server and the website all surface them.
  
  Two new rules: the `inert` attribute for `focus-trap` and friends, and the CSS
  Custom Highlight API for `mark.js` and friends.
  
  The CLI takes `--package <name>`, which checks one npm package without
  reading a package.json. Useful before installing something.

### Patch Changes

- [#37](https://github.com/jomaendle/youmightnotneed/pull/37) [`38266f6`](https://github.com/jomaendle/youmightnotneed/commit/38266f6728d512b5939b1270f94a797bff84984a) Thanks [@jomaendle](https://github.com/jomaendle)! - Show the versions a feature has when web-features publishes none for the whole.
  
  The anchor positioning rule page showed a dash for Chrome, Edge, Firefox and
  Safari, which reads as "no engine has this". The truth is Chrome 125, Edge
  125, Firefox 147 and Safari 26, and the same page printed those numbers a few
  paragraphs down in its conditions.
  
  The cause is that web-features gives a feature no aggregate `support` unless
  the whole feature is Baseline. Anchor positioning has 325 compat keys, 319 of
  them Baseline since 2026-01-13, and six that are not, so it reports
  `support: {}`. A snapshot that stored only the aggregate had nothing to show.
  
  A feature with no aggregate now names one compat key that stands in for it,
  and the versions come from web-features' own `by_compat_key`. Nothing is
  computed across keys and no version is typed by hand: if a feature loses its
  aggregate and no stand-in is named, `pnpm refresh:baseline` fails instead of
  writing a row of dashes. The page shows the numbers with the part named next
  to them, and a rule whose parts have no versions either says that rather than
  implying nothing supports it.
  
  Three features were affected: anchor positioning, `::scroll-button` (Chrome
  and Edge 135) and masonry, which genuinely has no version data anywhere.

- [#37](https://github.com/jomaendle/youmightnotneed/pull/37) [`b628ed1`](https://github.com/jomaendle/youmightnotneed/commit/b628ed1c9d21e5783d8872ebb362016eeffbe3b2) Thanks [@jomaendle](https://github.com/jomaendle)! - Correctness fixes from a second review pass over the whole codebase.
  
  **The CLI could emit invalid JSON.** `main()` called `process.exit(0)` straight
  after writing, and stdout to a pipe is asynchronous in Node, so
  `npx youmightnotneed --json | jq` on a large project silently truncated at the
  64 KiB pipe buffer and still exited 0. Returning instead of exiting lets Node
  flush. `--json` now also carries the provenance the human footer prints, plus
  each match's measured version and each guide's retrieval command.
  
  **Three rules published a browser support floor lower than the truth**, because
  they read a `web-features` ID coarser than the API they recommend. `resolveFeature`
  and `readSize` both indexed their generated snapshot directly, so a feature ID
  or a package named `constructor` resolved off `Object.prototype`: the first
  badged a rule "limited availability" with a fabricated feature name, the second
  reported a confident 0 bytes instead of an unknown size.
  
  **Corrected support claims in seven rules**, all verified against
  `web-features` or browser-compat-data: content-visibility named Safari 18
  where `auto` needs Safari 26; text-box-trim said "outside Chromium"
  when Safari has shipped it since 18.2; scroll-driven animations and
  field-sizing both named Safari as missing when it ships them; screen-wake-lock
  omitted that iOS only got it in 18.4; resizable-panels omitted that iOS Safari
  has no `resize` at all; and the fetch rule named the wrong Chrome version for
  `AbortSignal.timeout()`. The speech-recognition snippet threw a `ReferenceError`
  in Safari and in Chrome below 139, and now reads the constructor off `window`.
  
  **`detect()` reads `optionalDependencies`**, which npm installs and bundles
  like any other field.
  
  **The schema was accepting data it documents as invalid**: an impossible
  `verifiedOn` date such as `2026-99-99` (which made a hand-verified claim
  unable to ever expire), a `manualBaseline` alongside `featureIds` (silently
  discarded), duplicate or malformed feature IDs, and `javascript:` URLs.

- [#37](https://github.com/jomaendle/youmightnotneed/pull/37) [`97f4615`](https://github.com/jomaendle/youmightnotneed/commit/97f461574baf574142fb5de4f48f2a7b74383c9e) Thanks [@jomaendle](https://github.com/jomaendle)! - Fixes from a third review pass, across the scripts, the surfaces and the demos.
  
  **The hand-verified rules explained themselves to nobody.** Four rules set
  their tier by hand, each with a note saying which `web-features` ID was
  rejected and why. Nothing rendered it. The rule page now shows the note under
  the badge, and `--json` carries it, so "verified by hand" comes with its
  reasoning instead of asking for trust.
  
  **The catalog sidebar counted the whole catalog.** Picking a category left the
  tier counts claiming catalog-wide totals beside a list showing a fraction of
  them. Every row now carries one count per state of the other filter and CSS
  reveals the matching one, so the numbers narrow as the reader does. Still no
  JavaScript.
  
  **Two demos overstated what they had shown.** The `inert` demo trapped nothing
  in a browser without `inert` and said nothing about it, and left focus on a
  hidden button when the panel closed. The `event-target` demo announced that
  `abort()` had removed both listeners rather than demonstrating it; it now
  counts the listeners that ran and reports what it measured.
  
  **A repo name with an emoji lost its last character.** Permalink labels were
  capped with a UTF-16 slice, which cuts a surrogate pair in half and encodes
  the remaining half as a replacement character. Labels are now capped by code
  point.
  
  **The refresh workflow updated one of its two sources.** `web-features` was
  pulled to latest, `@mdn/browser-compat-data` was not, so the member-level
  versions behind every `{{browser:...}}` claim came from whatever was in the
  lockfile. It now updates both, and a bundlephobia outage no longer discards a
  good Baseline refresh.
- Updated dependencies [[`38266f6`](https://github.com/jomaendle/youmightnotneed/commit/38266f6728d512b5939b1270f94a797bff84984a), [`b628ed1`](https://github.com/jomaendle/youmightnotneed/commit/b628ed1c9d21e5783d8872ebb362016eeffbe3b2), [`801a1b0`](https://github.com/jomaendle/youmightnotneed/commit/801a1b02bcdea11d224253bc8f2cf452f5824f19), [`9e0c0a2`](https://github.com/jomaendle/youmightnotneed/commit/9e0c0a257391b33e7d4d247a54a2877020fc2277), [`97f4615`](https://github.com/jomaendle/youmightnotneed/commit/97f461574baf574142fb5de4f48f2a7b74383c9e), [`c41c7f2`](https://github.com/jomaendle/youmightnotneed/commit/c41c7f20967fcfa0d8341d263daf9c0806479e59), [`8f39075`](https://github.com/jomaendle/youmightnotneed/commit/8f3907508bdd3c68a39f0303df7558c7cc020dfa)]:
  - @jomae/catalog@0.6.0

## 0.2.0

### Minor Changes

- [#38](https://github.com/jomaendle/youmightnotneed/pull/38) [`068123b`](https://github.com/jomaendle/youmightnotneed/commit/068123b216230e7c0ef4353d78e9cd1f120e0fd8) Thanks [@jomaendle2](https://github.com/jomaendle2)! - Rule categories, and a record of how Baseline support moves.
  
  Every rule now carries a `category`, one of eight in
  `packages/catalog/src/categories.ts`: layout, scrolling, animation,
  typography, forms, device APIs, async and observers, and formatting. The
  field is required, so a rule cannot land without one, and `CategoryId` is a
  closed union rather than a string, which means a typo fails to compile
  rather than at runtime. A category is editorial, picked by hand like
  `title`, not derived the way Baseline status is. `CATEGORIES`,
  `CATEGORIES_BY_ID`, `categorySchema` and `CategoryId` are exported.
  
  Note for anyone building a `Rule` by hand: the new field is required, so
  existing code that constructs one needs updating. Reading rules from the
  catalog is unaffected.
  
  The catalog also starts recording its own Baseline history.
  `pnpm refresh:baseline` now appends one entry per calendar month to
  `generated/baseline-history.ts`, updating in place when it runs twice in the
  same month. Each entry stores the per-rule tier tally alongside the rule
  count, and `tierShareOf()` turns that into each tier's share of the catalog,
  so adding rules does not read as support getting worse. Tracking starts from
  the first run: there is no attempt to reconstruct earlier months.
  `baselineHistory` and `tierShareOf` are exported.
  
  The MCP server's `get_rule` returns the whole rule, so its output now
  includes `category`. `list_rules` and its other tools are unchanged.

### Patch Changes

- Updated dependencies [[`068123b`](https://github.com/jomaendle/youmightnotneed/commit/068123b216230e7c0ef4353d78e9cd1f120e0fd8)]:
  - @jomae/catalog@0.5.0

## 0.1.2

### Patch Changes

- Updated dependencies [[`bda3c5d`](https://github.com/jomaendle/youmightnotneed/commit/bda3c5d4e2e968b6abf1656f71aa60c88b818593), [`b748387`](https://github.com/jomaendle/youmightnotneed/commit/b748387b7d5fe82e259f173a14619688ad80695f), [`b748387`](https://github.com/jomaendle/youmightnotneed/commit/b748387b7d5fe82e259f173a14619688ad80695f)]:
  - @jomae/catalog@0.4.0

## 0.1.1

### Patch Changes

- Updated dependencies [[`b2027f5`](https://github.com/jomaendle/youmightnotneed/commit/b2027f5d1106f4f01035eed76498fa878a0c2d91), [`3a04168`](https://github.com/jomaendle/youmightnotneed/commit/3a041686be88eb92e58eca371592c2cb30ed525d)]:
  - @jomae/catalog@0.3.0
