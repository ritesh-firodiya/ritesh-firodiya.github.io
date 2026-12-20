/* The shell's entry. A design set does not hold the shell: each page loads the
 * loader, shell.js —
 *
 *     <script src="../../shell.js"></script>                            a page
 *     <script src="../../shell.js" data-view="components"></script>     a component
 *     <script src="../../shell.js" data-view="styles"></script>         a styles page
 *     <script src="../shell.js" data-view="pages"></script>             every page at a glance
 *     <script src="../shell.js" data-view="architecture"></script>      the architecture
 *
 * It writes the rest in, in order, while the head is still parsing: the set's
 * data, the theme (which Tailwind reads), Tailwind, lucide, the stylesheets, then the shell. A page
 * names nothing else, so a new data file or a library bump is one edit here
 * rather than one in every screen.
 *
 * Everything else the shell knows it reads from the HTML at runtime (crawl.js).
 *
 * Plain <script> tags, not fetch: the set opens straight from disk, and a
 * browser refuses fetch on file://. That is also why every data file is JSON
 * behind one assignment rather than a .json file.                            */
(function () {
  var me = document.currentScript;
  var shell = me.src.replace(/boot\.js(\?.*)?$/, "");
  var root = me.getAttribute("data-root");
  var size = location.href.slice(root.length).split("/")[0];
  var view = me.getAttribute("data-view") || "";

  /* The libraries are copies in vendor/: no download per page, no flash on a slow network, and the set opens offline. */
  var LIB = {
    tailwind: shell + "vendor/tailwind-browser-4.3.5.js",
    lucide: shell + "vendor/lucide-0.544.0.min.js",
  };
  var DATA = ["design", "tokens"];
  var flag = function (name) { return new RegExp("[?&]" + name + "\\b").test(location.search); };

  window.BABUL_SHELL = {
    /* ?preview is ?bare with clicks live and a way back to the viewer (preview.js). */
    root: root, size: size, view: view, bare: flag("bare") || flag("preview"), preview: flag("preview"),
    /* Only a served shell (canon ui) can read the repo beyond the set. */
    served: /\/_shell\/$/.test(shell),
    lucideVersion: (/lucide-([\d.]+)/.exec(LIB.lucide) || [])[1],
  };

  var out = [];
  var script = function (src) { out.push('<script src="' + src + '"></' + "script>"); };
  var style = function (href) { out.push('<link rel="stylesheet" href="' + href + '" />'); };

  /* ?scan: the page only describes itself to the shell that framed it (crawl.js). */
  if (flag("scan")) {
    script(shell + "describe.js");
    out.push("<script>document.addEventListener('DOMContentLoaded', function () { parent.postMessage({ babulScan: BABUL_DESCRIBE.fromDom(document) }, '*'); });</" + "script>");
    return document.write(out.join("\n"));
  }

  /* ?def: a board only hands its definition to the page that uses it (expand.js). */
  if (flag("def")) {
    out.push("<script>document.addEventListener('DOMContentLoaded', function () { parent.postMessage({ babulDef: [].map.call(document.head.querySelectorAll('template'), function (t) { return t.outerHTML; }).join('\\n') }, '*'); });</" + "script>");
    return document.write(out.join("\n"));
  }

  DATA.forEach(function (name) { script(root + name + ".js"); });
  // the architecture is data beside the set, as a script, so it opens from disk too
  if (view === "architecture") script(root + "../architecture/architecture.js");
  script(shell + "expand.js");
  script(shell + "theme.js");
  script(LIB.tailwind);
  script(LIB.lucide);
  style(shell + "shell.css");
  style(root + size + "/styles.css");
  if (!flag("bare") && !flag("preview")) {
    script(shell + "describe.js");
    script(shell + "model.js");
    script(shell + "crawl.js");
    script(shell + "shell.js");
    if (view) script(shell + "view-" + view + ".js");
  } else {
    script(shell + "shell.js");
    if (flag("preview")) script(shell + "preview.js");
  }

  document.write(out.join("\n"));
})();
