/* The shell — Babul's frame in View mode, around every page of a set.
 * ============================================================================
 *     bar        logo · product / size · ‹ page › states        sizes · Preview · theme
 *                about this page: its note, where it comes from and goes to
 *     rail       Pages · Components · Styles · Architecture
 *     list       what the section holds, with a filter when it is long
 *     canvas     the page itself, untouched — or a view's drawing
 *
 * A page declares what it is on <body> and nothing else:
 *     data-page="game/play"                        a page, every state in it
 *     data-component="go-button"                   a component
 *     data-section="colors"                         a styles page
 *
 * The same files open three ways and look alike in each: from disk with this
 * shell, in Babul, or alone with ?bare, which the page overview uses. So
 * the shell only ever adds the frame around a page, never anything in it. Its
 * colours are --chrome-* only, never a product token.                        */
(function () {
  var S = window.BABUL_SHELL, M, product = (window.BABUL || {}).product || {};
  if (!S) return;
  var bare = S.bare;
  if (bare) document.documentElement.setAttribute("data-bare", "");

  var frame = product.frames && product.frames[S.size];
  if (frame) {
    document.documentElement.style.setProperty("--frame-w", frame.w + "px");
    document.documentElement.style.setProperty("--frame-h", frame.h + "px");
  }

  if (bare) S.expanded.then(drawIcons);
  else Promise.all([S.ready, S.expanded]).then(function () {
    M = window.BABUL_MODEL;
    build();
    document.documentElement.style.visibility = "";
  });

  /* An absolute address inside this size, so a link means the same thing from
     any folder depth. */
  var at = function (path) { return S.root + S.size + "/" + path; };
  S.at = at;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function link(cls, href, text) {
    var n = el(href ? "a" : "span", cls, text);
    if (href) n.href = href;
    return n;
  }
  /* lucide by name — the set the screens and the apps already use. A missing
     CDN leaves the label in place of the icon rather than a blank square. */
  function icon(name, label) {
    var i = el("i", "shell-ico");
    i.setAttribute("data-lucide", name);
    i.setAttribute("data-label", label || name);
    return i;
  }
  function iconLink(cls, name, label, href) {
    var n = link(cls + (href ? "" : " is-off"), href);
    n.title = label;
    n.setAttribute("aria-label", label);
    n.appendChild(icon(name, label));
    return n;
  }
  function drawIcons() {
    if (window.lucide && lucide.createIcons) {
      try { lucide.createIcons({ nameAttr: "data-lucide" }); } catch (e) {}
    }
    document.querySelectorAll(".shell-ico[data-lucide]").forEach(function (ph) {
      if (ph.tagName !== "I") return;
      ph.textContent = ph.getAttribute("data-label");
      ph.classList.add("shell-ico--text");
    });
  }
  /* A state or group as words: "before-morning" reads "Before morning", and the
     unnamed state is the default one. */
  function words(name) {
    var t = name === "data" ? "default" : name.replace(/-/g, " ");
    return t[0].toUpperCase() + t.slice(1);
  }
  S.el = el; S.icon = icon; S.link = link; S.words = words;

  /* ---- what this page is ---------------------------------------------------- */
  var body, section, me, component;
  function readPage() {
    body = document.body.dataset;
    if (body.page) {
      me = M.meta[body.page];
      if (!me) console.warn("[shell] " + body.page + " is reached from no other page — it will appear nowhere.");
      section = "pages";
    } else if (body.component) {
      component = M.components.filter(function (c) { return c.id === body.component; })[0];
      if (!component) console.warn("[shell] " + body.component + " is used by no page.");
      section = "components";
    } else {
      section = S.view;
    }
  }

  var STYLE_SECTIONS = [
    ["colors", "Colors", "palette"],
    ["typography", "Typography", "type"],
    ["spacing", "Spacing", "move-horizontal"],
    ["radius", "Radius", "square"],
    ["shadows", "Shadows", "layers"],
    ["icons", "Icons", "shapes"],
  ];

  function build() {
    readPage();
    var canvas = el("main", "shell-canvas");
    while (document.body.firstChild) canvas.appendChild(document.body.firstChild);
    document.body.classList.add("shell");
    document.body.appendChild(bar());
    document.body.appendChild(rail());
    var list = section === "pages" ? pageList() : section === "components" ? componentList() : section === "styles" ? styleList() : null;
    if (list) document.body.appendChild(list);
    document.body.appendChild(canvas);
    S.canvas = canvas;
    if (!me) canvas.classList.add("shell-canvas--doc");
    if (me) {
      document.title = M.product.name + " — " + me.name + (S.state !== M.DEFAULT_STATE ? " · " + words(S.state) : "");
    } else if (component) {
      document.title = M.product.name + " — " + component.name;
    }
    if (S.onBuild) S.onBuild();
    stepKeys();
    filterKey();
    drawIcons();
    measure();
    window.addEventListener("resize", measure);
    // Each click loads a page, so the list would start at its top again.
    var current = document.querySelector(".shell-list-item.is-on");
    if (current) current.scrollIntoView({ block: "nearest" });
  }

  /* ---- bar ------------------------------------------------------------------- */
  function bar() {
    var b = el("header", "shell-bar");
    var logo = (M.assets.logos || [])[0];
    if (logo) {
      var img = el("img", "shell-logo");
      img.alt = "";
      img.src = S.root + logo.file;
      b.appendChild(img);
    }
    b.appendChild(el("span", "shell-product", M.product.name));
    b.appendChild(el("span", "shell-sep", "/"));
    var sizes = M.product.sizes || [S.size];
    if (sizes.length < 2) b.appendChild(el("span", "shell-surface", S.size));
    else {
      // Each size is its own set of pages, so switching opens that size's pages.
      var pick = el("div", "shell-seg");
      sizes.forEach(function (s) {
        pick.appendChild(link("shell-seg-btn shell-seg-btn--text" + (s === S.size ? " is-on" : ""), s === S.size ? null : S.root + s + "/index.html", s));
      });
      b.appendChild(pick);
    }
    if (me) pageControls(b);
    b.appendChild(el("span", "shell-spacer"));
    sizeControls(b);
    previewButton(b);

    var themes = M.product.themes || ["light"];
    if (themes.length > 1) {
      var ICON = { light: "sun", dark: "moon" };
      var seg = el("div", "shell-seg");
      themes.forEach(function (t) {
        var btn = el("button", "shell-seg-btn" + (t === document.documentElement.dataset.theme ? " is-on" : ""));
        btn.type = "button";
        btn.dataset.theme = t;
        btn.title = t[0].toUpperCase() + t.slice(1) + " theme";
        btn.setAttribute("aria-label", btn.title);
        btn.appendChild(icon(ICON[t] || "palette", t));
        btn.addEventListener("click", function () { setTheme(t, seg); });
        seg.appendChild(btn);
      });
      b.appendChild(seg);
    }
    if (me) about(b);
    return b;
  }
  /* The thumbnails are frames of their own; each reads the theme from storage
     as it loads, so changing it reloads them rather than reaching inside. */
  function setTheme(t, seg) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem(S.themeKey, t); } catch (e) {}
    [].forEach.call(seg.children, function (c) { c.classList.toggle("is-on", c.dataset.theme === t); });
    document.querySelectorAll("iframe").forEach(function (fr) {
      try { fr.contentDocument.documentElement.dataset.theme = t; } catch (e) { fr.src = fr.src; }
    });
  }

  /* ---- rail ------------------------------------------------------------------ */
  function rail() {
    var r = el("nav", "shell-rail");
    r.setAttribute("aria-label", "Sections");
    var firstComponent = M.components.length ? "components/" + M.components[0].id + ".html" : null;
    [
      ["pages", "layout-grid", "Pages", "index.html"],
      ["components", "component", "Components", firstComponent],
      ["styles", "palette", "Styles", "styles/colors.html"],
      ["architecture", "network", "Architecture", "architecture.html"],
    ].forEach(function (item) {
      var on = item[0] === section;
      var a = link("shell-rail-item" + (on ? " is-on" : "") + (item[3] ? "" : " is-off"), item[3] && at(item[3]));
      if (on) a.setAttribute("aria-current", "true");
      if (!item[3]) a.title = "No " + item[2].toLowerCase() + " in this set";
      a.appendChild(icon(item[1], item[2]));
      a.appendChild(el("span", "shell-rail-label", item[2]));
      r.appendChild(a);
    });
    return r;
  }

  /* ---- lists ----------------------------------------------------------------- */
  var FILTER_FROM = 12; // a shorter list is read faster than it is searched
  function listShell(label, count) {
    var list = el("nav", "shell-list");
    list.setAttribute("aria-label", label);
    if (count >= FILTER_FROM) {
      var box = el("input", "shell-filter");
      box.type = "search";
      box.placeholder = "Find in " + label.toLowerCase() + "  /";
      box.setAttribute("aria-label", "Find in " + label.toLowerCase());
      box.addEventListener("input", function () { filter(list, box.value); });
      box.addEventListener("keydown", function (e) {
        var first = list.querySelector(".shell-list-group .shell-list-item:not([hidden])");
        if (e.key === "Enter" && box.value && first) first.click();
      });
      list.appendChild(box);
    }
    return list;
  }
  function filter(list, text) {
    var q = text.trim().toLowerCase(), any = false;
    list.querySelectorAll(".shell-list-group").forEach(function (g) {
      var hits = 0;
      g.querySelectorAll(".shell-list-item").forEach(function (a) {
        a.hidden = a.textContent.toLowerCase().indexOf(q) < 0;
        if (!a.hidden) hits++;
      });
      g.hidden = !hits;
      any = any || hits > 0;
    });
    var none = list.querySelector(".shell-none");
    if (!none) list.appendChild(none = el("p", "shell-none"));
    none.textContent = any ? "" : "Nothing named “" + text.trim() + "”.";
  }
  /* / puts the cursor in the list's filter, unless the page is being typed in. */
  function filterKey() {
    var box = document.querySelector(".shell-filter");
    if (box) document.addEventListener("keydown", function (e) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      e.preventDefault();
      box.focus();
    });
  }
  function listGroup(list, name, count) {
    var g = el("div", "shell-list-group"), h = el("div", "shell-list-head", words(name));
    h.appendChild(el("span", "shell-count", String(count)));
    g.appendChild(h);
    list.appendChild(g);
    return g;
  }
  function listItem(list, name, href, on, iconName) {
    var a = link("shell-list-item" + (on ? " is-on" : ""), href);
    if (on) a.setAttribute("aria-current", "page");
    if (iconName) a.appendChild(icon(iconName, name));
    a.appendChild(el("span", null, name));
    list.appendChild(a);
    return a;
  }
  S.listShell = listShell; S.listItem = listItem;
  function pageList() {
    var total = Object.keys(M.meta).length, list = listShell("Pages", total);
    listItem(list, "All pages", at("index.html"), !me && !body.page).appendChild(el("span", "shell-count shell-count--end", String(total)));
    M.groups.forEach(function (g) {
      var box = listGroup(list, g.name, g.pages.length);
      g.pages.forEach(function (p) { listItem(box, p.name, at(p.file), p === me); });
    });
    return list;
  }
  function componentList() {
    var list = listShell("Components", M.components.length), boxes = {};
    M.components.forEach(function (c) {
      var g = c.group || "other";
      if (!boxes[g]) boxes[g] = listGroup(list, g, M.components.filter(function (x) { return (x.group || "other") === g; }).length);
      listItem(boxes[g], c.name, at("components/" + c.id + ".html"), c === component);
    });
    return list;
  }
  function styleList() {
    var list = listShell("Styles", 0);
    var counts = S.styleCounts ? S.styleCounts() : {};
    STYLE_SECTIONS.forEach(function (s) {
      var a = listItem(list, s[1], at("styles/" + s[0] + ".html"), s[0] === body.section, s[2]);
      if (counts[s[0]] != null) a.appendChild(el("span", "shell-count shell-count--end", String(counts[s[0]])));
    });
    // Sample data is a page only some sets have (design-sets §5).
    S.exists("styles/data.html").then(function (yes) {
      if (!yes) return;
      listItem(list, "Sample data", at("styles/data.html"), body.section === "data", "table-2");
      drawIcons();
    });
    return list;
  }

  /* ---- the page's controls, in the bar: ‹ name › · states · about ---------- */
  var MAX_STATES = 5; // shown as segments; the rest go under More
  function pageControls(b) {
    b.appendChild(el("span", "shell-divider"));
    var walk = [].concat.apply([], M.groups.map(function (g) { return g.pages; }));
    var i = walk.indexOf(me);
    var prev = i > 0 ? walk[i - 1] : null, next = i >= 0 && i < walk.length - 1 ? walk[i + 1] : null;
    b.appendChild(iconLink("shell-icon", "chevron-left", prev ? "Previous page: " + prev.name : "First page", prev && at(prev.file)));
    b.appendChild(el("span", "shell-page-name", me.name));
    b.appendChild(iconLink("shell-icon", "chevron-right", next ? "Next page: " + next.name : "Last page", next && at(next.file)));
    if (me.states.length > 1) b.appendChild(stateControl());
  }

  /* The states as a segmented list, the current one on; past MAX_STATES the
     rest sit under More, and the current one always shows. */
  function stateControl() {
    var states = me.states, cur = currentStateIndex();
    var shown = states.slice(0, MAX_STATES);
    if (states.length > MAX_STATES + 1 && cur >= MAX_STATES) shown[MAX_STATES - 1] = states[cur];
    if (states.length === MAX_STATES + 1) shown = states.slice();
    var rest = states.filter(function (s) { return shown.indexOf(s) < 0; });
    var seg = el("div", "shell-seg shell-states");
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "States");
    seg.title = "← → or [ ] step through the states";
    shown.forEach(function (s) { seg.appendChild(stateLink(s, "shell-seg-btn shell-seg-btn--text shell-state")); });
    if (rest.length) {
      var more = el("details", "shell-more");
      var sum = el("summary", "shell-seg-btn shell-seg-btn--text shell-state", "More");
      sum.appendChild(icon("chevron-down", "▾"));
      more.appendChild(sum);
      var menu = el("div", "shell-more-menu");
      rest.forEach(function (s) { menu.appendChild(stateLink(s, "shell-more-item")); });
      more.appendChild(menu);
      seg.appendChild(more);
    }
    return seg;
  }
  function stateLink(s, cls) {
    var on = s.name === S.state;
    var a = link(cls + (on ? " is-on" : ""), on ? null : at(s.file), words(s.name));
    if (on) a.setAttribute("aria-current", "true");
    if (s.note) a.title = s.note;
    return a;
  }
  function currentStateIndex() {
    for (var k = 0; k < me.states.length; k++) if (me.states[k].name === S.state) return k;
    return 0;
  }
  /* One line under the bar: the state's note. Opened, it also says which file draws
     the page and how a person gets here and on from here. */
  function about(b) {
    var s = me.states[currentStateIndex()], note = s.note || me.page.note || "";
    if (!note && !me.page.route && !me.from.length && !me.to.length) return;
    var d = el("details", "shell-about"), sum = el("summary");
    sum.appendChild(icon("chevron-right", "▸"));
    sum.appendChild(el("span", "shell-about-note", note || "About this page"));
    d.appendChild(sum);
    var facts = el("dl", "shell-facts");
    function fact(name, value) {
      facts.appendChild(el("dt", null, name));
      var dd = el("dd");
      dd.append.apply(dd, [].concat(value));
      facts.appendChild(dd);
    }
    var links = function (pages) { return pages.map(function (p) { return link("shell-chip", at(p.file), p.name); }); };
    if (s.note && me.page.note && s.note !== me.page.note) fact("The page", me.page.note);
    if (me.from.length) fact("Comes from", links(me.from));
    if (me.to.length) fact("Goes to", links(me.to));
    if (me.page.route) fact("Built in", me.page.route);
    d.appendChild(facts);
    d.addEventListener("toggle", measure);
    b.appendChild(d);
  }
  function typing(t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }
  /* ← → or [ ] step through the states; never while typing in the page. */
  function stepKeys() {
    if (!me || me.states.length < 2) return;
    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if (typing(e.target)) return;
      var d = e.key === "ArrowRight" || e.key === "]" ? 1 : e.key === "ArrowLeft" || e.key === "[" ? -1 : 0;
      if (!d) return;
      var k = currentStateIndex() + d;
      if (k < 0 || k >= me.states.length) return;
      e.preventDefault();
      location.href = at(me.states[k].file);
    });
  }

  /* Sizes, right side: a product drawn for more than one size switches here. */
  function sizeControls(b) {
    var sizes = M.product.sizes || [S.size];
    if (!me || sizes.length < 2 || product.perSize) return;
    var SIZE_ICON = { mobile: "smartphone", tablet: "tablet", web: "monitor" };
    sizes.forEach(function (s) {
      var on = s === S.size;
      var a = iconLink("shell-icon" + (on ? " is-on" : ""), SIZE_ICON[s] || "square", on ? s : "Open on " + s,
                       on ? null : S.root + s + "/" + me.id + ".html" + (S.state !== M.DEFAULT_STATE ? "?state=" + S.state : ""));
      if (on) a.classList.remove("is-off");
      b.appendChild(a);
    });
  }
  /* Preview: this page and state alone, in a new tab, clicks live (preview.js). */
  function previewButton(b) {
    if (!me) return;
    var a = link("shell-preview", at(me.id + ".html?preview" + (S.state !== M.DEFAULT_STATE ? "&state=" + S.state : "")));
    a.target = "_blank";
    a.rel = "noopener";
    a.title = "Open this page and state in a new tab, with clicks live";
    a.appendChild(icon("play", "▶"));
    a.appendChild(el("span", null, "Preview"));
    b.appendChild(a);
  }

  /* The frame clamps to the canvas in CSS; this publishes how much of the
     window the bar takes, measured, since the bar can wrap. */
  function measure() {
    var barH = document.querySelector(".shell-bar").offsetHeight;
    document.documentElement.style.setProperty("--chrome-h", barH + "px");
    document.documentElement.style.setProperty("--stage-pad", "32px");
    // A frame wider than the canvas shrinks whole: squeezed instead, a website reflows and its right side is cut off.
    var fit = frame && S.canvas ? Math.min(1, (S.canvas.clientWidth - 32) / frame.w) : 1;
    document.documentElement.style.setProperty("--frame-zoom", String(fit));
  }
})();
