/* tokens.js → CSS variables (dark under :root[data-theme="dark"]) and Tailwind 4's
 * theme. Utilities read variables, never values, so the theme toggle repaints
 * without dark: classes. Palette colours get a variable and no utility, so a
 * screen can only paint with a role. Naming: design-sets §8.
 *
 * In a page it adds two <style> tags before Tailwind's browser build starts: the
 * variables, and a text/tailwindcss one the build reads. A build (apps/site) runs
 * this file in a sandbox and reads the same two texts from window.BABUL_THEME.  */
(function () {
  var T = (window.BABUL || {}).tokens;
  if (!T) return console.warn("[theme] tokens.js did not load — nothing will paint.");

  var isToken = function (node) { return node && typeof node === "object" && "$value" in node; };
  var darkOf = function (node) {
    var ext = node.$extensions && node.$extensions["dev.babul"];
    return ext && ext.modes ? ext.modes.dark : undefined;
  };
  /* Every token of a group, as [path, node]; $-keys are W3C metadata, not tokens. */
  function walk(node, path, out) {
    if (isToken(node)) { out.push([path, node]); return out; }
    Object.keys(node || {}).forEach(function (k) {
      if (k.charAt(0) !== "$") walk(node[k], path.concat(k === "DEFAULT" ? [] : [k]), out);
    });
    return out;
  }
  var dashed = function (prefix, path) { return "--" + [prefix].concat(path).filter(Boolean).join("-"); };
  /* {color.palette.red.500} → var(--palette-red-500); a plain value stays as it is. */
  var resolve = function (v) {
    var m = /^\{color\.([\w.-]+)\}$/.exec(v);
    return m ? "var(--" + m[1].replace(/\.DEFAULT\b/g, "").replace(/\./g, "-") + ")" : v;
  };

  var light = [], dark = [], theme = [];
  function cssVar(name, value, darkValue) {
    light.push(name + ": " + value + ";");
    if (darkValue !== undefined) dark.push(name + ": " + darkValue + ";");
  }

  walk(T.color, [], []).forEach(function (t) {
    var name = dashed("", t[0]), d = darkOf(t[1]);
    cssVar(name, resolve(t[1].$value), d === undefined ? undefined : resolve(d));
    if (t[0][0] !== "palette") theme.push("--color-" + name.slice(2) + ": var(" + name + ");");
  });

  walk(T.typography, [], []).forEach(function (t) {
    var key = t[0].join("-"), v = t[1].$value;
    cssVar("--fs-" + key, v.fontSize);
    cssVar("--lh-" + key, v.lineHeight);
    theme.push("--text-" + key + ": var(--fs-" + key + ");", "--text-" + key + "--line-height: var(--lh-" + key + ");");
    if (v.letterSpacing) {
      cssVar("--ls-" + key, v.letterSpacing);
      theme.push("--text-" + key + "--letter-spacing: var(--ls-" + key + ");");
    }
  });

  /* Tailwind 4 spaces by one step times the number (p-4 is 4 steps); the tokens are that scale. */
  var step = T.spacing && T.spacing["1"] && T.spacing["1"].$value;
  if (step) theme.push("--spacing: " + step + ";");

  ["radius", "shadow"].forEach(function (group) {
    walk(T[group], [], []).forEach(function (t) {
      var name = dashed(group, t[0]);
      cssVar(name, t[1].$value, darkOf(t[1]));
      theme.push(name + ": var(" + name + ");");
    });
  });
  /* The device frame is the shell's, not the product's: shell.css declares it. */
  theme.push(
    "--radius-phone: var(--radius-phone);", "--shadow-phone: var(--shadow-phone);",
    "--tracking-label: var(--tracking-label);",
    "--width-frame: var(--frame-w);", "--max-width-frame: var(--frame-w);", "--height-frame: var(--frame-h);"
  );

  var vars = ":root {\n  " + light.join("\n  ") + "\n}\n" +
             (dark.length ? ':root[data-theme="dark"] {\n  ' + dark.join("\n  ") + "\n}\n" : "");
  /* inline reference: a utility writes var(--ink) itself and Tailwind declares no variable
     of its own, so the variables above stay the only ones and the theme toggle repaints.
     The base layer keeps Tailwind 3's defaults the screens were drawn with: a light grey
     border, a grey placeholder and a pointer on buttons (Tailwind's upgrade guide). */
  var tailwind = "@theme inline reference {\n  " + theme.join("\n  ") + "\n}\n" +
    "@layer base {\n" +
    "  *, ::after, ::before, ::backdrop, ::file-selector-button { border-color: #e5e7eb; }\n" +
    "  input::placeholder, textarea::placeholder { color: #9ca3af; }\n" +
    "  button:not(:disabled), [role=\"button\"]:not(:disabled) { cursor: pointer; }\n" +
    "}\n";
  window.BABUL_THEME = { vars: vars, tailwind: tailwind };
  if (typeof document === "undefined") return;

  var tag = document.createElement("style");
  tag.id = "babul-tokens";
  tag.textContent = vars;
  document.head.appendChild(tag);
  var tw = document.createElement("style");
  tw.type = "text/tailwindcss";
  tw.textContent = tailwind;
  document.head.appendChild(tw);

  /* The theme is the viewer's choice, kept across pages and across the
     page overview's pictures, and applied before first paint. */
  var themes = ((window.BABUL || {}).product || {}).themes || ["light"];
  var current = themes[0];
  // Per product: one origin (file:// or localhost) serves every product, and one product's choice must not set another's.
  var themeKey = "babul-theme:" + (((window.BABUL || {}).product || {}).name || "");
  (window.BABUL_SHELL || {}).themeKey = themeKey;
  try { var saved = localStorage.getItem(themeKey); if (themes.indexOf(saved) >= 0) current = saved; } catch (e) {}
  document.documentElement.dataset.theme = current;
})();
