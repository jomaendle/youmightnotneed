import type { Rule } from "../schema.ts";

export const toggleSwitch: Rule = {
  id: "toggle-switch",
  title: "Toggle switches",
  category: "forms",
  replaces: ["react-switch", "rc-switch", "react-toggle"],
  featureIds: ["input-checkbox", "appearance"],
  native: '<input type="checkbox" role="switch">',
  human: {
    explainer:
      'A switch is a checkbox with a different picture. appearance: none removes the box, and a gradient that slides on :checked draws the track and thumb. The keyboard, the label, the form value and the disabled state are the checkbox\'s own, and role="switch" has screen readers announce it as on or off.',
    snippet: `<label>
  <input type="checkbox" role="switch" name="notifications">
  Notifications
</label>

<style>
  [role="switch"] {
    appearance: none;
    inline-size: 2.5rem;
    block-size: 1.5rem;
    border-radius: 1rem;
    background: radial-gradient(circle, #fff 0.5rem, transparent 0.55rem)
      left / 1.5rem 100% no-repeat #767676;
    transition: background-position 0.15s;
  }
  [role="switch"]:checked {
    background-position: right;
    background-color: #007a4d;
  }
  [role="switch"]:focus-visible {
    outline: 2px solid;
    outline-offset: 2px;
  }
  /* High contrast mode drops the gradient, so show the real checkbox. */
  @media (forced-colors: active) {
    [role="switch"] { appearance: auto; }
  }
</style>`,
    mdnUrl:
      "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/switch_role",
  },
  agent: {
    when: "turning a setting on or off with a control that looks like a switch",
    unless: [
      "People have to be able to drag the thumb across. A checkbox responds to a click or tap anywhere on it, and following the pointer is what react-switch adds.",
      "You want the platform's own switch with no CSS. That is the switch attribute, which only Safari has, from {{safari:switch-control}}. Everywhere else it is a plain checkbox.",
      "The switch shows icons, text or a loading spinner inside the track. Those need extra elements around the input.",
      "The switch comes from a component library you are keeping. antd 5 brings rc-switch with it, so it stays installed whatever you do.",
    ],
    snippet:
      '<label><input type="checkbox" role="switch"> Notifications</label>',
    handRolled: [
      "a div or button with an onClick that flips a boolean and slides an inner circle, often with no role or keyboard handling",
      "a visually hidden checkbox next to a styled span that draws the track",
    ],
  },
};
