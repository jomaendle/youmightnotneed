import type { Rule } from "../schema.ts";

export const sanitizer: Rule = {
  id: "html-sanitizer",
  title: "Sanitizing untrusted HTML",
  category: "async-data",
  replaces: ["dompurify"],
  featureIds: ["sanitizer"],
  native: "element.setHTML()",
  human: {
    explainer:
      "setHTML() parses a string, drops everything that could run script, and inserts the result, all in one call. Doing it in one step means there is no clean string to parse a second time, which is where mutation XSS gets in. A custom allowlist can narrow what gets through, and asking it to allow a script element or an onclick attribute has no effect. Safari has not shipped it, so for now the library becomes a fallback you load on demand.",
    snippet: `async function renderComment(element, html) {
  if ("setHTML" in Element.prototype) {
    element.setHTML(html);
    return;
  }
  // Only browsers without the native method download this.
  const { default: DOMPurify } = await import("dompurify");
  element.innerHTML = DOMPurify.sanitize(html);
}`,
    mdnUrl: "https://developer.mozilla.org/en-US/docs/Web/API/Element/setHTML",
  },
  agent: {
    when: "putting HTML from users or a third party into the page",
    unless: [
      "You support Safari, which has not shipped it, or browsers below Chrome {{chrome:api.Element.setHTML}} or Firefox {{firefox:api.Element.setHTML}}. Those still need the library, so the gain today is loading it on demand. Never fall back to a plain innerHTML assignment.",
      "The HTML is sanitized on a server. setHTML is a DOM method, and Node has no equivalent.",
      "You rely on what DOMPurify keeps by default. The native default also drops img, button and form elements, and the class, id, style and data-* attributes. It removes a disallowed element together with its text, where DOMPurify keeps the text.",
      "You use DOMPurify hooks to rewrite nodes as they pass through, such as adding rel to every link. The native configuration is a list of names with no callback.",
      "Your framework takes a string, as dangerouslySetInnerHTML does. setHTML writes to an element, so you would call it from a ref.",
    ],
    snippet: "element.setHTML(untrustedHtml);",
    handRolled: [
      "a regular expression that strips script tags or on* attributes from a string before it is assigned to innerHTML",
      "a DOMParser pass that walks the tree and deletes any tag missing from an array of permitted names",
    ],
  },
  guides: ["sanitize-untrusted-html"],
};
