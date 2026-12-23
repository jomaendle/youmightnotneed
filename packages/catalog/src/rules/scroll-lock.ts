import type { Rule } from "../schema.ts";

export const scrollLock: Rule = {
  id: "overscroll-behavior",
  title: "Scroll chaining and body scroll lock",
  category: "scrolling",
  replaces: ["body-scroll-lock"],
  featureIds: [],
  manualBaseline: {
    status: "widely",
    verifiedOn: "2026-12-23",
    note: "web-features reports 'overscroll-behavior' as Chrome {{chrome:overscroll-behavior}}, Firefox {{firefox:overscroll-behavior}} and no Safari at all, because it counts from the versions where the property also works on a container with nothing to scroll. This rule only uses overscroll-behavior: contain on an overlay that does scroll, which BCD puts at Chrome {{chrome:css.properties.overscroll-behavior.contain}}, Firefox {{firefox:css.properties.overscroll-behavior.contain}} and Safari {{safari:css.properties.overscroll-behavior.contain}}. Deriving from that ID would badge a technique every engine has had for years as limited availability.",
  },
  native: "overscroll-behavior: contain",
  human: {
    explainer:
      "Reaching the end of a scrollable modal and having the page behind it start scrolling is scroll chaining. overscroll-behavior: contain stops the scroll at that boundary, which is the behaviour body-scroll-lock reimplements by fixing the body and compensating for the scrollbar. contain also disables pull-to-refresh inside that element, which is usually what you want in a drawer. A modal opened with showModal() needs it too: the page behind is inert, but it still scrolls. That includes scrolling over the backdrop, which has to be contained separately with overflow: hidden and overscroll-behavior: contain on dialog::backdrop.",
    snippet: `.drawer,
.modal-body {
  overflow-y: auto;
  /* Stop the page behind from scrolling at the boundary. */
  overscroll-behavior: contain;
}

/* Disable pull-to-refresh for the whole page. */
body {
  overscroll-behavior-y: contain;
}`,
    mdnUrl:
      "https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior",
  },
  agent: {
    when: "stopping the page behind a modal or drawer from scrolling when the overlay reaches its end",
    unless: [
      "Your support target reaches below Safari {{safari:css.properties.overscroll-behavior.contain}}, the last engine to ship contain.",
      "You need the background genuinely frozen, not just unchained. iOS Safari in particular has a long history of scrolling the body anyway, which is the specific bug body-scroll-lock exists to work around.",
      "The overlay itself does not scroll. On a container with nothing to scroll, overscroll-behavior has no effect in Safari, or below Chrome {{chrome:overscroll-behavior}} or Firefox {{firefox:overscroll-behavior}}, so a short modal needs a different approach. The backdrop of a modal dialog is such a container too, so scrolling over it still moves the page in those browsers.",
      "You need to preserve and restore the scroll position across opening and closing.",
    ],
    snippet: `.drawer {
  overflow-y: auto;
  overscroll-behavior: contain;
}`,
    handRolled: [
      "setting document.body.style.overflow to hidden when an overlay opens, and restoring it on close",
    ],
  },
  guides: ["prevent-page-scroll-under-modal-dialog"],
};
