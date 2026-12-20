/* A component: what it is and where it is used, then one panel per variant with
 * every state drawn in it. A state nobody drew is named under its variant: it is
 * the one that ships as a grey box.                                          */
(function () {
  var S = window.BABUL_SHELL, M;
  if (!S) return;
  var keyOf = function (prop) { return prop.name.toLowerCase().replace(/\s+/g, "-"); };

  /* A wrapper around one instance (a positioned box) moves with it; a row of
     several is only layout, so each of its instances stands alone. */
  function instances(cells, id) {
    var drawn = [];
    [].forEach.call(cells.children, function (n) {
      var inner = n.getAttribute("data-instance") === id ? [] : [].slice.call(n.querySelectorAll('[data-instance="' + id + '"]'));
      if (inner.length > 1) inner.forEach(function (x) { drawn.push({ node: x, props: x.instanceProps || {} }); });
      else drawn.push({ node: n, props: (inner[0] || n).instanceProps || {} });
    });
    return drawn;
  }

  function panel(title, states, drawn) {
    var el = S.el, box = el("section", "comp-panel"), board = el("div", "comp-board"), missing = [];
    if (title) box.appendChild(el("h2", "shell-h2", S.words(title)));
    states.forEach(function (s) {
      var found = drawn.filter(function (d) { return d.props.state === s.name; });
      if (!found.length) { if (s.status === "made") missing.push(S.words(s.name)); return; }
      var cell = el("figure", "comp-cell"), row = el("div", "comp-row");
      found.forEach(function (d) { row.appendChild(d.node); });
      cell.appendChild(row);
      if (states.length > 1) cell.appendChild(el("figcaption", null, S.words(s.name)));
      board.appendChild(cell);
    });
    if (board.children.length) box.appendChild(board);
    if (missing.length) box.appendChild(el("p", "comp-missing", "Not drawn: " + missing.join(", ")));
    return box;
  }

  function properties(c) {
    var el = S.el, section = el("section"), table = el("table", "shell-table"), body = el("tbody");
    section.appendChild(el("h2", "shell-h2", "Properties"));
    c.properties.forEach(function (p) {
      var tr = el("tr"), values = el("td");
      tr.appendChild(el("td", null, p.name));
      tr.appendChild(el("td", null, p.kind === "instance" ? "icon" : p.kind));
      (p.options || []).forEach(function (o) { values.appendChild(el("span", "shell-chip", o === p.default ? o + " (default)" : o)); });
      if (!p.options && p.default) values.textContent = p.default + " (default)";
      tr.appendChild(values);
      body.appendChild(tr);
    });
    table.appendChild(body);
    section.appendChild(table);
    return section;
  }

  S.onBuild = function () {
    M = window.BABUL_MODEL;
    var el = S.el, id = document.body.dataset.component;
    var c = M.components.filter(function (x) { return x.id === id; })[0];
    var cells = S.canvas.querySelector(".cells");
    if (!c || !cells) return;

    var view = el("div", "comp"), head = el("header", "comp-head");
    head.appendChild(el("h1", "shell-h1", c.name));
    if (c.note) head.appendChild(el("p", "shell-lede", c.note));
    if (c.source) head.appendChild(el("code", "comp-source", c.source));
    if (c.usedOn.length) {
      // A button is on every page: that many names would push the component itself out of view.
      var many = c.usedOn.length > 8, used = el(many ? "details" : "p", "comp-used");
      used.appendChild(el(many ? "summary" : "span", null, many ? "Used on " + c.usedOn.length + " pages" : "Used on "));
      c.usedOn.forEach(function (p) { used.appendChild(S.link("shell-chip", S.at(p + ".html"), M.meta[p].name)); });
      head.appendChild(used);
    }
    view.appendChild(head);

    var drawn = instances(cells, id);
    var variant = c.properties.filter(function (p) { return p.kind === "variant"; })[0];
    if (variant) {
      var key = keyOf(variant), rest = drawn.filter(function (d) { return variant.options.indexOf(d.props[key]) < 0; });
      variant.options.forEach(function (v) {
        view.appendChild(panel(v, c.states, drawn.filter(function (d) { return d.props[key] === v; })));
      });
      // An optional variant may be left out: that instance is still on the board.
      if (rest.length) view.appendChild(panel("No " + key.replace(/-/g, " "), c.states.filter(function (s) {
        return rest.some(function (d) { return d.props.state === s.name; });
      }), rest));
    } else view.appendChild(panel(null, c.states, drawn));
    var skipped = c.states.filter(function (s) { return s.status !== "made"; }).map(function (s) { return S.words(s.name); });
    if (skipped.length) view.appendChild(el("p", "comp-missing", "Not needed here: " + skipped.join(", ")));
    if (c.properties.length) view.appendChild(properties(c));
    cells.replaceWith(view);
  };
})();
