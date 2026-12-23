import { wrapDemo } from "./demo-theme";

export interface Demo {
  /** iframe srcdoc, already wrapped with the shared dark theme. */
  html: string;
  /** Fixed iframe height in pixels. Demos are small, so a fixed height avoids a layout jump. */
  height: number;
  /**
   * Permissions-Policy grant for this demo's iframe, e.g. "fullscreen" or
   * "screen-wake-lock". Most demos need nothing here: the API either needs no
   * grant (clipboard-write's default allowlist is "*") or can't be granted
   * meaningfully in a nested, sandboxed, cross-origin frame at all (bluetooth,
   * microphone), in which case the demo uses the honest-fallback pattern
   * instead of asking for a permission that would still fail.
   */
  allow?: string;
  /**
   * Extra sandbox token(s) beyond the default "allow-scripts allow-modals".
   * Note that there is no "allow-fullscreen" token: fullscreen moved to
   * Permissions Policy, so the `allow` attribute above is what grants it and
   * an invented token here only earns a console warning.
   */
  extraSandbox?: string;
}

/** A small solid placeholder image, so lazy-loading has something real to defer. */
const SOLID =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Crect width='4' height='4' fill='%233b6ea5'/%3E%3C/svg%3E";

/**
 * Hand-authored live demos, keyed by rule id. Not every rule has one: a demo
 * is only worth writing when seeing it beats reading the snippet. Most are
 * genuinely interactive (click, type, drag-resize, scroll); a few (masonry,
 * text-box-trim, lazy-loading) are a static before/after or an honest label
 * rather than a faked effect, because the payoff (a layout algorithm, a
 * deferred network fetch) is not something a visitor operates or a tiny
 * frame can show truthfully.
 */
export const demos: Partial<Record<string, Demo>> = {
  "pointer-events": {
    height: 250,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:.75rem;">
  <div id="pad" style="inline-size:min(100%,20rem); block-size:7rem; display:grid; place-items:center; border:1px solid var(--c-border-strong); border-radius:.5rem; touch-action:pan-y; user-select:none;">
    Swipe or drag across me
  </div>
  <p id="out" class="demo-hint" style="text-align:center;">Mouse, pen and touch all arrive as the same event.</p>
</div>
<script>
  const pad = document.getElementById("pad");
  const out = document.getElementById("out");
  let startX = 0;
  pad.addEventListener("pointerdown", (event) => {
    startX = event.clientX;
    pad.setPointerCapture(event.pointerId);
    out.textContent = "pointerdown from " + event.pointerType;
  });
  pad.addEventListener("pointerup", (event) => {
    const dx = Math.round(event.clientX - startX);
    out.textContent =
      Math.abs(dx) > 50
        ? "swipe " + (dx > 0 ? "right" : "left") + " (" + dx + "px)"
        : "moved " + dx + "px, under the 50px threshold";
  });
</script>
`,
    ),
  },
  "plural-rules": {
    height: 230,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button data-locale="en">en</button>
    <button data-locale="ru">ru</button>
    <button data-locale="pl">pl</button>
    <button data-locale="ar">ar</button>
  </div>
  <p id="result" class="demo-hint" style="font-family:var(--font-mono, monospace); font-size:0.9375rem; color:var(--c-fg); text-align:center;">pick a locale</p>
</div>
<script>
  const result = document.getElementById("result");
  const counts = [0, 1, 2, 3, 5, 11];
  document.querySelectorAll("button[data-locale]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pr = new Intl.PluralRules(btn.dataset.locale);
      result.textContent = counts
        .map((n) => n + " → " + pr.select(n))
        .join("   ");
    });
  });
</script>
`,
    ),
  },
  diacritics: {
    height: 210,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <input id="src" value="Crème Brûlée, Łódź, Schön" style="inline-size:min(100%,22rem); padding:0.5rem 0.75rem;">
  <p id="out" style="font-family:var(--font-mono, monospace); font-size:0.9375rem; color:var(--c-fg); text-align:center;"></p>
  <p class="demo-hint" style="text-align:center;">The stroke on Ł is not a combining mark, so it stays.</p>
</div>
<script>
  const src = document.getElementById("src");
  const out = document.getElementById("out");
  const render = () => {
    out.textContent = src.value.normalize("NFD").replace(/\\p{Diacritic}/gu, "");
  };
  src.addEventListener("input", render);
  render();
</script>
`,
    ),
  },
  "progress-indicator": {
    height: 220,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:1rem;">
  <progress id="bar" value="0.35" style="inline-size:14rem;"></progress>
  <progress style="inline-size:14rem;"></progress>
  <p class="demo-hint" style="text-align:center;">Same element. The second has no value attribute.</p>
  <button id="step">Advance</button>
</div>
<script>
  const bar = document.getElementById("bar");
  document.getElementById("step").addEventListener("click", () => {
    const next = bar.value + 0.2;
    bar.value = next > 1 ? 0 : next;
  });
</script>
`,
    ),
  },
  "form-validation": {
    height: 240,
    html: wrapDemo(
      `
<form id="f" novalidate style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <input type="email" required placeholder="you@example.com" style="inline-size:min(100%,20rem); padding:0.5rem 0.75rem;">
  <p class="demo-hint" style="text-align:center;">Nothing is red until you have typed and left the field.</p>
</form>
<style>
  #f input:user-invalid { border-color: #e06c75; outline-color: #e06c75; }
  #f input:user-valid { border-color: #67b26f; outline-color: #67b26f; }
</style>
`,
    ),
  },
  "scroll-into-view": {
    height: 250,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; gap:0.75rem; align-items:center;">
  <div id="list" style="block-size:8rem; inline-size:min(100%,18rem); overflow:auto; border:1px solid var(--c-border); border-radius:.5rem; padding:.5rem;"></div>
  <div style="display:flex; gap:.5rem;">
    <button data-to="3">Item 3</button>
    <button data-to="18">Item 18</button>
  </div>
  <p class="demo-hint" style="text-align:center;">block: "nearest" does nothing when the item is already visible.</p>
</div>
<script>
  const list = document.getElementById("list");
  for (let i = 1; i <= 24; i += 1) {
    const row = document.createElement("div");
    row.textContent = "Item " + i;
    row.id = "item-" + i;
    row.style.padding = "0.25rem 0";
    list.append(row);
  }
  document.querySelectorAll("button[data-to]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .getElementById("item-" + btn.dataset.to)
        .scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  });
</script>
`,
    ),
  },
  "light-dark": {
    height: 230,
    html: wrapDemo(
      `
<div id="panel" style="display:flex; flex-direction:column; align-items:center; gap:.75rem; padding:1.25rem; border-radius:.5rem; background:light-dark(#f4f4f5,#18181b); color:light-dark(#18181b,#f4f4f5); border:1px solid light-dark(#d4d4d8,#3f3f46);">
  <strong>One declaration per colour</strong>
  <p class="demo-hint" style="color:inherit; opacity:.7; text-align:center;">Both colours live in the same property. color-scheme picks.</p>
  <div style="display:flex; gap:.5rem;">
    <button data-scheme="light">light</button>
    <button data-scheme="dark">dark</button>
  </div>
</div>
<script>
  const panel = document.getElementById("panel");
  panel.style.colorScheme = "dark";
  document.querySelectorAll("button[data-scheme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      panel.style.colorScheme = btn.dataset.scheme;
    });
  });
</script>
`,
    ),
  },
  "file-drop": {
    height: 240,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:.75rem;">
  <div id="zone" style="inline-size:min(100%,20rem); padding:1.25rem; text-align:center; border:1px dashed var(--c-border-strong); border-radius:.5rem;">
    Drop files here
  </div>
  <input type="file" id="picker" multiple>
  <p id="out" class="demo-hint" style="text-align:center;">No files yet.</p>
</div>
<script>
  const zone = document.getElementById("zone");
  const out = document.getElementById("out");
  const show = (files) => {
    out.textContent = files.length === 0
      ? "No files yet."
      : [...files].map((f) => f.name).join(", ");
  };
  zone.addEventListener("dragover", (event) => {
    event.preventDefault();
    zone.style.borderStyle = "solid";
  });
  zone.addEventListener("dragleave", () => {
    zone.style.borderStyle = "dashed";
  });
  zone.addEventListener("drop", (event) => {
    event.preventDefault();
    zone.style.borderStyle = "dashed";
    show(event.dataTransfer.files);
  });
  document.getElementById("picker").addEventListener("change", (event) => {
    show(event.target.files);
  });
</script>
`,
    ),
  },
  "match-media": {
    height: 210,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:.75rem;">
  <p id="out" style="font-family:var(--font-mono, monospace); font-size:0.9375rem; color:var(--c-fg);"></p>
  <p class="demo-hint" style="text-align:center;">Resize the window. This frame reports its own width, with no resize listener.</p>
</div>
<script>
  const out = document.getElementById("out");
  const wide = matchMedia("(width >= 30rem)");
  const apply = (event) => {
    out.textContent = '(width >= 30rem) → ' + event.matches;
  };
  apply(wide);
  wide.addEventListener("change", apply);
</script>
`,
    ),
  },
  "random-uuid": {
    height: 200,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <button id="gen">crypto.randomUUID()</button>
  <ul id="out" class="ids"></ul>
</div>
<script>
  const out = document.getElementById("out");
  document.getElementById("gen").addEventListener("click", () => {
    if (typeof crypto.randomUUID !== "function") {
      out.innerHTML = "<li>randomUUID needs a secure context</li>";
      return;
    }
    const li = document.createElement("li");
    li.textContent = crypto.randomUUID();
    out.prepend(li);
    while (out.children.length > 3) out.lastElementChild.remove();
  });
</script>
`,
      `
.ids { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:0.375rem; min-height:4.5rem; }
.ids li { font-family:ui-monospace, monospace; font-size:0.75rem; color:var(--c-fg-muted); }
.ids li:first-child { color:var(--c-fg); }
`,
    ),
  },
  base64: {
    height: 250,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; gap:0.625rem; width:100%; max-width:340px;">
  <input id="in" value="caffè ☕" aria-label="Text to encode" />
  <p class="demo-hint" style="margin:0;">btoa() alone throws on the emoji, and quietly mangles the accent.</p>
  <pre id="enc" class="mono"></pre>
  <pre id="dec" class="mono"></pre>
</div>
<script>
  const input = document.getElementById("in");
  const enc = document.getElementById("enc");
  const dec = document.getElementById("dec");

  function render() {
    const bytes = new TextEncoder().encode(input.value);
    const encoded = btoa(String.fromCharCode(...bytes));
    enc.textContent = "encoded  " + encoded;
    dec.textContent =
      "round trip  " +
      new TextDecoder().decode(
        Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)),
      );
  }

  input.addEventListener("input", render);
  render();
</script>
`,
      `
input { font:inherit; width:100%; padding:0.5rem 0.625rem; color:var(--c-fg); background:var(--c-bg-subtle); border:1px solid var(--c-border); border-radius:0.375rem; }
.mono { margin:0; font-family:ui-monospace, monospace; font-size:0.75rem; color:var(--c-fg-muted); white-space:pre-wrap; word-break:break-all; }
`,
    ),
  },
  "natural-sort": {
    height: 230,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem;">
    <button data-mode="plain">sort()</button>
    <button data-mode="collator">Intl.Collator</button>
  </div>
  <pre id="out" class="mono"></pre>
</div>
<script>
  const items = ["item10", "item9", "Item2", "Öl", "Oase"];
  const out = document.getElementById("out");
  const collator = new Intl.Collator("de", { numeric: true });

  function render(mode) {
    const sorted =
      mode === "collator"
        ? [...items].sort(collator.compare)
        : [...items].sort();
    out.textContent = sorted.join("\\n");
  }

  document.querySelectorAll("button[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => render(btn.dataset.mode));
  });
  render("plain");
</script>
`,
      `
.mono { margin:0; font-family:ui-monospace, monospace; font-size:0.8125rem; color:var(--c-fg-muted); line-height:1.6; min-height:6.5rem; }
`,
    ),
  },
  "url-search-params": {
    height: 240,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; gap:0.625rem; width:100%; max-width:340px;">
  <input id="qs" value="?tag=css&tag=html&page=2" aria-label="Query string" />
  <pre id="out" class="mono"></pre>
</div>
<script>
  const input = document.getElementById("qs");
  const out = document.getElementById("out");

  function render() {
    const params = new URLSearchParams(input.value);
    const lines = [];
    for (const key of new Set(params.keys())) {
      const all = params.getAll(key);
      lines.push(key + "  " + (all.length > 1 ? JSON.stringify(all) : JSON.stringify(all[0])));
    }
    out.textContent = lines.join("\\n") || "no parameters";
  }

  input.addEventListener("input", render);
  render();
</script>
`,
      `
input { font:inherit; font-family:ui-monospace, monospace; font-size:0.8125rem; width:100%; padding:0.5rem 0.625rem; color:var(--c-fg); background:var(--c-bg-subtle); border:1px solid var(--c-border); border-radius:0.375rem; }
.mono { margin:0; font-family:ui-monospace, monospace; font-size:0.8125rem; color:var(--c-fg-muted); line-height:1.7; min-height:5rem; }
`,
    ),
  },
  "event-target": {
    height: 250,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem;">
    <button id="emit">dispatchEvent</button>
    <button id="off">controller.abort()</button>
  </div>
  <pre id="log" class="mono"></pre>
</div>
<script>
  const bus = new EventTarget();
  const log = document.getElementById("log");
  const lines = [];
  let count = 0;
  let ran = 0;

  function write(text) {
    lines.unshift(text);
    while (lines.length > 4) lines.pop();
    log.textContent = lines.join("\\n");
  }

  const controller = new AbortController();
  bus.addEventListener(
    "cart:add",
    (event) => {
      ran += 1;
      write("listener A  " + event.detail.sku);
    },
    { signal: controller.signal },
  );
  bus.addEventListener(
    "cart:add",
    (event) => {
      ran += 1;
      write("listener B  " + event.detail.sku);
    },
    { signal: controller.signal },
  );

  document.getElementById("emit").addEventListener("click", () => {
    count += 1;
    const before = ran;
    bus.dispatchEvent(
      new CustomEvent("cart:add", { detail: { sku: "A" + count } }),
    );
    // Counted, not asserted: the line only appears because neither listener
    // incremented, which is the whole point of dispatching again after abort.
    if (ran === before) write("dispatched A" + count + ", no listener ran");
  });
  document.getElementById("off").addEventListener("click", () => {
    controller.abort();
    write("controller.abort() called once");
  });
  write("nothing dispatched yet");
</script>
`,
      `
.mono { margin:0; font-family:ui-monospace, monospace; font-size:0.75rem; color:var(--c-fg-muted); line-height:1.7; min-height:5.5rem; }
`,
    ),
  },
  "web-crypto": {
    height: 230,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; gap:0.625rem; width:100%; max-width:340px;">
  <input id="in" value="hello world" aria-label="Text to hash" />
  <pre id="out" class="mono"></pre>
</div>
<script>
  const input = document.getElementById("in");
  const out = document.getElementById("out");

  async function render() {
    if (!crypto.subtle) {
      out.textContent = "crypto.subtle needs a secure context";
      return;
    }
    const bytes = new TextEncoder().encode(input.value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    out.textContent = [...new Uint8Array(digest)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  input.addEventListener("input", render);
  render();
</script>
`,
      `
input { font:inherit; width:100%; padding:0.5rem 0.625rem; color:var(--c-fg); background:var(--c-bg-subtle); border:1px solid var(--c-border); border-radius:0.375rem; }
.mono { margin:0; font-family:ui-monospace, monospace; font-size:0.75rem; color:var(--c-fg-muted); white-space:pre-wrap; word-break:break-all; min-height:3rem; }
`,
    ),
  },
  "array-grouping": {
    height: 240,
    html: wrapDemo(
      `
<pre id="out" class="mono"></pre>
<script>
  const orders = [
    { id: 1, status: "open" },
    { id: 2, status: "shipped" },
    { id: 3, status: "open" },
  ];
  const out = document.getElementById("out");

  if (typeof Object.groupBy !== "function") {
    out.textContent = "Object.groupBy is not in this browser yet.";
  } else {
    const grouped = Object.groupBy(orders, (order) => order.status);
    out.textContent = Object.entries(grouped)
      .map(([key, rows]) => key + "  " + JSON.stringify(rows.map((r) => r.id)))
      .join("\\n");
  }
</script>
`,
      `
.mono { margin:0; font-family:ui-monospace, monospace; font-size:0.8125rem; color:var(--c-fg-muted); line-height:1.8; }
`,
    ),
  },
  "duration-format": {
    height: 220,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem;">
    <button data-style="long">long</button>
    <button data-style="short">short</button>
    <button data-style="narrow">narrow</button>
  </div>
  <p id="out" class="result"></p>
</div>
<script>
  const out = document.getElementById("out");
  const duration = { hours: 1, minutes: 30, seconds: 5 };

  function render(style) {
    if (typeof Intl.DurationFormat !== "function") {
      out.textContent = "Intl.DurationFormat is not in this browser yet.";
      return;
    }
    out.textContent = new Intl.DurationFormat("en", { style }).format(duration);
  }

  document.querySelectorAll("button[data-style]").forEach((btn) => {
    btn.addEventListener("click", () => render(btn.dataset.style));
  });
  render("long");
</script>
`,
      `
.result { margin:0; font-size:1.125rem; text-align:center; min-height:2.5rem; }
`,
    ),
  },
  inert: {
    height: 260,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem; width:100%; max-width:340px;">
  <button id="toggle">Open the panel</button>
  <div id="page" class="page">
    <p class="demo-hint" style="margin:0 0 0.5rem;">the rest of the page</p>
    <button>Nav</button>
    <button>Settings</button>
    <a href="#">A link</a>
  </div>
  <div id="panel" class="panel" hidden>
    <button>Inside the panel</button>
    <button id="close">Close</button>
  </div>
  <p id="hint" class="demo-hint" style="margin:0; text-align:center;">Open it, then press Tab: focus never reaches the buttons above.</p>
</div>
<script>
  const page = document.getElementById("page");
  const panel = document.getElementById("panel");
  const toggle = document.getElementById("toggle");

  // Without inert the demo would look like it works and quietly not trap
  // focus, which is the one thing it is here to show. Say so instead.
  if (!("inert" in HTMLElement.prototype)) {
    document.getElementById("hint").textContent =
      "This browser has no inert yet, so focus would still reach the buttons above.";
  }

  function setOpen(open) {
    panel.hidden = !open;
    page.inert = open;
    toggle.inert = open;
    // Focus has to come back out with the panel, or closing it strands the
    // keyboard on a hidden button.
    if (open) panel.querySelector("button").focus();
    else toggle.focus();
  }

  toggle.addEventListener("click", () => setOpen(true));
  document.getElementById("close").addEventListener("click", () => setOpen(false));
</script>
`,
      `
.page, .panel { width:100%; border:1px solid var(--c-border); border-radius:0.5rem; padding:0.75rem; background:var(--c-bg-subtle); display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center; }
/* Author display:flex outranks the UA [hidden] rule, so restate it. */
.panel[hidden] { display:none; }
.page { flex-direction:column; align-items:flex-start; }
.page[inert] { opacity:0.4; }
a { color:var(--c-accent); }
`,
    ),
  },
  "custom-highlight": {
    height: 250,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; gap:0.625rem; width:100%; max-width:360px;">
  <input id="q" value="scroll" aria-label="Search term" />
  <p id="text">Scroll snap, scroll markers and scroll buttons turn a scroll container into a carousel without a single scroll listener.</p>
  <p class="demo-hint" style="margin:0;">The paragraph is still one text node. Nothing was wrapped.</p>
</div>
<script>
  const input = document.getElementById("q");
  const node = document.getElementById("text").firstChild;

  function render() {
    if (!CSS.highlights) return;
    CSS.highlights.delete("search");
    const query = input.value.toLowerCase();
    if (query === "") return;

    const text = node.textContent.toLowerCase();
    const ranges = [];
    let from = 0;
    for (;;) {
      const index = text.indexOf(query, from);
      if (index === -1) break;
      const range = new Range();
      range.setStart(node, index);
      range.setEnd(node, index + query.length);
      ranges.push(range);
      from = index + query.length;
    }
    if (ranges.length > 0) {
      CSS.highlights.set("search", new Highlight(...ranges));
    }
  }

  input.addEventListener("input", render);
  render();
</script>
`,
      `
input { font:inherit; width:100%; padding:0.5rem 0.625rem; color:var(--c-fg); background:var(--c-bg-subtle); border:1px solid var(--c-border); border-radius:0.375rem; }
#text { margin:0; color:var(--c-fg-muted); }
::highlight(search) { background-color:oklch(80% 0.15 90); color:oklch(20% 0.02 90); }
@supports not (selector(::highlight(x))) {
  #text::after { content:" (custom highlights are not in this browser yet)"; color:var(--c-fg-muted); font-style:italic; }
}
`,
    ),
  },
  "aspect-ratio": {
    height: 180,
    html: wrapDemo(
      `
<div style="display:flex; gap:1.25rem; flex-wrap:wrap; justify-content:center;">
  <div class="box demo-swatch" style="width:180px; aspect-ratio:16/9;">16 / 9</div>
  <div class="box demo-swatch" style="width:110px; aspect-ratio:1;">1 / 1</div>
</div>
`,
      `
.box { border-radius:0.5rem; display:flex; align-items:center; justify-content:center; font-size:0.75rem; color:var(--c-fg-muted); }
`,
    ),
  },

  "dialog-element": {
    // Tall enough to fit the opened dialog too, not just the trigger
    // button: an iframe clips its content to its own box, so a dialog
    // that pops open taller than the iframe would get cut off.
    height: 260,
    html: wrapDemo(
      `
<div>
  <button id="open">Delete this project?</button>
  <dialog id="confirm">
    <form method="dialog" style="display:flex; flex-direction:column; gap:0.75rem; min-width:220px; margin:0;">
      <p style="margin:0;">Delete this project?</p>
      <div style="display:flex; gap:0.5rem; justify-content:flex-end;">
        <button value="cancel">Cancel</button>
        <button value="confirm" style="background:var(--c-accent); border-color:var(--c-accent); color:var(--c-bg);">Delete</button>
      </div>
    </form>
  </dialog>
</div>
<script>
  document.getElementById("open").addEventListener("click", () => {
    document.getElementById("confirm").showModal();
  });
</script>
`,
      `
dialog { border:1px solid var(--c-border); border-radius:0.5rem; background:var(--c-bg-subtle); color:var(--c-fg); padding:1.25rem; }
dialog::backdrop { background: rgb(0 0 0 / 0.5); backdrop-filter: blur(2px); }
`,
    ),
  },

  "exclusive-accordion": {
    height: 280,
    html: wrapDemo(
      `
<div style="width:260px; display:flex; flex-direction:column; gap:0.5rem;">
  <details name="demo-group" open>
    <summary>What is Baseline?</summary>
    <p>A shared set of features every major browser supports.</p>
  </details>
  <details name="demo-group">
    <summary>Why CSS over JS?</summary>
    <p>Less code shipped, and the browser already does the work.</p>
  </details>
  <details name="demo-group">
    <summary>Is this a polyfill?</summary>
    <p>No. This is the browser's own behavior for the name attribute.</p>
  </details>
</div>
`,
      `
details { border:1px solid var(--c-border); border-radius:0.375rem; padding:0.5rem 0.75rem; background:var(--c-bg-subtle); }
summary { cursor:pointer; }
details p { margin: 0.5rem 0 0; color: var(--c-fg-muted); font-size: 0.875rem; }
`,
    ),
  },

  "sticky-positioning": {
    height: 220,
    html: wrapDemo(
      `
<div class="scroller demo-scroll">
  <div class="sticky-header">Scroll me &darr;</div>
  <div style="padding:0.75rem; display:flex; flex-direction:column; gap:0.75rem; color:var(--c-fg-muted); font-size:0.875rem;">
    <p style="margin:0;">Row one</p>
    <p style="margin:0;">Row two</p>
    <p style="margin:0;">Row three</p>
    <p style="margin:0;">Row four</p>
    <p style="margin:0;">Row five</p>
    <p style="margin:0;">Row six</p>
    <p style="margin:0;">Row seven</p>
  </div>
</div>
`,
      `
.scroller { width:240px; height:180px; }
.sticky-header { position:sticky; top:0; background:var(--c-accent); color:var(--c-bg); padding:0.5rem 0.75rem; font-size:0.8125rem; font-weight:600; }
`,
    ),
  },

  "text-wrap-balance": {
    height: 200,
    html: wrapDemo(`
<div style="display:flex; gap:2rem; flex-wrap:wrap; justify-content:center; max-width:480px;">
  <div style="width:200px;">
    <p class="demo-hint" style="margin-bottom:0.5rem;">default wrapping</p>
    <h3 style="margin:0; font-size:1.25rem; line-height:1.25;">Find the CSS that replaces your JavaScript dependency</h3>
  </div>
  <div style="width:200px;">
    <p class="demo-hint" style="margin-bottom:0.5rem;">text-wrap: balance</p>
    <h3 style="margin:0; font-size:1.25rem; line-height:1.25; text-wrap:balance;">Find the CSS that replaces your JavaScript dependency</h3>
  </div>
</div>
`),
  },

  "carousel-scroll-markers": {
    height: 200,
    html: wrapDemo(
      `
<div>
  <div class="carousel">
    <div class="slide demo-swatch">1</div>
    <div class="slide demo-swatch">2</div>
    <div class="slide demo-swatch">3</div>
    <div class="slide demo-swatch">4</div>
  </div>
  <p class="demo-hint" style="margin-top:0.5rem; text-align:center;">Drag or scroll horizontally &rarr;</p>
</div>
`,
      `
.carousel { display:flex; gap:0.75rem; overflow-x:auto; scroll-snap-type:x mandatory; width:240px; padding-bottom:0.25rem; }
.slide { flex:0 0 200px; height:110px; border-radius:0.5rem; scroll-snap-align:center; display:flex; align-items:center; justify-content:center; font-size:1.5rem; color:var(--c-fg); }
`,
    ),
  },

  "css-color-functions": {
    height: 260,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:1rem;">
  <div style="display:flex; gap:1.5rem;">
    <label style="display:flex; flex-direction:column; align-items:center; gap:0.375rem; font-size:0.75rem; color:var(--c-fg-muted);">
      Color A
      <input type="color" id="color-a" value="#3b82f6" style="width:44px; height:32px; border:none; background:none; cursor:pointer;">
    </label>
    <label style="display:flex; flex-direction:column; align-items:center; gap:0.375rem; font-size:0.75rem; color:var(--c-fg-muted);">
      Color B
      <input type="color" id="color-b" value="#f97316" style="width:44px; height:32px; border:none; background:none; cursor:pointer;">
    </label>
  </div>
  <div id="mix" class="swatch"></div>
  <p class="demo-hint" style="font-family:var(--font-mono, monospace);">color-mix(in oklch, A 50%, B)</p>
</div>
<script>
  const a = document.getElementById("color-a");
  const b = document.getElementById("color-b");
  const mix = document.getElementById("mix");
  function update() {
    mix.style.background = "color-mix(in oklch, " + a.value + " 50%, " + b.value + ")";
  }
  a.addEventListener("input", update);
  b.addEventListener("input", update);
  update();
</script>
`,
      `
.swatch { width:180px; height:60px; border-radius:0.5rem; border:1px solid var(--c-border); }
`,
    ),
  },

  "container-queries": {
    height: 200,
    html: wrapDemo(
      `
<div>
  <div class="resizer demo-resizer">
    <div class="card">Card content</div>
  </div>
  <p class="demo-hint" style="margin-top:0.5rem;">Drag the corner to resize &#8600;</p>
</div>
`,
      `
.resizer { width:150px; min-width:110px; max-width:280px; height:70px; padding:0.5rem; }
.card { background:var(--c-bg); border:1px solid var(--c-border); border-radius:0.375rem; padding:0.5rem; font-size:0.8125rem; height:100%; box-sizing:border-box; display:flex; align-items:center; }
@container (min-width: 220px) { .card { background:var(--c-accent); color:var(--c-bg); font-weight:600; border-color:var(--c-accent); } }
`,
    ),
  },

  "discrete-transitions": {
    height: 160,
    html: wrapDemo(
      `
<div>
  <button id="toggle-toast">Toggle</button>
  <div id="toast" class="toast" hidden>Enter and exit, no JS animation</div>
</div>
<script>
  const toast = document.getElementById("toast");
  document.getElementById("toggle-toast").addEventListener("click", () => {
    toast.hidden = !toast.hidden;
  });
</script>
`,
      `
.toast { margin-top:0.75rem; padding:0.5rem 0.75rem; border-radius:0.375rem; background:var(--c-accent); color:var(--c-bg); font-size:0.8125rem; opacity:1; translate:0 0; transition: opacity 0.3s, translate 0.3s, display 0.3s allow-discrete; }
@starting-style { .toast:not([hidden]) { opacity:0; translate:0 0.5rem; } }
.toast[hidden] { display:none; opacity:0; translate:0 0.5rem; }
`,
    ),
  },

  "field-sizing": {
    height: 160,
    html: wrapDemo(
      `
<textarea class="autosize" placeholder="Type to see it grow">Field-sizing: content</textarea>
`,
      `
.autosize { field-sizing:content; min-height:2.25rem; max-height:8rem; width:220px; padding:0.5rem 0.75rem; border-radius:0.375rem; border:1px solid var(--c-border); background:var(--c-bg); color:var(--c-fg); font:inherit; resize:none; }
`,
    ),
  },

  "fluid-type-clamp": {
    height: 180,
    html: wrapDemo(
      `
<div>
  <div class="resizer demo-resizer">
    <p class="fluid">Fluid headline</p>
  </div>
  <p class="demo-hint" style="margin-top:0.5rem;">Drag the corner to resize &#8600;</p>
</div>
`,
      `
.resizer { width:260px; min-width:140px; max-width:360px; height:70px; padding:0.5rem 0.75rem; display:flex; align-items:center; }
.fluid { margin:0; font-size:clamp(1.1rem, 0.85rem + 2cqi, 2.25rem); font-weight:700; line-height:1.15; }
`,
    ),
  },

  "height-auto-animation": {
    height: 180,
    html: wrapDemo(
      `
<div>
  <button id="toggle-panel">Toggle details</button>
  <div id="panel" class="panel">
    <div class="panel-inner">This animates from 0 to its natural height and back. No JS measures anything.</div>
  </div>
</div>
<script>
  document.getElementById("toggle-panel").addEventListener("click", () => {
    document.getElementById("panel").toggleAttribute("data-open");
  });
</script>
`,
      `
:root { interpolate-size: allow-keywords; }
.panel { height:0; overflow:hidden; transition:height 0.3s ease; }
.panel[data-open] { height:auto; }
.panel-inner { padding-top:0.75rem; font-size:0.8125rem; color:var(--c-fg-muted); width:220px; }
`,
    ),
  },

  "css-masonry": {
    height: 220,
    html: wrapDemo(
      `
<div class="masonry">
  <div class="item demo-swatch" style="height:50px;"></div>
  <div class="item demo-swatch" style="height:85px;"></div>
  <div class="item demo-swatch" style="height:40px;"></div>
  <div class="item demo-swatch" style="height:70px;"></div>
</div>
`,
      `
.masonry { display:grid-lanes; grid-template-columns:repeat(2, 100px); gap:0.625rem; }
.item { border-radius:0.375rem; }
/* Only Safari ships grid lanes today, so without this fallback
   the live example renders as a plain grid with dead space under the
   shorter item in each row, which reads as a bug rather than a demo. */
@supports not (display: grid-lanes) {
  .masonry { display:block; columns:100px 2; column-gap:0.625rem; }
  .item { break-inside:avoid; margin-bottom:0.625rem; }
}
`,
    ),
  },

  "popover-anchor-positioning": {
    height: 160,
    html: wrapDemo(
      `
<button popovertarget="menu" id="trigger">Open</button>
<div popover id="menu">Anchored content</div>
`,
      `
#trigger { anchor-name: --trigger; }
#menu {
  margin: 0;
  position: absolute;
  position-anchor: --trigger;
  top: anchor(bottom);
  left: anchor(left);
  margin-top: 0.5rem;
  position-try-fallbacks: flip-block;
  border: 1px solid var(--c-border);
  border-radius: 0.5rem;
  background: var(--c-bg-subtle);
  color: var(--c-fg);
  padding: 0.625rem 0.875rem;
  font-size: 0.8125rem;
}
`,
    ),
  },

  "scroll-driven-animations": {
    height: 220,
    html: wrapDemo(
      `
<div class="scroller demo-scroll">
  <div class="spacer-top">Scroll down &darr;</div>
  <div class="reveal">I fade and rise as I enter view</div>
  <div class="spacer-bottom"></div>
</div>
`,
      `
.scroller { width:240px; height:180px; }
.spacer-top { height:130px; display:flex; align-items:center; justify-content:center; color:var(--c-fg-faint); font-size:0.8125rem; }
.reveal { margin:1rem; padding:1rem; background:var(--c-accent); color:var(--c-bg); border-radius:0.5rem; text-align:center; font-size:0.8125rem; animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 100%; }
.spacer-bottom { height:120px; }
@keyframes rise { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
`,
    ),
  },

  "overscroll-behavior": {
    height: 200,
    html: wrapDemo(
      `
<div>
  <div class="drawer demo-scroll">
    <p style="margin:0 0 0.5rem;">Scroll to the end</p>
    <p>Row one</p><p>Row two</p><p>Row three</p><p>Row four</p><p>Row five</p>
  </div>
  <p class="demo-hint" style="margin-top:0.5rem;">overscroll-behavior: contain stops the scroll chaining to the page behind</p>
</div>
`,
      `
.drawer { width:220px; height:120px; overscroll-behavior:contain; padding:0.5rem 0.75rem; font-size:0.8125rem; color:var(--c-fg-muted); }
.drawer p { margin:0.5rem 0; }
`,
    ),
  },

  "customizable-select": {
    height: 160,
    html: wrapDemo(
      `
<select>
  <button>
    <selectedcontent></selectedcontent>
  </button>
  <option value="de"><span aria-hidden="true">DE</span> Germany</option>
  <option value="at"><span aria-hidden="true">AT</span> Austria</option>
  <option value="ch"><span aria-hidden="true">CH</span> Switzerland</option>
</select>
`,
      `
select, select::picker(select) { appearance: base-select; }
select { border:1px solid var(--c-border); border-radius:0.375rem; background:var(--c-bg-subtle); color:var(--c-fg); padding:0.375rem 0.625rem; font:inherit; }
select::picker(select) { border-radius:0.5rem; padding:0.25rem; border:1px solid var(--c-border); background:var(--c-bg-subtle); }
option { padding:0.375rem 0.5rem; border-radius:0.25rem; }
option:checked { background:var(--c-accent); color:var(--c-bg); }
`,
    ),
  },

  "styled-scrollbars": {
    height: 200,
    html: wrapDemo(
      `
<div class="scroller demo-scroll">
  <p>Row one</p><p>Row two</p><p>Row three</p><p>Row four</p><p>Row five</p><p>Row six</p><p>Row seven</p>
</div>
`,
      `
.scroller { width:200px; height:160px; scrollbar-width:thin; scrollbar-color:var(--c-accent) var(--c-bg-subtle); padding:0.5rem 0.75rem; font-size:0.8125rem; color:var(--c-fg-muted); }
.scroller p { margin:0.5rem 0; }
`,
    ),
  },

  "smooth-scroll": {
    height: 220,
    html: wrapDemo(
      `
<div style="width:240px;">
  <nav class="tabs">
    <a href="#s1">One</a>
    <a href="#s2">Two</a>
    <a href="#s3">Three</a>
  </nav>
  <div class="scroller demo-scroll">
    <section id="s1">Section one</section>
    <section id="s2">Section two</section>
    <section id="s3">Section three</section>
  </div>
</div>
<script>
  // A sandboxed srcdoc document without allow-same-origin inherits its base
  // URL from the parent page, so a plain href="#id" resolves against that
  // parent URL instead of this document and navigates the frame away on
  // click. Scrolling manually sidesteps that and still honours
  // scroll-behavior: smooth on the scroller, the actual technique this
  // demo is showing.
  document.querySelectorAll(".tabs a").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.getElementById(link.getAttribute("href").slice(1));
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
</script>
`,
      `
.tabs { display:flex; gap:0.5rem; margin-bottom:0.5rem; }
.tabs a { padding:0.25rem 0.625rem; border:1px solid var(--c-border); border-radius:999px; font-size:0.75rem; text-decoration:none; color:var(--c-fg-muted); }
.tabs a:hover { color:var(--c-fg); border-color:var(--c-accent); }
.scroller { height:120px; scroll-behavior:smooth; }
.scroller section { height:120px; scroll-margin-top:0.5rem; display:flex; align-items:center; justify-content:center; font-size:0.8125rem; color:var(--c-fg-muted); }
.scroller section:nth-child(odd) { background:var(--c-bg-subtle); }
`,
    ),
  },

  "text-box-trim": {
    height: 200,
    html: wrapDemo(`
<div style="display:flex; gap:2rem; flex-wrap:wrap; justify-content:center;">
  <div style="width:170px;">
    <p class="demo-hint" style="margin-bottom:0.5rem;">default leading</p>
    <h3 style="margin:0; padding:0.5rem; background:var(--c-bg); outline:1px dashed var(--c-border); font-size:1.5rem; line-height:1.2;">Fixed aspect ratios</h3>
  </div>
  <div style="width:170px;">
    <p class="demo-hint" style="margin-bottom:0.5rem;">text-box-trim: both</p>
    <h3 style="margin:0; padding:0.5rem; background:var(--c-bg); outline:1px dashed var(--c-border); font-size:1.5rem; line-height:1.2; text-box-trim:both; text-box-edge:cap alphabetic;">Fixed aspect ratios</h3>
  </div>
</div>
`),
  },

  "view-transitions": {
    height: 200,
    html: wrapDemo(
      `
<div>
  <button id="swap">Swap</button>
  <div id="stage" class="stage">
    <div class="tile tile-a">A</div>
  </div>
</div>
<script>
  let showingA = true;
  const stage = document.getElementById("stage");
  document.getElementById("swap").addEventListener("click", () => {
    const render = () => {
      showingA = !showingA;
      stage.innerHTML = showingA
        ? '<div class="tile tile-a">A</div>'
        : '<div class="tile tile-b">B</div>';
    };
    if (document.startViewTransition) {
      document.startViewTransition(render);
    } else {
      render();
    }
  });
</script>
`,
      `
.stage { margin-top:0.75rem; }
.tile { width:120px; height:80px; border-radius:0.5rem; display:flex; align-items:center; justify-content:center; font-size:1.25rem; color:var(--c-fg); view-transition-name:tile; }
.tile-a { background:linear-gradient(135deg, var(--c-accent), var(--c-bg-subtle)); }
.tile-b { background:linear-gradient(135deg, var(--c-bg-subtle), var(--c-accent)); }
`,
    ),
  },

  "lazy-loading": {
    height: 220,
    html: wrapDemo(
      `
<div class="scroller demo-scroll">
  <p class="demo-hint" style="margin-bottom:0.75rem;">Scroll down. Each image below carries loading="lazy".</p>
  <img class="ph" loading="eager" src="${SOLID}" alt="Above the fold, loads eagerly" />
  <img class="ph" loading="lazy" src="${SOLID}" alt="Deferred" />
  <img class="ph" loading="lazy" src="${SOLID}" alt="Deferred" />
  <img class="ph" loading="lazy" src="${SOLID}" alt="Deferred" />
  <p class="demo-hint" style="margin-bottom:0.75rem;">This frame is too small to show a fetch deferring.
  Open devtools on a live page to see it wait.</p>
</div>
`,
      `
.scroller { width:240px; height:180px; padding:0.75rem; }
.ph { display:block; width:100%; height:70px; border-radius:0.375rem; margin-bottom:0.75rem; }
`,
    ),
  },

  "abort-controller": {
    height: 170,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.875rem;">
  <div style="display:flex; gap:0.5rem;">
    <button id="start">Start task</button>
    <button id="cancel" disabled>Cancel</button>
  </div>
  <p id="status" class="demo-hint" data-state="idle">idle</p>
</div>
<script>
  const startBtn = document.getElementById("start");
  const cancelBtn = document.getElementById("cancel");
  const status = document.getElementById("status");
  let controller = null;

  function setStatus(text, state) {
    status.textContent = text;
    status.dataset.state = state;
  }

  function run() {
    controller = new AbortController();
    const signal = controller.signal;
    startBtn.disabled = true;
    cancelBtn.disabled = false;

    let remaining = 3;
    setStatus("pending, " + remaining + "s left", "pending");
    const tick = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) setStatus("pending, " + remaining + "s left", "pending");
    }, 1000);

    const timeout = setTimeout(() => {
      clearInterval(tick);
      setStatus("done", "done");
      startBtn.disabled = false;
      cancelBtn.disabled = true;
    }, 3000);

    signal.addEventListener("abort", () => {
      clearTimeout(timeout);
      clearInterval(tick);
      setStatus("cancelled", "cancelled");
      startBtn.disabled = false;
      cancelBtn.disabled = true;
    });
  }

  startBtn.addEventListener("click", run);
  cancelBtn.addEventListener("click", () => controller && controller.abort());
</script>
`,
      `
button:disabled { opacity: 0.4; cursor: default; border-color: var(--c-border); }
#status { font-family: ui-monospace, monospace; font-size: 0.8125rem; min-height: 1.25rem; }
#status[data-state="pending"] { color: var(--c-accent); }
#status[data-state="done"] { color: var(--c-fg); }
#status[data-state="cancelled"] { color: var(--c-fg-muted); }
`,
    ),
  },

  "broadcast-channel": {
    height: 220,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div class="tabs">
    <div class="tab">
      <span class="tab-label">Tab A</span>
      <span class="count" id="count-a">0</span>
      <button id="add-a">Add to cart</button>
    </div>
    <div class="tab">
      <span class="tab-label">Tab B</span>
      <span class="count" id="count-b">0</span>
      <button id="add-b">Add to cart</button>
    </div>
  </div>
  <p class="demo-hint" style="text-align:center;">Two separate BroadcastChannel instances, same channel name</p>
</div>
<script>
  let valueA = 0;
  let valueB = 0;
  const displayA = document.getElementById("count-a");
  const displayB = document.getElementById("count-b");
  const channelA = new BroadcastChannel("cart-updates");
  const channelB = new BroadcastChannel("cart-updates");

  document.getElementById("add-a").addEventListener("click", () => {
    valueA++;
    displayA.textContent = valueA;
    channelA.postMessage({ itemCount: valueA });
  });
  document.getElementById("add-b").addEventListener("click", () => {
    valueB++;
    displayB.textContent = valueB;
    channelB.postMessage({ itemCount: valueB });
  });
  channelB.onmessage = (event) => {
    valueB = event.data.itemCount;
    displayB.textContent = valueB;
  };
  channelA.onmessage = (event) => {
    valueA = event.data.itemCount;
    displayA.textContent = valueA;
  };
</script>
`,
      `
.tabs { display:flex; gap:0.875rem; }
.tab { width:130px; border:1px solid var(--c-border); border-radius:0.5rem; padding:0.875rem 0.75rem; display:flex; flex-direction:column; align-items:center; gap:0.625rem; background:var(--c-bg-subtle); }
.tab-label { font-size:0.6875rem; text-transform:uppercase; letter-spacing:0.04em; color:var(--c-fg-muted); }
.count { font-size:1.75rem; font-weight:700; font-variant-numeric:tabular-nums; }
`,
    ),
  },

  "structured-clone": {
    height: 260,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem;">
    <button id="clone">structuredClone()</button>
    <button id="mutate">Push to original.tags</button>
  </div>
  <div class="panels">
    <div class="panel">
      <p class="demo-hint" style="margin-bottom:0.375rem;">original</p>
      <pre id="original" class="json"></pre>
    </div>
    <div class="panel">
      <p class="demo-hint" style="margin-bottom:0.375rem;">clone</p>
      <pre id="clone-out" class="json" data-empty="true">not cloned yet</pre>
    </div>
  </div>
</div>
<script>
  const original = { name: "cart", tags: ["sale"] };
  let clone = null;
  const originalEl = document.getElementById("original");
  const cloneEl = document.getElementById("clone-out");

  function render() {
    originalEl.textContent = JSON.stringify(original, null, 2);
    if (clone) {
      cloneEl.textContent = JSON.stringify(clone, null, 2);
      cloneEl.dataset.empty = "false";
    } else {
      cloneEl.textContent = "not cloned yet";
      cloneEl.dataset.empty = "true";
    }
  }

  document.getElementById("clone").addEventListener("click", () => {
    clone = structuredClone(original);
    render();
  });
  document.getElementById("mutate").addEventListener("click", () => {
    original.tags.push("new");
    render();
  });
  render();
</script>
`,
      `
.panels { display:flex; gap:0.875rem; }
.panel { width:150px; border:1px solid var(--c-border); border-radius:0.5rem; padding:0.625rem 0.75rem; background:var(--c-bg-subtle); }
.json { margin:0; font-family:ui-monospace, monospace; font-size:0.75rem; color:var(--c-fg-muted); white-space:pre-wrap; word-break:break-word; min-height:3.5rem; }
#clone-out[data-empty="true"] { color: var(--c-fg-muted); font-style: italic; }
`,
    ),
  },

  "content-visibility": {
    height: 280,
    html: wrapDemo(
      `
<div>
  <div class="scroller demo-scroll">
    <div class="row">Row 1</div>
    <div class="row">Row 2</div>
    <div class="row">Row 3</div>
    <div class="row">Row 4</div>
    <div class="row">Row 5</div>
    <div class="row">Row 6</div>
    <div class="row">Row 7</div>
    <div class="row">Row 8</div>
    <div class="row">Row 9</div>
    <div class="row">Row 10</div>
    <div class="row">Row 11</div>
    <div class="row">Row 12</div>
  </div>
  <p class="demo-hint" style="margin-top:0.5rem;">Each row below carries content-visibility: auto. Off-screen rows skip layout and paint until they near view. This frame is too small to show the saved work; open devtools' rendering panel on a live page to see it.</p>
</div>
`,
      `
.scroller { width:260px; height:170px; padding:0.75rem; }
.row { content-visibility:auto; contain-intrinsic-size:auto 44px; height:44px; margin-bottom:0.5rem; border-radius:0.375rem; background:var(--c-bg-subtle); display:flex; align-items:center; padding:0 0.75rem; font-size:0.8125rem; color:var(--c-fg-muted); }
`,
    ),
  },

  "line-clamp": {
    height: 200,
    html: wrapDemo(
      `
<div style="display:flex; gap:1.5rem; flex-wrap:wrap; justify-content:center;">
  <div style="width:180px;">
    <p class="demo-hint" style="margin-bottom:0.5rem;">overflow: hidden</p>
    <p class="card overflowing">The library measures rendered line height in JavaScript and cuts the string by hand, re-running on every resize and font load.</p>
  </div>
  <div style="width:180px;">
    <p class="demo-hint" style="margin-bottom:0.5rem;">-webkit-line-clamp: 3</p>
    <p class="card clamped">The library measures rendered line height in JavaScript and cuts the string by hand, re-running on every resize and font load.</p>
  </div>
</div>
`,
      `
.card { width:180px; padding:0.625rem; border:1px solid var(--c-border); border-radius:0.375rem; background:var(--c-bg-subtle); font-size:0.8125rem; color:var(--c-fg-muted); margin:0; }
.overflowing { height:4.7em; overflow:hidden; }
.clamped { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; overflow:hidden; }
`,
    ),
  },

  "resizable-panels": {
    height: 180,
    html: wrapDemo(
      `
<div>
  <div class="panel demo-resizer">Sidebar content</div>
  <p class="demo-hint" style="margin-top:0.5rem;">Drag the corner to resize &#8600;</p>
</div>
`,
      `
.panel { width:160px; min-width:110px; max-width:280px; height:110px; padding:0.625rem 0.75rem; background:var(--c-bg-subtle); font-size:0.8125rem; color:var(--c-fg-muted); }
`,
    ),
  },

  "date-time-input": {
    height: 180,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; gap:1rem; width:220px;">
  <label class="field">
    Departure date
    <input type="date" min="2024-01-01" required>
  </label>
  <label class="field">
    Departure time
    <input type="time" required>
  </label>
</div>
`,
      `
.field { display:flex; flex-direction:column; gap:0.375rem; font-size:0.8125rem; color:var(--c-fg-muted); }
.field input { font:inherit; color:var(--c-fg); background:var(--c-bg-subtle); border:1px solid var(--c-border); border-radius:0.375rem; padding:0.375rem 0.625rem; color-scheme:dark; }
.field input:hover { border-color:var(--c-accent); }
.field input:focus-visible { outline:2px solid var(--c-accent); outline-offset:1px; }
`,
    ),
  },

  "intersection-observer": {
    height: 240,
    html: wrapDemo(
      `
<div>
  <div class="scroller demo-scroll">
    <div class="spacer-top">Scroll down &darr;</div>
    <div id="target" class="target">Target element</div>
    <div class="spacer-bottom"></div>
  </div>
  <p class="demo-hint" id="status" style="margin-top:0.5rem;">visible: no</p>
</div>
<script>
  const target = document.getElementById("target");
  const status = document.getElementById("status");
  const scroller = target.closest(".scroller");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      status.textContent = "visible: " + (entry.isIntersecting ? "yes" : "no");
      target.classList.toggle("in-view", entry.isIntersecting);
    }
  }, { root: scroller, threshold: 0.5 });
  observer.observe(target);
</script>
`,
      `
.scroller { width:240px; height:160px; }
.spacer-top { height:210px; display:flex; align-items:center; justify-content:center; color:var(--c-fg-faint); font-size:0.8125rem; }
.spacer-bottom { height:140px; }
.target { margin:0 1rem; padding:1rem; text-align:center; border-radius:0.5rem; background:var(--c-bg-subtle); border:1px solid var(--c-border); font-size:0.8125rem; transition: background 0.2s, border-color 0.2s, color 0.2s; }
.target.in-view { background:var(--c-accent); color:var(--c-bg); border-color:var(--c-accent); }
`,
    ),
  },

  "page-visibility": {
    height: 160,
    html: wrapDemo(
      `
<div style="text-align:center;">
  <p class="demo-hint" style="margin-bottom:0.75rem;">Switch to another tab, then come back.</p>
  <div id="state" class="state">visible</div>
</div>
<script>
  const state = document.getElementById("state");
  function render() {
    state.textContent = document.visibilityState;
    state.classList.toggle("hidden-state", document.visibilityState === "hidden");
  }
  document.addEventListener("visibilitychange", render);
  render();
</script>
`,
      `
.state { display:inline-block; padding:0.5rem 1rem; border-radius:0.375rem; background:var(--c-accent); color:var(--c-bg); font-family:var(--font-mono, monospace); font-size:0.875rem; font-weight:600; }
.state.hidden-state { background:var(--c-bg-subtle); color:var(--c-fg-muted); border:1px solid var(--c-border); }
`,
    ),
  },

  "speech-synthesis": {
    height: 140,
    html: wrapDemo(
      `
<div style="text-align:center;">
  <button id="speak">Speak</button>
  <p class="demo-hint" id="status" style="margin-top:0.75rem;">idle</p>
</div>
<script>
  const status = document.getElementById("status");
  document.getElementById("speak").addEventListener("click", () => {
    if (typeof speechSynthesis === "undefined") {
      status.textContent = "not available here";
      return;
    }
    const utterance = new SpeechSynthesisUtterance("The browser can read this aloud.");
    utterance.onstart = () => { status.textContent = "speaking..."; };
    utterance.onend = () => { status.textContent = "idle"; };
    utterance.onerror = (e) => { status.textContent = "blocked: " + e.error; };
    speechSynthesis.speak(utterance);
  });
</script>
`,
    ),
  },

  clipboard: {
    height: 150,
    html: wrapDemo(`
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <code class="demo-hint" style="font-size:0.9375rem; color:var(--c-fg);">const text = "npm uninstall clipboard-copy";</code>
  <button id="copy">Copy</button>
</div>
<script>
  const btn = document.getElementById("copy");
  const original = btn.textContent;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("npm uninstall clipboard-copy");
      btn.textContent = "Copied";
    } catch (e) {
      btn.textContent = "Couldn't copy";
    }
    setTimeout(() => { btn.textContent = original; }, 1500);
  });
</script>
`),
  },

  fullscreen: {
    height: 220,
    // The `allow` attribute is the real grant. There is no "allow-fullscreen"
    // sandbox token, so setting one only earned a console warning on every
    // page carrying this demo.
    allow: "fullscreen",
    html: wrapDemo(
      `
<div>
  <div id="stage" class="stage">Preview</div>
  <button id="toggle" style="margin-top:0.75rem;">Fullscreen</button>
  <p class="demo-hint" style="margin-top:0.5rem;">Fills this frame, not your whole screen. A nested demo can't take over the real display.</p>
</div>
<script>
  const stage = document.getElementById("stage");
  const btn = document.getElementById("toggle");
  btn.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await stage.requestFullscreen();
        btn.textContent = "Exit fullscreen";
      } else {
        await document.exitFullscreen();
        btn.textContent = "Fullscreen";
      }
    } catch (e) {
      btn.textContent = "Not available here";
    }
  });
</script>
`,
      `
.stage { width:220px; height:90px; border-radius:0.5rem; display:flex; align-items:center; justify-content:center; background:var(--c-accent); color:var(--c-bg); font-weight:600; }
.stage:fullscreen { width:100%; height:100%; border-radius:0; }
`,
    ),
  },

  "screen-wake-lock": {
    height: 160,
    allow: "screen-wake-lock",
    html: wrapDemo(`
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <button id="toggle">Request lock</button>
  <p id="status" class="demo-hint">Screen can sleep normally</p>
</div>
<script>
  let lock = null;
  const btn = document.getElementById("toggle");
  const status = document.getElementById("status");
  btn.addEventListener("click", async () => {
    if (lock) { await lock.release(); return; }
    try {
      lock = await navigator.wakeLock.request("screen");
      status.textContent = "Locked: this tab won't let the screen sleep";
      btn.textContent = "Release lock";
      lock.addEventListener("release", () => {
        status.textContent = "Screen can sleep normally";
        btn.textContent = "Request lock";
        lock = null;
      });
    } catch (e) {
      status.textContent = "Not available in this embed";
    }
  });
</script>
`),
  },

  "web-share": {
    height: 280,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <button disabled>Share</button>
  <p class="demo-hint" style="max-width:220px; text-align:center;">Calls the OS's real share sheet. Rendering it here would just pop a native dialog over this page, so this mocks what the visitor sees.</p>
  <div class="sheet">
    <div class="sheet-row">Messages</div>
    <div class="sheet-row">Mail</div>
    <div class="sheet-row">Copy Link</div>
  </div>
</div>
`,
      `
.sheet { width:200px; border:1px solid var(--c-border); border-radius:0.5rem; overflow:hidden; }
.sheet-row { padding:0.5rem 0.75rem; font-size:0.8125rem; border-bottom:1px solid var(--c-border); }
.sheet-row:last-child { border-bottom:none; }
`,
    ),
  },

  "web-bluetooth": {
    height: 280,
    html: wrapDemo(
      `
<div style="width:260px;">
  <p class="demo-hint" style="margin-bottom:0.5rem;">Illustrative: the OS device chooser navigator.bluetooth.requestDevice() opens</p>
  <div class="chooser">
    <div class="chooser-title">Select a Bluetooth device</div>
    <div class="chooser-row">Heart Rate Monitor</div>
    <div class="chooser-row">Smart Scale 2</div>
    <div class="chooser-row">ESP32-BLE</div>
  </div>
  <p class="demo-hint" style="margin-top:0.75rem;">Real, from your browser: "bluetooth" in navigator is <span id="has-bt">checking</span></p>
</div>
<script>
  document.getElementById("has-bt").textContent = "bluetooth" in navigator ? "true" : "false";
</script>
`,
      `
.chooser { border:1px solid var(--c-border); border-radius:0.5rem; background:var(--c-bg-subtle); overflow:hidden; }
.chooser-title { padding:0.625rem 0.875rem; font-size:0.8125rem; font-weight:600; border-bottom:1px solid var(--c-border); }
.chooser-row { padding:0.625rem 0.875rem; font-size:0.8125rem; color:var(--c-fg-muted); border-bottom:1px solid var(--c-border); }
.chooser-row:last-child { border-bottom:none; }
#has-bt { color:var(--c-accent); font-family:var(--font-mono, monospace); }
`,
    ),
  },

  "speech-recognition": {
    height: 180,
    html: wrapDemo(
      `
<div style="width:240px; text-align:center;">
  <div class="mic">
    <div class="bars"><span></span><span></span><span></span><span></span><span></span></div>
  </div>
  <p class="demo-hint" style="margin-top:0.75rem;">Illustrative waveform. A live transcript needs mic access this embed can't request.</p>
  <p class="demo-hint" style="margin-top:0.5rem;">Real, from your browser: SpeechRecognition is <span id="has-sr">checking</span></p>
</div>
<script>
  document.getElementById("has-sr").textContent =
    (window.SpeechRecognition || window.webkitSpeechRecognition) ? "available" : "not available";
</script>
`,
      `
.mic { display:flex; align-items:center; justify-content:center; height:56px; }
.bars { display:flex; align-items:center; gap:4px; }
.bars span { display:block; width:5px; border-radius:3px; background:var(--c-accent); animation: wave 1.2s ease-in-out infinite; }
.bars span:nth-child(1) { height:14px; animation-delay:0s; }
.bars span:nth-child(2) { height:28px; animation-delay:0.1s; }
.bars span:nth-child(3) { height:40px; animation-delay:0.2s; }
.bars span:nth-child(4) { height:24px; animation-delay:0.3s; }
.bars span:nth-child(5) { height:16px; animation-delay:0.4s; }
#has-sr { color:var(--c-accent); font-family:var(--font-mono, monospace); }
@keyframes wave { 0%, 100% { transform:scaleY(0.4); } 50% { transform:scaleY(1); } }
`,
    ),
  },

  "resize-observer": {
    height: 200,
    html: wrapDemo(
      `
<div>
  <div class="resizer demo-resizer">
    <div class="box">
      <span id="size">150 &times; 70</span>
    </div>
  </div>
  <p class="demo-hint" style="margin-top:0.5rem;">Drag the corner to resize &#8600;</p>
</div>
<script>
  const box = document.querySelector(".box");
  const label = document.getElementById("size");
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const { inlineSize, blockSize } = entry.contentBoxSize[0];
      label.textContent = Math.round(inlineSize) + " × " + Math.round(blockSize);
    }
  });
  observer.observe(box);
</script>
`,
      `
.resizer { width:220px; min-width:120px; max-width:320px; height:110px; padding:0.5rem; }
.box { background:var(--c-bg); border:1px solid var(--c-border); border-radius:0.375rem; height:100%; box-sizing:border-box; display:flex; align-items:center; justify-content:center; font-family:ui-monospace, monospace; font-size:0.875rem; color:var(--c-accent); }
`,
    ),
  },

  "focus-visible": {
    height: 160,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.75rem;">
    <button class="fv-demo">Tab to me</button>
    <button class="fv-demo">Then click me</button>
  </div>
  <p class="demo-hint">Tab between them, then click one. Only keyboard focus gets a ring.</p>
</div>
`,
      `
.fv-demo:focus { outline: none; }
.fv-demo:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
`,
    ),
  },

  "compression-streams": {
    height: 200,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <button id="compress">Compress 2 KB of text</button>
  <p id="result" class="demo-hint">idle</p>
</div>
<script>
  const status = document.getElementById("result");
  document.getElementById("compress").addEventListener("click", async () => {
    const text = "youmightnotneed ".repeat(120);
    const original = new Blob([text]);
    try {
      const compressedStream = original.stream().pipeThrough(new CompressionStream("gzip"));
      const compressed = await new Response(compressedStream).arrayBuffer();
      status.textContent = original.size + " bytes → " + compressed.byteLength + " bytes gzipped";
    } catch (e) {
      status.textContent = "Not available here";
    }
  });
</script>
`,
    ),
  },

  "relative-time": {
    height: 180,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button data-value="-5" data-unit="minute">-5 min</button>
    <button data-value="-2" data-unit="day">-2 days</button>
    <button data-value="3" data-unit="week">+3 weeks</button>
  </div>
  <p id="result" class="demo-hint" style="font-family:var(--font-mono, monospace); font-size:0.9375rem; color:var(--c-fg);">pick one</p>
</div>
<script>
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const result = document.getElementById("result");
  document.querySelectorAll("button[data-unit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      result.textContent = rtf.format(Number(btn.dataset.value), btn.dataset.unit);
    });
  });
</script>
`,
    ),
  },

  "drag-and-drop": {
    height: 220,
    html: wrapDemo(
      `
<div>
  <ul id="list" class="dnd-list">
    <li draggable="true" data-id="a">Row A</li>
    <li draggable="true" data-id="b">Row B</li>
    <li draggable="true" data-id="c">Row C</li>
  </ul>
  <p class="demo-hint" style="margin-top:0.5rem;">Drag a row to reorder</p>
</div>
<script>
  const list = document.getElementById("list");
  let dragging = null;
  let placeholder = null;

  list.addEventListener("dragstart", (e) => {
    dragging = e.target;
    placeholder = document.createElement("li");
    placeholder.className = "placeholder";
    placeholder.style.height = dragging.getBoundingClientRect().height + "px";
    dragging.after(placeholder);
    dragging.classList.add("dragging-source");
    e.dataTransfer.setData("text/plain", e.target.dataset.id);
    e.dataTransfer.effectAllowed = "move";
  });

  list.addEventListener("dragover", (e) => {
    e.preventDefault();
    const target = e.target.closest("li:not(.placeholder)");
    if (!target || target === dragging || !placeholder) return;
    const rect = target.getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    list.insertBefore(placeholder, before ? target : target.nextSibling);
  });

  list.addEventListener("drop", (e) => {
    e.preventDefault();
    if (placeholder) {
      placeholder.replaceWith(dragging);
      placeholder = null;
    }
    dragging.classList.remove("dragging-source");
  });

  list.addEventListener("dragend", () => {
    if (placeholder) {
      placeholder.remove();
      placeholder = null;
    }
    dragging?.classList.remove("dragging-source");
  });
</script>
`,
      `
.dnd-list { list-style:none; margin:0; padding:0; width:200px; display:flex; flex-direction:column; gap:0.5rem; }
.dnd-list li { padding:0.625rem 0.875rem; border:1px solid var(--c-border); border-radius:0.375rem; background:var(--c-bg-subtle); font-size:0.8125rem; cursor:grab; user-select:none; }
.dnd-list li:active { cursor:grabbing; }
.dnd-list li.dragging-source { opacity:0.35; }
.dnd-list li.placeholder { border:1.5px dashed var(--c-accent); background:transparent; padding:0; }
`,
    ),
  },

  "number-format": {
    height: 220,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button data-style="currency" data-locale="en-US">USD</button>
    <button data-style="currency" data-locale="de-DE">EUR</button>
    <button data-style="percent" data-locale="en-US">Percent</button>
    <button data-style="unit" data-locale="en-US">Unit</button>
  </div>
  <p id="result" class="demo-hint" style="font-family:var(--font-mono, monospace); font-size:0.9375rem; color:var(--c-fg);">pick a format</p>
</div>
<script>
  const result = document.getElementById("result");
  const value = 1234.5;
  document.querySelectorAll("button[data-style]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const opts = { style: btn.dataset.style };
      if (btn.dataset.style === "currency") opts.currency = btn.dataset.locale === "de-DE" ? "EUR" : "USD";
      if (btn.dataset.style === "unit") opts.unit = "kilometer-per-hour";
      if (btn.dataset.style === "percent") { }
      const formatted = new Intl.NumberFormat(
        btn.dataset.locale,
        opts,
      ).format(btn.dataset.style === "percent" ? 0.42 : value);
      result.textContent = formatted;
    });
  });
</script>
`,
    ),
  },
  "date-format": {
    height: 230,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button data-locale="en-US">en-US</button>
    <button data-locale="en-GB">en-GB</button>
    <button data-locale="de-DE">de-DE</button>
    <button data-locale="ja-JP">ja-JP</button>
  </div>
  <p id="result" class="demo-hint" style="font-family:var(--font-mono, monospace); font-size:0.9375rem; color:var(--c-fg); text-align:center;">pick a locale</p>
</div>
<script>
  const result = document.getElementById("result");
  // Fixed instant, so every locale formats the same moment and the only
  // thing that changes between buttons is the locale's own convention.
  const when = new Date("2026-09-20T13:20:00Z");
  document.querySelectorAll("button[data-locale]").forEach((btn) => {
    btn.addEventListener("click", () => {
      result.textContent = new Intl.DateTimeFormat(btn.dataset.locale, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Berlin",
      }).format(when);
    });
  });
</script>
`,
    ),
  },
  "intl-list-format": {
    height: 230,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button data-locale="en" data-type="conjunction">en, and</button>
    <button data-locale="en" data-type="disjunction">en, or</button>
    <button data-locale="de" data-type="conjunction">de, und</button>
    <button data-locale="fr" data-type="conjunction">fr, et</button>
  </div>
  <p id="result" class="demo-hint" style="font-family:var(--font-mono, monospace); font-size:0.9375rem; color:var(--c-fg); text-align:center;">pick a locale</p>
</div>
<script>
  const result = document.getElementById("result");
  const items = ["apples", "pears", "plums"];
  document.querySelectorAll("button[data-locale]").forEach((btn) => {
    btn.addEventListener("click", () => {
      result.textContent = new Intl.ListFormat(btn.dataset.locale, {
        type: btn.dataset.type,
      }).format(items);
    });
  });
</script>
`,
    ),
  },
  "intl-display-names": {
    height: 250,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button data-locale="en">English</button>
    <button data-locale="de">Deutsch</button>
    <button data-locale="ja">日本語</button>
  </div>
  <ul id="out" class="names"></ul>
</div>
<script>
  const out = document.getElementById("out");
  const codes = ["DE", "JP", "BR"];
  function render(locale) {
    const regions = new Intl.DisplayNames([locale], { type: "region" });
    out.innerHTML = "";
    for (const code of codes) {
      const li = document.createElement("li");
      li.textContent = code + " " + regions.of(code);
      out.append(li);
    }
  }
  document.querySelectorAll("button[data-locale]").forEach((btn) => {
    btn.addEventListener("click", () => render(btn.dataset.locale));
  });
  render("en");
</script>
`,
      `
.names { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:0.375rem; min-height:4.5rem; text-align:center; }
.names li { font-family:ui-monospace, monospace; font-size:0.8125rem; color:var(--c-fg); }
`,
    ),
  },
  "web-animations": {
    height: 230,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:1rem;">
  <div id="box" class="box"></div>
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button id="play">animate()</button>
    <button id="reverse">reverse()</button>
    <button id="pause">pause()</button>
  </div>
</div>
<script>
  const box = document.getElementById("box");
  let animation = null;
  document.getElementById("play").addEventListener("click", () => {
    animation = box.animate(
      [
        { transform: "translateX(-60px) rotate(0deg)" },
        { transform: "translateX(60px) rotate(180deg)" },
      ],
      { duration: 900, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "both" },
    );
  });
  document.getElementById("reverse").addEventListener("click", () => {
    if (animation) animation.reverse();
  });
  document.getElementById("pause").addEventListener("click", () => {
    if (!animation) return;
    if (animation.playState === "paused") animation.play();
    else animation.pause();
  });
</script>
`,
      `
.box { width:48px; height:48px; border-radius:10px; background:var(--c-accent, #3b6ea5); }
`,
    ),
  },
  "web-locks": {
    height: 260,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button id="locked">3 tasks, with the lock</button>
    <button id="unlocked">3 tasks, without it</button>
  </div>
  <ul id="log" class="log"></ul>
</div>
<script>
  const log = document.getElementById("log");
  function line(text) {
    const li = document.createElement("li");
    li.textContent = text;
    log.append(li);
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function task(name, useLock) {
    const body = async () => {
      line(name + " entered");
      await wait(400);
      line(name + " left");
    };
    if (useLock && navigator.locks) {
      await navigator.locks.request("demo", body);
    } else {
      await body();
    }
  }

  function run(useLock) {
    log.innerHTML = "";
    if (useLock && !navigator.locks) {
      line("navigator.locks is not available here");
      return;
    }
    Promise.all([task("A", useLock), task("B", useLock), task("C", useLock)]);
  }

  document.getElementById("locked").addEventListener("click", () => run(true));
  document.getElementById("unlocked").addEventListener("click", () => run(false));
</script>
`,
      `
.log { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:0.25rem; min-height:7rem; }
.log li { font-family:ui-monospace, monospace; font-size:0.75rem; color:var(--c-fg-muted); }
`,
    ),
  },
  "intl-segmenter": {
    height: 280,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem; width:100%;">
  <input id="text" type="text" value="👍🏽 café 👩‍👩‍👧" style="width:100%; max-width:20rem; text-align:center;" />
  <dl id="out" class="counts"></dl>
</div>
<script>
  const input = document.getElementById("text");
  const out = document.getElementById("out");
  const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });
  const words = new Intl.Segmenter("en", { granularity: "word" });

  function row(label, value) {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    out.append(dt, dd);
  }

  function render() {
    const text = input.value;
    out.innerHTML = "";
    row(".length", String(text.length));
    row("graphemes", String([...graphemes.segment(text)].length));
    const found = [...words.segment(text)]
      .filter((part) => part.isWordLike)
      .map((part) => part.segment);
    row("words", found.join(" · ") || "none");
  }

  input.addEventListener("input", render);
  render();
</script>
`,
      `
.counts { margin:0; display:grid; grid-template-columns:auto auto; gap:0.25rem 1rem; align-items:baseline; }
.counts dt { font-size:0.75rem; color:var(--c-fg-faint); font-family:ui-monospace, monospace; text-align:right; }
.counts dd { margin:0; font-size:0.8125rem; color:var(--c-fg); font-family:ui-monospace, monospace; }
`,
    ),
  },
  urlpattern: {
    height: 280,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem; width:100%;">
  <p class="demo-hint" style="margin:0; font-family:ui-monospace, monospace; font-size:0.75rem;">new URLPattern({ pathname: "/users/:id/posts/:postId" })</p>
  <input id="url" type="text" value="https://example.com/users/42/posts/7" style="width:100%; max-width:22rem; text-align:center;" />
  <p id="out" class="result"></p>
</div>
<script>
  const input = document.getElementById("url");
  const out = document.getElementById("out");

  function render() {
    if (typeof URLPattern !== "function") {
      out.textContent = "URLPattern is not available in this browser";
      return;
    }
    const pattern = new URLPattern({ pathname: "/users/:id/posts/:postId" });
    let match = null;
    try {
      match = pattern.exec(input.value);
    } catch {
      out.textContent = "not a valid URL";
      return;
    }
    out.textContent = match
      ? JSON.stringify(match.pathname.groups)
      : "no match";
  }

  input.addEventListener("input", render);
  render();
</script>
`,
      `
.result { margin:0; font-family:ui-monospace, monospace; font-size:0.8125rem; color:var(--c-fg); min-height:1.25rem; }
`,
    ),
  },
  "promise-withresolvers": {
    height: 250,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button id="start">await promise</button>
    <button id="resolve">resolve("ok")</button>
    <button id="reject">reject(...)</button>
  </div>
  <ul id="log" class="log"></ul>
</div>
<script>
  const log = document.getElementById("log");
  let deferred = null;

  function line(text) {
    const li = document.createElement("li");
    li.textContent = text;
    log.append(li);
  }

  document.getElementById("start").addEventListener("click", async () => {
    log.innerHTML = "";
    if (typeof Promise.withResolvers !== "function") {
      line("Promise.withResolvers is not available here");
      return;
    }
    deferred = Promise.withResolvers();
    line("waiting, nothing has settled it yet");
    try {
      line("resolved with " + (await deferred.promise));
    } catch (error) {
      line("rejected with " + error.message);
    }
  });

  document.getElementById("resolve").addEventListener("click", () => {
    if (deferred) deferred.resolve("ok");
  });
  document.getElementById("reject").addEventListener("click", () => {
    if (deferred) deferred.reject(new Error("cancelled"));
  });
</script>
`,
      `
.log { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:0.25rem; min-height:4rem; text-align:center; }
.log li { font-family:ui-monospace, monospace; font-size:0.75rem; color:var(--c-fg-muted); }
`,
    ),
  },
  "abortsignal-timeout": {
    height: 250,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
    <button id="fast">work takes 300ms</button>
    <button id="slow">work takes 1500ms</button>
  </div>
  <p class="demo-hint" style="margin:0; font-family:ui-monospace, monospace; font-size:0.75rem;">AbortSignal.timeout(800)</p>
  <p id="out" class="result"></p>
</div>
<script>
  const out = document.getElementById("out");

  // Stands in for a request: resolves late, and listens to the signal the
  // way fetch does, so aborting actually stops it.
  function work(ms, signal) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve("finished"), ms);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(signal.reason);
      });
    });
  }

  async function run(ms) {
    out.textContent = "running";
    try {
      out.textContent = await work(ms, AbortSignal.timeout(800));
    } catch (error) {
      out.textContent = error.name + ": the work was stopped";
    }
  }

  document.getElementById("fast").addEventListener("click", () => run(300));
  document.getElementById("slow").addEventListener("click", () => run(1500));
</script>
`,
      `
.result { margin:0; font-family:ui-monospace, monospace; font-size:0.8125rem; color:var(--c-fg); min-height:1.25rem; }
`,
    ),
  },
  "range-slider": {
    height: 200,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
  <label for="volume">Volume <output id="out" for="volume">40</output></label>
  <input type="range" id="volume" min="0" max="100" step="5" value="40" style="inline-size:14rem; accent-color:var(--c-accent);">
  <p class="demo-hint" style="text-align:center;">Focus it and try the arrow keys, Home and End.</p>
</div>
<script>
  const volume = document.getElementById("volume");
  const out = document.getElementById("out");
  volume.addEventListener("input", () => {
    out.value = volume.value;
  });
</script>
`,
    ),
  },
  "toggle-switch": {
    height: 200,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; gap:0.75rem;">
  <label class="row"><input type="checkbox" role="switch" checked> Notifications</label>
  <label class="row"><input type="checkbox" role="switch"> Weekly summary</label>
  <p class="demo-hint">Two checkboxes. Space toggles them and the label is clickable.</p>
</div>
`,
      `
.row { display:flex; align-items:center; gap:0.625rem; cursor:pointer; }
[role="switch"] {
  appearance:none; margin:0; inline-size:2.5rem; block-size:1.5rem; border-radius:1rem;
  background:radial-gradient(circle, #fff 0.5rem, transparent 0.55rem) left / 1.5rem 100% no-repeat #767676;
  transition:background-position 0.15s;
}
[role="switch"]:checked { background-position:right; background-color:#007a4d; }
[role="switch"]:focus-visible { outline:2px solid; outline-offset:2px; }
@media (forced-colors: active) { [role="switch"] { appearance:auto; } }
`,
    ),
  },
  "html-sanitizer": {
    height: 300,
    html: wrapDemo(
      `
<div style="display:flex; flex-direction:column; gap:0.75rem; inline-size:min(100%, 26rem);">
  <label for="source" class="demo-hint">Untrusted HTML</label>
  <textarea id="source" rows="3" class="mono">&lt;p onclick="alert(1)"&gt;Hello &lt;b&gt;there&lt;/b&gt; &lt;a href="javascript:alert(1)"&gt;link&lt;/a&gt;&lt;/p&gt;</textarea>
  <div id="result" hidden></div>
  <span class="demo-hint">What setHTML() keeps</span>
  <pre id="out" class="mono"></pre>
</div>
<script>
  const source = document.getElementById("source");
  const result = document.getElementById("result");
  const out = document.getElementById("out");
  function render() {
    if (!("setHTML" in Element.prototype)) {
      out.textContent = "setHTML() is not in this browser yet.";
      return;
    }
    result.setHTML(source.value);
    out.textContent = result.innerHTML;
  }
  source.addEventListener("input", render);
  render();
</script>
`,
      `
.mono { margin:0; font-family:ui-monospace, monospace; font-size:0.8125rem; color:var(--c-fg); background:var(--c-bg-subtle); border:1px solid var(--c-border); border-radius:0.375rem; padding:0.5rem; white-space:pre-wrap; overflow-wrap:anywhere; }
`,
    ),
  },
  "set-methods": {
    height: 220,
    html: wrapDemo(
      `
<pre id="out" class="mono"></pre>
<script>
  const selected = new Set(["css", "html", "svg"]);
  const saved = new Set(["html", "svg", "wasm"]);
  const out = document.getElementById("out");

  if (typeof Set.prototype.union !== "function") {
    out.textContent = "Set methods are not in this browser yet.";
  } else {
    out.textContent = [
      "selected      css, html, svg",
      "saved         html, svg, wasm",
      "",
      "union         " + [...selected.union(saved)].join(", "),
      "intersection  " + [...selected.intersection(saved)].join(", "),
      "difference    " + [...selected.difference(saved)].join(", "),
    ].join("\\n");
  }
</script>
`,
      `
.mono { margin:0; font-family:ui-monospace, monospace; font-size:0.8125rem; color:var(--c-fg-muted); line-height:1.8; }
`,
    ),
  },
};

/**
 * Rules that deliberately have no live demo, and why. A demo runs in a
 * sandboxed srcdoc iframe with no server and no reliable network, so some
 * rules cannot be shown without faking the thing being demonstrated, and a
 * faked demo is worse than none. Every rule must appear here or in `demos`,
 * which `demos.test.ts` enforces, so the gap stays a decision rather than an
 * oversight.
 */
export const demosNotWorthIt: Record<string, string> = {
  fetch:
    "A request needs a server to answer it. Faking one with setTimeout would demonstrate setTimeout.",
  "server-sent-events":
    "EventSource needs a real streaming endpoint. Nothing in a srcdoc frame can serve one.",
  "file-download":
    'allow-downloads might let the frame save a real file, but a button that reports "Saved" whether or not it did is worse than no demo, and the sandbox gives no way to tell.',
  temporal:
    "Temporal only just reached every engine, so for now the frame would show a broken demo to anyone a version or two behind.",
  "speculation-rules":
    "Prerendering a second page needs a real site to prerender, and the win is a navigation that never happens in a frame.",
  "cookie-store":
    "The frame has an opaque origin, so it cannot set a cookie at all and the API would throw rather than demonstrate anything.",
  passkeys:
    "A passkey ceremony needs a real authenticator and a server to issue the challenge. A fake one would teach the wrong shape.",
  jquery:
    "The swap is a syntax change with identical output, so there is nothing to see that the snippet does not already show.",
  "font-loading":
    "The frame would have to download a webfont over a throttled connection for the swap to be visible, and it cannot.",
};
