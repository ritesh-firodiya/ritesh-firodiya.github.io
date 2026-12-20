/* Styles: every token, one group per page, as Babul's Styles section shows it.
 * ============================================================================
 * Drawn from tokens.js and the icons the set draws, so the sheet can never
 * disagree with the set. A token's name is Babul's slash name — brand/500,
 * industry/family/bg.                                                       */
(function () {
  var S = window.BABUL_SHELL, M;
  if (!S) return;
  var B = window.BABUL || {}, T = B.tokens || {};

  var isToken = function (n) { return n && typeof n === "object" && "$value" in n; };
  function walk(node, path, out) {
    if (isToken(node)) { out.push({ path: path, node: node }); return out; }
    Object.keys(node || {}).forEach(function (k) {
      if (k.charAt(0) !== "$") walk(node[k], k === "DEFAULT" ? path : path.concat(k), out);
    });
    return out;
  }
  var darkOf = function (n) { var e = n.$extensions && n.$extensions["dev.babul"]; return e && e.modes ? e.modes.dark : undefined; };
  var tokensOf = function (group) { return walk(T[group], [], []); };

  S.styleCounts = function () {
    return {
      colors: tokensOf("color").length,
      typography: tokensOf("typography").length,
      spacing: tokensOf("spacing").length,
      radius: tokensOf("radius").length,
      shadows: tokensOf("shadow").length,
      icons: (((B.assets || {}).icons || {}).names || []).length,
    };
  };

  var el, sheet;
  S.onBuild = function () {
    M = window.BABUL_MODEL;
    el = S.el;
    sheet = el("div", "styles-sheet");
    var section = document.body.dataset.section;
    if (section === "data") return; // the page is the sheet
    // The tokens come first; what the product draws with them follows.
    S.canvas.insertBefore(sheet, S.canvas.firstChild);
    sheet.appendChild(el("h1", "shell-h1", section[0].toUpperCase() + section.slice(1)));
    ({ colors: colors, typography: typography, spacing: spacing, radius: radius, shadows: shadows, icons: icons }[section] || icons)();
  };

  /* ---- colours: the roles a screen paints with, then the palette under them -- */
  // A role shows the palette colour it names, in each theme, so a value is drawn
  // once and every reuse is a name.
  var alias = function (v) { var m = /^\{color\.(?:palette\.)?([\w.-]+)\}$/.exec(v || ""); return m ? m[1].replace(/\./g, "/") : v; };
  var paint = function (v) { var m = /^\{color\.([\w.-]+)\}$/.exec(v || ""); return m ? "var(--" + m[1].replace(/\./g, "-") + ")" : v; };
  function colorCell(value, theme) {
    var td = el("td"), box = el("span", "styles-swatch styles-swatch--" + theme), fill = el("span");
    fill.style.background = paint(value);
    box.appendChild(fill);
    td.appendChild(box);
    td.appendChild(el("code", null, alias(value)));
    return td;
  }
  function colors() {
    var themes = M.product.themes || ["light"], groups = {}, order = [];
    tokensOf("color").forEach(function (t) {
      if (t.path[0] === "palette") return;
      var g = t.path.length > 1 ? t.path[0] : "ground and text";
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push(t);
    });
    sheet.appendChild(el("h2", "shell-h2", "Roles"));
    sheet.appendChild(el("p", "shell-lede", "What a screen paints with. Each names one palette colour per theme."));
    var table = el("table", "shell-table styles-roles"), head = el("thead"), hr = el("tr");
    ["Role"].concat(themes.map(S.words), "Use").forEach(function (h) { hr.appendChild(el("th", null, h)); });
    head.appendChild(hr);
    table.appendChild(head);
    order.forEach(function (g) {
      var body = el("tbody");
      groups[g].forEach(function (t) {
        var tr = el("tr"), dark = darkOf(t.node);
        tr.appendChild(el("td", null, t.path.join("/")));
        themes.forEach(function (th) { tr.appendChild(colorCell(th === "dark" && dark !== undefined ? dark : t.node.$value, th)); });
        tr.appendChild(el("td", "styles-use", t.node.$description || ""));
        body.appendChild(tr);
      });
      table.appendChild(body);
    });
    sheet.appendChild(table);

    var P = T.color.palette || {};
    sheet.appendChild(el("h2", "shell-h2", "Palette"));
    sheet.appendChild(el("p", "shell-lede", "Every colour once, light to dark. Screens never use these directly."));
    function ramp(name, steps) {
      var line = el("div", "styles-ramp"), row = el("div", "styles-ramp-steps");
      line.appendChild(el("span", "styles-line-name", name));
      steps.forEach(function (s) {
        var chip = el("div", "styles-step"), fill = el("div", "styles-step-fill");
        fill.style.background = "var(" + s[1] + ")";
        chip.appendChild(fill);
        chip.appendChild(el("b", null, s[0]));
        chip.appendChild(el("code", null, s[2]));
        row.appendChild(chip);
      });
      line.appendChild(row);
      sheet.appendChild(line);
    }
    var single = [];
    Object.keys(P).forEach(function (base) {
      if (base.charAt(0) === "$") return;
      if (isToken(P[base])) return single.push([base, "--palette-" + base, P[base].$value]);
      ramp(base, walk(P[base], [], []).map(function (t) { return [t.path.join("/"), "--" + ["palette", base].concat(t.path).join("-"), t.node.$value]; }));
    });
    if (single.length) ramp("base", single);
  }

  /* ---- type: one line per style, set in the style itself ------------------ */
  function typography() {
    tokensOf("typography").forEach(function (t) {
      var key = t.path.join("-"), v = t.node.$value;
      var line = el("div", "styles-line");
      line.appendChild(el("span", "styles-line-name", key));
      var sample = el("span", "styles-line-sample", "The quick brown fox jumps over the lazy dog");
      sample.style.font = (v.fontWeight || 400) + " var(--fs-" + key + ")/var(--lh-" + key + ") var(--font-sans)";
      if (v.letterSpacing) sample.style.letterSpacing = "var(--ls-" + key + ")";
      if (v.fontFamily) sample.style.fontFamily = [].concat(v.fontFamily).join(", ");
      line.appendChild(sample);
      line.appendChild(el("code", "styles-line-end", v.fontSize + " / " + v.lineHeight));
      sheet.appendChild(line);
    });
  }

  /* ---- spacing: a bar as long as the space -------------------------------- */
  function spacing() {
    tokensOf("spacing").forEach(function (t) {
      var key = t.path.join("-");
      var line = el("div", "styles-line");
      line.appendChild(el("span", "styles-line-name", key));
      var barEl = el("span", "styles-bar");
      barEl.style.width = t.node.$value;
      line.appendChild(barEl);
      line.appendChild(el("code", null, t.node.$value));
      sheet.appendChild(line);
    });
  }

  /* ---- radius and shadows: the shape itself ------------------------------- */
  function shapes(group, cssProp, prefix) {
    var row = el("div", "styles-row");
    tokensOf(group).forEach(function (t) {
      var name = [prefix].concat(t.path).join("-");
      var chip = el("div", "styles-chip");
      var box = el("div", "styles-box");
      box.style[cssProp] = "var(--" + name + ")";
      chip.appendChild(box);
      chip.appendChild(el("div", "styles-chip-name", t.path.length ? t.path.join("/") : "default"));
      chip.appendChild(el("div", "styles-chip-value", group === "radius" ? t.node.$value : ""));
      row.appendChild(chip);
    });
    sheet.appendChild(row);
  }
  function radius() { shapes("radius", "borderRadius", "radius"); }
  function shadows() { shapes("shadow", "boxShadow", "shadow"); }

  /* ---- icons: the logos, then every lucide icon the set draws ------------- */
  function icons() {
    var art = ((B.assets || {}).logos || []).concat((B.assets || {}).images || []);
    if (art.length) {
      sheet.appendChild(el("p", "styles-family", "logos and images"));
      var row = el("div", "styles-row");
      art.forEach(function (a) {
        var chip = el("div", "styles-chip");
        var img = el("img", "styles-art");
        img.src = S.root + a.file;
        img.alt = "";
        chip.appendChild(img);
        chip.appendChild(el("div", "styles-chip-name", a.name));
        row.appendChild(chip);
      });
      sheet.appendChild(row);
    }
    var set = (B.assets || {}).icons || { names: [] };
    sheet.appendChild(el("p", "styles-family", set.set + " " + (set.version || "")));
    var grid = el("div", "styles-row");
    set.names.forEach(function (n) {
      var chip = el("div", "styles-chip");
      var glyph = S.icon(n, n);
      glyph.classList.add("styles-glyph");
      chip.appendChild(glyph);
      chip.appendChild(el("div", "styles-chip-name", n));
      grid.appendChild(chip);
    });
    sheet.appendChild(grid);
  }
})();
