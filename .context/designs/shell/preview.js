/* ?preview — a page alone, the way the product shows it, with clicks live.
 * The shell's Preview button opens it in a new tab. Every link to a page of
 * the set keeps ?preview, so a click path stays in preview, and the browser's
 * back and forward work as usual. A link into a state (page.html?state=x)
 * opens that state. Esc, or the pill in the corner, goes back to the viewer at
 * the same page and state. The page itself is never changed.               */
(function () {
  var S = window.BABUL_SHELL;
  if (!S || !S.preview) return;
  document.documentElement.setAttribute("data-preview", "");

  /* The same address with ?preview added or taken out; the state is kept. */
  function withPreview(url, on) {
    var u = new URL(url, location.href);
    var q = u.search.replace(/^\?/, "").split("&").filter(function (p) { return p && p !== "preview" && p !== "bare" && p.indexOf("preview=") !== 0; });
    if (on) q.unshift("preview");
    u.search = q.length ? "?" + q.join("&") : "";
    return u.href;
  }
  var inSet = function (u) { return u.protocol === location.protocol && u.host === location.host && /\.html$/.test(u.pathname); };

  /* One place for every way a page can leave: a click on any link (HTML or
     SVG, a button inside a link, a link drawn by a component board), a middle
     or ⌘-click, and a form with an action. Each same-set address keeps
     ?preview; its other params (state=…) stay as they are.                 */
  function hrefOf(a) { return a.getAttribute("href") || a.getAttribute("xlink:href") || ""; }
  function follow(e, href, newTab) {
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|sms:|javascript:)/.test(href)) return;
    var u = new URL(href, location.href);
    if (!inSet(u)) return;
    e.preventDefault();
    var to = withPreview(u.href, true);
    if (newTab) window.open(to, "_blank");
    else location.href = to;
  }
  function onClick(e) {
    if (e.defaultPrevented || e.button > 1) return;
    var a = e.target.closest && e.target.closest("a[href], area[href], a[*|href]");
    if (a && !a.classList.contains("preview-exit")) follow(e, hrefOf(a), e.button === 1 || e.metaKey || e.ctrlKey || e.shiftKey || a.getAttribute("target") === "_blank");
  }
  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);
  document.addEventListener("submit", function (e) {
    var f = e.target, action = f.getAttribute && f.getAttribute("action");
    if (action) follow(e, action, false);
  }, true);

  function exit() { location.href = withPreview(location.href, false); }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !e.defaultPrevented) exit();
  });

  /* The exit pill: shown on arrival and whenever the pointer moves, gone after a moment still. */
  document.addEventListener("DOMContentLoaded", function () {
    var pill = document.createElement("a");
    pill.className = "preview-exit";
    pill.href = withPreview(location.href, false);
    pill.title = "Back to the viewer at this page and state";
    pill.innerHTML = "Exit preview <kbd>Esc</kbd>";
    document.body.appendChild(pill);
    var timer;
    function show() {
      pill.classList.remove("is-hidden");
      clearTimeout(timer);
      timer = setTimeout(function () { if (!pill.matches(":hover")) pill.classList.add("is-hidden"); }, 2500);
    }
    document.addEventListener("mousemove", show, { passive: true });
    pill.addEventListener("mouseleave", show);
    show();
  });
})();
