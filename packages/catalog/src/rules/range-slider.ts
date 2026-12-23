import type { Rule } from "../schema.ts";

export const rangeSlider: Rule = {
  id: "range-slider",
  title: "Sliders",
  category: "forms",
  replaces: ["rc-slider", "react-slider", "nouislider"],
  featureIds: ["input-range"],
  native: '<input type="range">',
  human: {
    explainer:
      "For a single value between two limits, the range input already does the dragging, the arrow keys, Home and End, and touch. It has the slider role, reports its value to assistive technology and submits with the form. accent-color is enough to match a brand colour. A custom track or thumb means styling the vendor pseudo-elements.",
    snippet: `<label for="volume">Volume</label>
<input type="range" id="volume" name="volume" min="0" max="100" step="5" value="40">
<output for="volume">40</output>

<style>
  input[type="range"] { accent-color: rebeccapurple; }
</style>

<script>
  const input = document.querySelector("#volume");
  const output = document.querySelector("output");
  input.addEventListener("input", () => {
    output.value = input.value;
  });
</script>`,
    mdnUrl:
      "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/range",
  },
  agent: {
    when: "picking one number from a range by dragging, such as volume, zoom or a price limit",
    unless: [
      "You need two handles, such as a minimum and maximum price. The input holds one value, and stacking two of them means handling overlap, focus and crossing yourself. This is the main reason to keep the library.",
      "The track has to look the same in every engine. Chrome and Safari style it through -webkit- pseudo-elements and Firefox through -moz-, and only Firefox has one for the filled part.",
      "The steps are uneven, such as a price scale that gets coarser as it grows. step is one fixed increment, so you would map the value to your scale in JavaScript.",
      "You need labelled marks under the track or a tooltip that follows the thumb. Both are your own markup to position.",
      "The slider is vertical and you support browsers below Chrome {{chrome:vertical-form-controls}}, Firefox {{firefox:vertical-form-controls}} or Safari {{safari:vertical-form-controls}}, which ignore writing-mode on form controls.",
    ],
    snippet: '<input type="range" min="0" max="100" step="5" value="40">',
    handRolled: [
      "a div track with a positioned thumb, moved by pointermove and a percentage worked out from getBoundingClientRect",
      "a role=slider element with its own arrow key handler and aria-valuenow updates",
    ],
  },
  guides: ["slider"],
};
