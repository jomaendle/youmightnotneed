---
"@jomae/catalog": minor
---

Four new rules, and guides for seven existing ones

New: sanitizing untrusted HTML (`dompurify`), sliders (`rc-slider`,
`react-slider`, `nouislider`), toggle switches (`react-switch`, `rc-switch`,
`react-toggle`), and comparing two lists with Set methods (`lodash.union`,
`lodash.intersection`, `lodash.difference`).

The scroll lock rule said `showModal()` stops the page behind from scrolling.
It does not, so the rule now says to contain the scroll there too. The
progress rule said a ring needs separate markup, but a `<progress>` element
can be styled into one.
