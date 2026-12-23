import type { Rule } from "../schema.ts";

export const masonry: Rule = {
  id: "css-masonry",
  title: "Masonry layouts",
  category: "layout",
  replaces: [
    "react-masonry-css",
    "masonry-layout",
    "react-masonry-component",
    "muuri",
    "react-photo-gallery",
    "vue-masonry",
    "vue-masonry-css",
  ],
  featureIds: ["grid-lanes"],
  native: "display: grid-lanes",
  human: {
    explainer:
      "A masonry library reads every item's height and absolutely positions it into the shortest column, then redoes the whole thing on resize. display: grid-lanes, the name CSS masonry settled on, places items into the shortest track during layout, so it stays correct on resize with no JavaScript and keeps items in DOM order for keyboard and screen reader users. Safari is the only engine shipping it so far, so write the columns fallback first and treat the native layout as the upgrade. Older articles use grid-template-rows: masonry, which was replaced before any browser shipped it in a stable release.",
    snippet: `.gallery {
  display: grid-lanes;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: 1rem;
}

/* A column-based fallback that works everywhere. Reading order
   goes down each column rather than across, which is the
   trade-off you accept for shipping it today. */
@supports not (display: grid-lanes) {
  .gallery {
    display: block;
    columns: 16rem;
    column-gap: 1rem;
  }
  .gallery > * {
    break-inside: avoid;
    margin-bottom: 1rem;
  }
}`,
    mdnUrl:
      "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Grid_lanes",
  },
  agent: {
    when: "laying out a gallery of items with varying heights into columns with no vertical gaps",
    unless: [
      "You need the same layout outside Safari, which has it from {{safari:css.properties.display.grid-lanes}}. Chrome and Firefox have not shipped it, so most visitors get the CSS columns fallback. If that is not good enough, keep the library.",
      "You need drag-and-drop reordering or filtering with animated repositioning.",
      "You need items to span multiple columns based on their content.",
      "Reading order matters and you need it to go across rows rather than down columns, which the columns fallback cannot do.",
    ],
    snippet: `.gallery {
  display: grid-lanes;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
}
@supports not (display: grid-lanes) {
  .gallery { columns: 16rem; }
  .gallery > * { break-inside: avoid; }
}`,
    handRolled: [
      "distributing items into column arrays in JavaScript by tracking each column's running height",
      "absolutely positioning items after measuring them so the gaps between rows close up",
    ],
  },
};
