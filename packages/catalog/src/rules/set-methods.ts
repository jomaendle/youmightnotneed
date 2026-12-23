import type { Rule } from "../schema.ts";

export const setMethods: Rule = {
  id: "set-methods",
  title: "Comparing two lists",
  category: "async-data",
  replaces: ["lodash.union", "lodash.intersection", "lodash.difference"],
  featureIds: ["set-methods"],
  native: "Set.prototype.union(), intersection() and difference()",
  human: {
    explainer:
      "What two lists share, what one has that the other lacks, and both merged without repeats are now methods on Set. Each returns a new Set and leaves the originals alone. There are also isSubsetOf, isSupersetOf and isDisjointFrom, which answer the yes or no version of the same question.",
    snippet: `const selected = new Set(["css", "html", "svg"]);
const saved = new Set(["html", "svg", "wasm"]);

selected.union(saved); // css, html, svg, wasm
selected.intersection(saved); // html, svg
selected.difference(saved); // css

// Back to an array where the rest of the code wants one.
const added = [...selected.difference(saved)];`,
    mdnUrl:
      "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set#set_composition",
  },
  agent: {
    when: "merging, intersecting or subtracting two lists of ids, tags or other primitive values",
    unless: [
      "Your support target reaches below Chrome {{chrome:set-methods}}, Firefox {{firefox:set-methods}} or Safari {{safari:set-methods}}.",
      "Repeats in the list carry meaning. lodash.difference([1, 1, 2], [2]) returns [1, 1], and a Set has already collapsed that to a single 1.",
      "You depend on the order of an intersection. The native method follows whichever set is smaller, while lodash always follows the first array.",
      "Your data stays in arrays and there are only a few call sites. Both sides have to be wrapped in a Set, and passing an array as the argument throws a TypeError.",
      "You pass three or more lists in one call. The native methods take one argument, so they have to be chained.",
      "The package is a lodash.* module whose internals are shared with others you are keeping, so removing one saves less than its listed size.",
    ],
    snippet: "const added = [...new Set(next).difference(new Set(previous))];",
  },
  lintRule: "unicorn/prefer-set-methods",
};
