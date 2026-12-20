/* Architecture: .context/architecture/architecture.js, drawn as one page.
 * ============================================================================
 * Where the product stands, how it fits together, what it costs, what breaks,
 * what leaves the device and what is not known yet. The file is the only source,
 * so what people see and what an agent reads cannot disagree. It is plain data
 * set on window.BABUL_ARCH: a browser refuses fetch on file://, but loads a script.
 *
 * Everything is set as text, never as markup: the file is data.              */
(function () {
  var S = window.BABUL_SHELL;
  if (!S) return;
  var NS = "http://www.w3.org/2000/svg";
  var STATES_W = 1072;
  var BASIS = { measured: "Measured", stated: "Stated", code: "In code", assumed: "Assumed", unknown: "Not known" };

  function el(tag, cls, text) { return S.el(tag, cls, text); }
  function svg(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  var list; // the contents, in the shell's list
  function section(host, title, note) {
    var s = el("section", "arch-section"), head = el("header", "arch-head");
    s.id = title.toLowerCase().replace(/[^a-z]+/g, "-");
    S.listItem(list, title, "#" + s.id);
    head.appendChild(el("h2", "shell-h2", title));
    if (note) head.appendChild(el("p", null, note));
    s.appendChild(head);
    host.appendChild(s);
    return s;
  }
  function basisCell(value) {
    var td = el("td");
    if (!value || !value.basis) return td;
    td.appendChild(el("span", "arch-pill arch-pill--" + value.basis, BASIS[value.basis] || value.basis));
    if (value.source) td.appendChild(el("span", "arch-source", value.source));
    return td;
  }
  function table(parent, headers, rows) {
    var wrap = el("div", "arch-card arch-scroll"), t = el("table", "shell-table"), body = el("tbody");
    if (headers) {
      var head = el("thead"), tr = el("tr");
      headers.forEach(function (h) { tr.appendChild(el("th", null, h)); });
      head.appendChild(tr);
      t.appendChild(head);
    }
    rows.forEach(function (cells) {
      var tr = el("tr");
      cells.forEach(function (cell) { tr.appendChild(cell instanceof Node ? cell : el("td", null, cell)); });
      body.appendChild(tr);
    });
    t.appendChild(body);
    wrap.appendChild(t);
    parent.appendChild(wrap);
  }

  /* ---- the map: a column per area, a box per part, and the lines of one action.
     Only the picked action's lines are drawn: all of them at once cross each other. */
  function drawMap(parent, arch) {
    var card = el("div", "arch-card"), tabs = el("div", "arch-tabs"), foot = el("div", "arch-flow");
    var map = el("div", "arch-map"), wires = svg("svg", { "class": "arch-wires", "aria-hidden": "true" });
    var boxes = {}, labels = {}, flows = arch.flows || [], picked = flows[0];
    map.style.gridTemplateColumns = "repeat(" + arch.areas.length + ", minmax(180px, 1fr))";
    arch.areas.forEach(function (area, column) {
      var col = el("div", "arch-area");
      col.appendChild(el("h3", null, area.label));
      arch.parts.filter(function (p) { return p.area === area.id; }).forEach(function (p) {
        var box = el("div", "arch-part"), price = p.price || (p.cost || {}).today;
        box.appendChild(el("b", null, p.label));
        box.appendChild(el("span", null, p.does));
        if (price) box.appendChild(el("small", null, "Cost: " + price));
        box.dataset.column = column;
        boxes[p.id] = box;
        labels[p.id] = p.label;
        col.appendChild(box);
      });
      map.appendChild(col);
    });
    map.appendChild(wires);

    function wire() {
      var base = map.getBoundingClientRect(), pairs = {};
      wires.replaceChildren();
      var defs = svg("defs", {}), marker = svg("marker", { id: "arch-arrow", markerWidth: 9, markerHeight: 9, refX: 8, refY: 4.5, orient: "auto-start-reverse", markerUnits: "userSpaceOnUse" });
      marker.appendChild(svg("path", { d: "M0 0L9 4.5L0 9z", "class": "arch-arrow" }));
      defs.appendChild(marker);
      wires.appendChild(defs);
      (picked ? picked.path : []).slice(1).forEach(function (to, i) {
        var from = picked.path[i];
        if (from === to || !boxes[from] || !boxes[to]) return;
        if (pairs[to + "|" + from]) pairs[to + "|" + from].both = true;
        else pairs[from + "|" + to] = pairs[from + "|" + to] || { from: from, to: to };
      });
      Object.keys(pairs).forEach(function (k) {
        var p = pairs[k], a = boxes[p.from].getBoundingClientRect(), b = boxes[p.to].getBoundingClientRect(), d;
        var ax = a.left - base.left, bx = b.left - base.left, ay = a.top - base.top, by = b.top - base.top;
        if (boxes[p.from].dataset.column === boxes[p.to].dataset.column) {
          // Down the side of the column, so it never runs through a box between them.
          var x = ax + a.width, y1 = ay + a.height / 2, y2 = by + b.height / 2;
          d = "M" + x + " " + y1 + "C" + (x + 26) + " " + y1 + " " + (x + 26) + " " + y2 + " " + x + " " + y2;
        } else {
          var right = ax < bx, x1 = right ? ax + a.width : ax, x2 = right ? bx : bx + b.width, m = (x1 + x2) / 2;
          var h1 = ay + a.height / 2, h2 = by + b.height / 2;
          d = "M" + x1 + " " + h1 + "C" + m + " " + h1 + " " + m + " " + h2 + " " + x2 + " " + h2;
        }
        var line = svg("path", { "class": "arch-link", d: d, "marker-end": "url(#arch-arrow)" });
        if (p.both) line.setAttribute("marker-start", "url(#arch-arrow)");
        wires.appendChild(line);
      });
    }
    function pick(i) {
      picked = flows[i];
      [].forEach.call(tabs.children, function (t, j) { t.setAttribute("aria-pressed", String(j === i)); });
      Object.keys(boxes).forEach(function (id) { boxes[id].classList.toggle("is-on", picked.path.indexOf(id) >= 0); });
      foot.replaceChildren();
      foot.appendChild(el("p", "arch-path", picked.path.map(function (id) { return labels[id] || id; }).join(" → ")));
      var steps = el("ol");
      (picked.steps || []).forEach(function (step) { steps.appendChild(el("li", null, step)); });
      foot.appendChild(steps);
      foot.appendChild(el("p", "arch-muted", "Cost: " + picked.cost + (picked.note ? " (" + picked.note + ")" : "")));
      wire();
    }
    flows.forEach(function (flow, i) {
      var b = el("button", "arch-tab", flow.name);
      b.type = "button";
      b.addEventListener("click", function () { pick(i); });
      tabs.appendChild(b);
    });
    var scroll = el("div", "arch-scroll");
    scroll.appendChild(map);
    if (flows.length) card.appendChild(tabs);
    card.appendChild(scroll);
    if (flows.length) card.appendChild(foot);
    parent.appendChild(card);
    if (flows.length) pick(0);
    // The boxes size themselves to their words, so the lines follow them.
    new ResizeObserver(wire).observe(map);
  }

  /* ---- inside: how one part works, as layers, a folder tree or states -------- */
  function drawLayers(parent, d) {
    var stack = el("div", "arch-layers");
    d.layers.forEach(function (layer, i) {
      if (i) stack.appendChild(el("div", "arch-down", "↓"));
      var row = el("div", "arch-layer"), head = el("div", "arch-layer-head"), items = el("div", "arch-chips");
      head.appendChild(el("b", null, layer.label));
      head.appendChild(el("span", null, layer.does));
      layer.items.forEach(function (it) {
        var chip = el("div", "arch-chip");
        chip.appendChild(el("b", null, it.label));
        chip.appendChild(el("span", null, it.does));
        items.appendChild(chip);
      });
      row.append(head, items);
      stack.appendChild(row);
    });
    parent.appendChild(stack);
  }
  function drawTree(parent, d) {
    var list = el("div", "arch-tree");
    d.tree.forEach(function (row) {
      var r = el("div", "arch-tree-row"), name = el("div", "arch-tree-name"), folder = /\/$/.test(row.path);
      name.style.paddingLeft = (row.depth || 0) * 22 + "px";
      var ico = svg("svg", { "class": "arch-tree-ico", viewBox: "0 0 16 16", "aria-hidden": "true" });
      ico.appendChild(svg("path", { d: folder ? "M1.5 3.5h4.5l1.5 1.5h7v8.5h-13z" : "M3.5 1.5h6l3 3v10h-9z" }));
      name.appendChild(ico);
      name.appendChild(el("code", null, row.path));
      r.appendChild(name);
      r.appendChild(el("span", "arch-tree-does", row.does));
      r.appendChild(el("span", "arch-pill arch-pill--" + (row.tag === "synced" ? "synced" : "local"), row.tag));
      list.appendChild(r);
    });
    parent.appendChild(list);
  }
  function drawStates(parent, d) {
    var W = STATES_W, pad = 24, top = 92, rowGap = 128, bw = 196, bh = 58;
    var cols = Math.max.apply(null, d.states.map(function (s) { return s.col; })) + 1;
    var rows = Math.max.apply(null, d.states.map(function (s) { return s.row; })) + 1;
    var cw = (W - pad * 2) / cols, at = {};
    d.states.forEach(function (s) { at[s.id] = { x: pad + s.col * cw + (cw - bw) / 2, y: top + s.row * rowGap, s: s }; });
    var root = svg("svg", { "class": "arch-states", viewBox: "0 0 " + W + " " + (top + (rows - 1) * rowGap + bh + 24), role: "img", "aria-label": d.name });
    var defs = svg("defs", {}), marker = svg("marker", { id: "arch-state-arrow", markerWidth: 8, markerHeight: 8, refX: 7, refY: 4, orient: "auto", markerUnits: "userSpaceOnUse" });
    marker.appendChild(svg("path", { d: "M0 0L8 4L0 8z", "class": "arch-arrow" }));
    defs.appendChild(marker);
    root.appendChild(defs);
    var labels = [];
    d.moves.forEach(function (m) {
      var a = at[m.from], b = at[m.to], path, lx, ly;
      if (!a || !b) return;
      if (m.bend) {
        // an arc over the row, for a move that skips a state or goes back
        var x1 = a.x + bw / 2 + (b.x > a.x ? 30 : -30), x2 = b.x + bw / 2 + (b.x > a.x ? -30 : 30), lift = 34 * Math.abs(m.bend);
        path = "M" + x1 + " " + a.y + "C" + x1 + " " + (a.y - lift * 1.4) + " " + x2 + " " + (b.y - lift * 1.4) + " " + x2 + " " + b.y;
        lx = (x1 + x2) / 2; ly = a.y - lift - 6;
      } else if (a.y === b.y) {
        var fwd = b.x > a.x, sx = fwd ? a.x + bw : a.x, ex = fwd ? b.x : b.x + bw, y = a.y + bh / 2;
        path = "M" + sx + " " + y + "L" + ex + " " + y;
        lx = (sx + ex) / 2;
        // Words wider than the gap sit above the boxes, not on them.
        ly = m.when.length * 6 > cw - bw ? a.y - 8 : y - 8;
      } else {
        var ax = a.x + bw / 2 + (b.x < a.x ? -40 : b.x > a.x ? 40 : 0), bx = b.x + bw / 2, ay = a.y + bh, by = b.y, my = (ay + by) / 2;
        path = "M" + ax + " " + ay + "C" + ax + " " + my + " " + bx + " " + my + " " + bx + " " + by;
        lx = (ax + bx) / 2; ly = my + 4;
      }
      root.appendChild(svg("path", { "class": "arch-link", d: path, "marker-end": "url(#arch-state-arrow)" }));
      labels.push(svg("text", { "class": "arch-move", x: lx, y: ly }, m.when));
    });
    d.states.forEach(function (s) {
      var p = at[s.id], g = svg("g", { "class": "arch-state" + (s.bad ? " is-bad" : s.end ? " is-end" : "") });
      g.appendChild(svg("rect", { "class": "arch-box", x: p.x, y: p.y, width: bw, height: bh, rx: bh / 2 }));
      g.appendChild(svg("text", { "class": "arch-name", x: p.x + bw / 2, y: p.y + 25, "text-anchor": "middle" }, s.label));
      g.appendChild(svg("text", { "class": "arch-what", x: p.x + bw / 2, y: p.y + 42, "text-anchor": "middle" }, s.does));
      root.appendChild(g);
    });
    labels.forEach(function (l) { root.appendChild(l); });
    parent.appendChild(root);
  }
  function drawInside(parent, list) {
    var card = el("div", "arch-card"), tabs = el("div", "arch-tabs"), body = el("div", "arch-inside"), foot = el("div", "arch-flow");
    var draw = { layers: drawLayers, tree: drawTree, states: drawStates };
    function pick(i) {
      var d = list[i];
      [].forEach.call(tabs.children, function (t, j) { t.setAttribute("aria-pressed", String(j === i)); });
      body.replaceChildren();
      foot.replaceChildren();
      (draw[d.kind] || function () { body.appendChild(el("p", "arch-note", "No drawing for " + d.kind + " yet.")); })(body, d);
      if (d.note) foot.appendChild(el("span", "arch-muted", d.note));
      if (d.source) foot.appendChild(el("span", "arch-source", "Read in " + d.source));
    }
    list.forEach(function (d, i) {
      var b = el("button", "arch-tab", d.name);
      b.type = "button";
      b.addEventListener("click", function () { pick(i); });
      tabs.appendChild(b);
    });
    card.append(tabs, body, foot);
    parent.appendChild(card);
    pick(0);
  }

  /* ---- growth: one number scaled up, against its limit ---------------------- */
  function drawGrowth(parent, growth) {
    var card = el("div", "arch-card arch-pad"), row = el("div", "arch-scale"), out = el("div", "arch-out");
    row.appendChild(el("span", "arch-muted", growth.unit));
    var cost = el("b"), perDay = el("b"), limit = el("b");
    [[growth.costLabel || "Cost a month", cost], [growth.unit + ", per day", perDay]].concat(growth.limitPerDay ? [[growth.limitLabel || "Limit", limit]] : []).forEach(function (pair) {
      var d = el("div");
      d.appendChild(el("small", null, pair[0]));
      d.appendChild(pair[1]);
      out.appendChild(d);
    });
    var money = function (v) { return v < 1 ? "$" + v.toFixed(2) : "$" + Math.round(v).toLocaleString("en-US"); };
    function pick(i) {
      var n = growth.steps[i], day = n / 30;
      [].forEach.call(row.querySelectorAll("button"), function (b, j) { b.setAttribute("aria-pressed", String(j === i)); });
      cost.textContent = money(n * growth.rate) + " / mo";
      perDay.textContent = Math.round(day).toLocaleString("en-US");
      if (growth.limitPerDay) {
        var share = day / growth.limitPerDay;
        limit.textContent = share > 1 ? "Over the limit" : share < 0.01 ? "Under 1% used" : Math.round(share * 100) + "% used";
        limit.className = share > 1 ? "arch-warn" : "";
      }
    }
    growth.steps.forEach(function (n, i) {
      var b = el("button", "arch-tab", n.toLocaleString("en-US") + (n === growth.today ? " (today)" : ""));
      b.type = "button";
      b.addEventListener("click", function () { pick(i); });
      row.appendChild(b);
    });
    card.append(row, out);
    if (growth.note) card.appendChild(el("p", "arch-note", growth.note));
    parent.appendChild(card);
    pick(0);
  }

  function show(host, arch) {
    host.appendChild(el("h1", "shell-h1", window.BABUL_MODEL.product.name + " architecture"));
    host.appendChild(el("p", "shell-lede", arch.summary));
    if (arch.verified) host.appendChild(el("p", "arch-source", "Verified " + arch.verified));

    if ((arch.headlines || []).length) {
      var tiles = el("div", "arch-tiles");
      arch.headlines.forEach(function (h) {
        var t = el("div", "arch-card arch-tile");
        t.appendChild(el("small", null, h.label));
        t.appendChild(el("b", null, h.value));
        if (h.note) t.appendChild(el("span", null, h.note));
        tiles.appendChild(t);
      });
      host.appendChild(tiles);
    }
    drawMap(section(host, "How it fits together", (arch.flows || []).length ? "Pick an action to see the parts it goes through." : null), arch);
    if ((arch.inside || []).length) drawInside(section(host, "Inside the parts"), arch.inside);

    var failing = arch.parts.filter(function (p) { return p.ifDown; });
    if (failing.length) {
      table(section(host, "What breaks"), ["If this fails", "The user sees", "Their data", "Basis"],
        failing.map(function (p) { return [p.label, p.ifDown.user || "", p.ifDown.data || "", basisCell(p.ifDown)]; }));
    }

    table(section(host, "Cost", "Every number says where it came from, so a guess cannot pass for a fact."),
      ["Service", "Pays for", "Today", "Grows with", "Basis"],
      arch.parts.filter(function (p) { return p.cost && !p.cost.hide; }).map(function (p) {
        return [p.label, p.does, p.cost.today, p.cost.grows || "", basisCell(p.cost)];
      }));

    if (arch.growth) drawGrowth(section(host, "If it grows", arch.growth.summary), arch.growth);

    var two = el("div", "arch-two");
    if ((arch.data || []).length) {
      var data = section(two, "Where the data goes");
      table(data, null, arch.data.map(function (d) { return [d.what, d.where]; }));
    }
    if ((arch.unknowns || []).length) {
      var unknowns = section(two, "Not known yet"), card = el("div", "arch-card"), list = el("ul", "arch-gaps");
      arch.unknowns.forEach(function (u) { list.appendChild(el("li", null, u)); });
      card.appendChild(list);
      unknowns.appendChild(card);
    }
    host.appendChild(two);
  }

  function message(host, text) { host.appendChild(el("p", "arch-note", text)); }

  S.onBuild = function () {
    var host = el("div", "arch-view");
    S.canvas.appendChild(host);
    list = S.listShell("Architecture", 0);
    document.title = window.BABUL_MODEL.product.name + " — Architecture";
    var arch = window.BABUL_ARCH;
    if (!arch || !arch.parts || !arch.areas) return message(host, "No architecture yet. Add .context/architecture/architecture.js.");
    document.body.insertBefore(list, S.canvas);
    show(host, arch);
  };
})();
