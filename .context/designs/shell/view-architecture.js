/* Architecture: .context/architecture/architecture.js, drawn as one page: the system
 * first, since a person who reads nothing else should still see how the product works.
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
  /* Read in the code is the rule, so only what differs from it gets a mark. */
  function claim(text, value) {
    var td = el("td", null, text);
    if (value && value.basis && value.basis !== "code") td.append(" ", el("span", "arch-pill arch-pill--" + value.basis, BASIS[value.basis] || value.basis));
    return td;
  }
  /* Where each fact was read: there for who checks, folded away for who reads. */
  function sources(parent, rows) {
    rows = rows.filter(function (r) { return r[1] && r[1].basis; });
    if (!rows.length) return;
    var box = el("details", "arch-sources"), dl = el("dl");
    box.appendChild(el("summary", null, "Where this was read"));
    rows.forEach(function (r) {
      dl.append(el("dt", null, r[0]), el("dd", null, (BASIS[r[1].basis] || r[1].basis) + (r[1].source ? ": " + r[1].source : "")));
    });
    box.appendChild(dl);
    parent.appendChild(box);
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

  /* ---- the system: every part once, and every link with what it carries. An area is a column
     and a part takes the next row of it, or its own `row`. Picking an action dims the rest.
     Without `links` in the file, the lines are those of the picked action. */
  function drawSystem(parent, arch) {
    var flows = arch.flows || [], name = window.BABUL_MODEL.product.name;
    var KINDS = { own: "Part of " + name, theirs: "The person's own", outside: "Outside service" };
    var PAD = 16, areas = arch.areas.filter(function (a) { return arch.parts.some(function (p) { return p.area === a.id; }); }), TOP = areas.some(function (a) { return a.zone; }) ? 72 : 44;
    var card = el("div", "arch-card"), tabs = el("div", "arch-tabs"), foot = el("div", "arch-flow");
    var scroll = el("div", "arch-scroll"), map = el("div", "arch-map"), wires = svg("svg", { "class": "arch-wires", "aria-hidden": "true" });
    var nodes = {}, picked = null;
    var pairs = function (path) { return path.slice(1).map(function (to, i) { return { from: path[i], to: to }; }); };
    var same = function (a, b) { return (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from); };
    var links = arch.links || flows.reduce(function (all, f) {
      return all.concat(pairs(f.path).filter(function (p) { return !all.some(function (q) { return same(p, q); }); }));
    }, []);

    var ground = el("div", "arch-ground");
    map.append(ground, wires);
    areas.forEach(function (area, col) {
      var next = 0;
      arch.parts.filter(function (p) { return p.area === area.id; }).forEach(function (p) {
        var box = el("div", "arch-node arch-node--" + (area.kind || "theirs")), head = el("b");
        if (p.icon) head.appendChild(S.icon(p.icon));
        head.appendChild(el("span", null, p.label));
        box.append(head, el("p", null, p.does));
        if (p.has) {
          var has = el("ul", "arch-has");
          p.has.forEach(function (h) { has.appendChild(el("li", null, h)); });
          box.appendChild(has);
        }
        var row = p.row == null ? next : p.row;
        next = row + (p.rows || 1);
        nodes[p.id] = { box: box, col: col, row: row, rows: p.rows || 1, label: p.label };
        map.appendChild(box);
      });
    });
    if (arch.person) {
      var who = el("div", "arch-person");
      who.append(S.icon("user"), el("b", null, arch.person.label), el("span", null, arch.person.does || ""));
      map.appendChild(who);
    }
    var ids = Object.keys(nodes), tops = [], bottoms = [], gutter = 0;
    var deep = Math.max.apply(null, Object.keys(nodes).map(function (id) { return nodes[id].row + nodes[id].rows; }));

    // who the person deals with: the first column, or the parts the file names
    var uses = ids.filter(function (id) { return arch.person && (arch.person.uses ? arch.person.uses.indexOf(id) >= 0 : !nodes[id].col); }).map(function (id) { nodes[id].id = id; return nodes[id]; });

    function place() {
      var n = areas.length, lead = arch.person ? 112 : 0, free = scroll.clientWidth - PAD * 4 - lead;
      // a gutter holds an arrow's words, so it takes its share before the boxes grow
      var w = Math.max(168, Math.min(300, free / (n + (n - 1) * 0.7))), gap = gutter = Math.max(88, Math.min(240, (free - n * w) / Math.max(1, n - 1)));
      var width = PAD * 4 + lead + n * w + (n - 1) * gap;
      // each row is as tall as its fullest box; rows joined by an arrow stand further apart
      var rows = [], high = {};
      ids.forEach(function (id) { var o = nodes[id]; o.box.style.cssText = "width:" + w + "px"; high[id] = o.box.offsetHeight; });
      for (var r = 0; r < deep; r++) rows[r] = Math.max.apply(null, [56].concat(ids.filter(function (id) { return nodes[id].rows === 1 && nodes[id].row === r; }).map(function (id) { return high[id]; })));
      var gaps = rows.map(function (h, i) {
        return links.some(function (k) {
          var a = nodes[k.from], b = nodes[k.to];
          return a && b && a.col === b.col && (a.row + a.rows === i + 1 && b.row === i + 1 || b.row + b.rows === i + 1 && a.row === i + 1);
        }) ? 48 : 24;
      });
      var lay = function () { rows.reduce(function (y, h, i) { tops[i] = y; bottoms[i] = y + h; return y + h + gaps[i]; }, TOP + PAD); };
      lay();
      ids.forEach(function (id) {
        var o = nodes[id], last = o.row + o.rows - 1, short = high[id] - (bottoms[last] - tops[o.row]);
        if (short > 0) { rows[last] += short; lay(); }
      });
      var floor = bottoms[deep - 1], height = floor + PAD;
      var x = function (col) { return PAD * 2 + lead + col * (w + gap); };
      map.style.width = width + "px";
      map.style.height = height + PAD + "px";
      var put = function (node, l, t, wide, high) { node.style.cssText = "left:" + l + "px;top:" + t + "px;width:" + wide + "px;height:" + high + "px"; return node; };
      ids.forEach(function (id) {
        var o = nodes[id];
        o.x = x(o.col); o.y = tops[o.row]; o.w = w; o.h = bottoms[o.row + o.rows - 1] - o.y;
        put(o.box, o.x, o.y, o.w, o.h);
      });
      ground.replaceChildren();
      areas.forEach(function (a, col) {
        // areas that share a zone stand on one ground
        if (col && a.zone && areas[col - 1].zone === a.zone) return;
        var end = col;
        while (a.zone && areas[end + 1] && areas[end + 1].zone === a.zone) end++;
        var z = put(el("div", "arch-zone" + (a.kind === "outside" ? " arch-zone--outside" : "")), x(col) - PAD, PAD, x(end) - x(col) + w + PAD * 2, height - PAD);
        if (a.zone) z.appendChild(el("strong", null, a.zone));
        ground.appendChild(z);
      });
      areas.forEach(function (a, col) {
        ground.appendChild(put(el("h3", "arch-col", a.label), x(col), TOP - 12, w, 20));
      });
      if (who) put(who, PAD, (uses.length === 1 ? uses[0].y + Math.min(uses[0].h, 2 * (TOP + PAD)) / 2 : (tops[0] + floor) / 2) - 52, 80, 104);
      wire();
    }

    function wire() {
      wires.replaceChildren();
      map.querySelectorAll(".arch-say").forEach(function (n) { n.remove(); });
      var defs = svg("defs", {});
      ["", "-dim"].forEach(function (k) {
        var m = svg("marker", { id: "arch-arrow" + k, markerWidth: 8, markerHeight: 8, refX: 7, refY: 4, orient: "auto", markerUnits: "userSpaceOnUse" });
        m.appendChild(svg("path", { d: "M0 0L8 4L0 8z", "class": "arch-arrow" + k }));
        defs.appendChild(m);
      });
      wires.appendChild(defs);
      var on = picked && pairs(picked.path);
      var line = function (d, lit) { wires.appendChild(svg("path", { "class": "arch-link" + (lit ? "" : " is-dim"), d: d, "marker-end": "url(#arch-arrow" + (lit ? "" : "-dim") + ")" })); };
      var say = function (text, lit, cls, l, t, wide) {
        if (!text) return;
        var s = el("span", "arch-say arch-say--" + cls + (lit ? "" : " is-dim"), text);
        s.style.cssText = "left:" + l + "px;top:" + t + "px;max-width:" + wide + "px";
        map.appendChild(s);
      };
      // nothing stands at this height in the columns a line has to cross
      var clear = function (y, a, b) {
        return !ids.some(function (id) { var o = nodes[id]; return o.col > Math.min(a.col, b.col) && o.col < Math.max(a.col, b.col) && y > o.y - 6 && y < o.y + o.h + 6; });
      };
      var nearest = function (list, y) { return list.sort(function (p, q) { return Math.abs(p - y) - Math.abs(q - y); })[0]; };
      var middles = tops.map(function (t, i) { return (t + bottoms[i]) / 2; }), between = tops.slice(1).map(function (t, i) { return (t + bottoms[i]) / 2; });
      links.forEach(function (k) {
        var a = nodes[k.from], b = nodes[k.to];
        if (!a || !b) return;
        var lit = !on || on.some(function (p) { return same(p, k); });
        if (!arch.links && !lit) return;
        if (a.col === b.col) {
          var down = a.y < b.y, cx = a.x + a.w / 2, y1 = down ? a.y + a.h : a.y, y2 = down ? b.y : b.y + b.h;
          // a box in between: go round it, not through it
          if (Object.keys(nodes).some(function (id) { var o = nodes[id]; return o.col === a.col && o.y > Math.min(a.y, b.y) && o.y < Math.max(a.y, b.y); })) {
            // the last column has no room on its right
            var side = a.col && a.col === areas.length - 1 ? -1 : 1, edge = side > 0 ? a.x + a.w : a.x;
            line("M" + edge + " " + (a.y + a.h / 2) + "h" + side * 10 + "V" + (b.y + b.h / 2) + "h" + side * -10, lit);
            return say(k.label, lit, side > 0 ? "side" : "before", edge + side * 14, (a.y + a.h / 2 + b.y + b.h / 2) / 2, 72);
          }
          line("M" + cx + " " + y1 + "V" + y2, lit);
          return say(k.label, lit, "side", cx + 8, (y1 + y2) / 2, a.w / 2 - 8);
        }
        var dir = a.col < b.col ? 1 : -1, x1 = dir > 0 ? a.x + a.w : a.x, x2 = dir > 0 ? b.x : b.x + b.w, mid = x2 - dir * gutter / 2, room = gutter - 12;
        var lo = Math.max(a.y, b.y) + 14, hi = Math.min(a.y + a.h, b.y + b.h) - 14, half = (lo + hi) / 2, y;
        // side by side: one straight line
        if (hi > lo) y = clear(half, a, b) && Math.abs(a.col - b.col) === 1 ? half : [middles, between].map(function (ys) { return nearest(ys.filter(function (m) { return m > lo && m < hi && clear(m, a, b); }), half); }).filter(Boolean)[0];
        if (y && k.back) {
          line("M" + x1 + " " + (y - 7) + "H" + x2, lit);
          line("M" + x2 + " " + (y + 7) + "H" + x1, lit);
          say(k.label, lit, "over", mid, y - 11, room);
          return say(k.back, lit, "under", mid, y + 11, room);
        }
        if (y) { line("M" + x1 + " " + y + "H" + x2, lit); return say(k.label, lit, "over", mid, y - 5, room); }
        // else down or up beside the box it leaves, then across where there is room
        var below = b.y > a.y, ya = below ? a.y + a.h - 18 : a.y + 18, yb = below ? b.y + 18 : b.y + b.h - 18, trunk = x1 + dir * 14;
        if (clear(yb, a, b)) line("M" + x1 + " " + ya + "H" + trunk + "V" + yb + "H" + x2, lit);
        else {
          var over = nearest(between.concat(tops[0] - 12, bottoms[deep - 1] + 8).filter(function (m) { return clear(m, a, b); }), yb);
          line("M" + x1 + " " + ya + "H" + trunk + "V" + over + "H" + (x2 - dir * 20) + "V" + yb + "H" + x2, lit);
        }
        say(k.label, lit, "over", mid + dir * 4, yb - 5, room - 16);
      });
      uses.forEach(function (o) {
        var from = PAD + 80, y = who.offsetTop + who.offsetHeight / 2, m = (from + o.x - PAD) / 2 + 2, to = uses.length === 1 ? y : o.y + o.h / 2;
        line("M" + from + " " + y + "H" + m + "V" + to + "H" + o.x, !picked || picked.path[0] === o.id);
      });
      Object.keys(nodes).forEach(function (id) { nodes[id].box.classList.toggle("is-dim", !!picked && picked.path.indexOf(id) < 0); });
    }

    function legend() {
      var row = el("p", "arch-legend");
      areas.map(function (a) { return a.kind; }).filter(function (k, i, all) { return KINDS[k] && all.indexOf(k) === i; }).forEach(function (k) {
        var item = el("span", null, KINDS[k]);
        item.prepend(el("i", "arch-key arch-key--" + k));
        row.appendChild(item);
      });
      return row;
    }
    function pick(flow, tab) {
      picked = flow;
      [].forEach.call(tabs.children, function (t) { t.setAttribute("aria-pressed", String(t === tab)); });
      foot.replaceChildren();
      if (!flow) foot.appendChild(legend());
      else {
        var steps = el("ol", "arch-steps"), cost = el("div", "arch-price");
        (flow.steps || []).forEach(function (step) { steps.appendChild(el("li", null, step)); });
        cost.append(el("small", null, "Cost"), el("b", null, flow.cost));
        if (flow.note) cost.appendChild(el("span", null, flow.note));
        foot.append(steps, cost);
      }
      wire();
    }
    var all = arch.links ? [null].concat(flows) : flows;
    all.forEach(function (flow) {
      var b = el("button", "arch-tab", flow ? flow.name : "Everything");
      b.type = "button";
      b.addEventListener("click", function () { pick(flow, b); });
      tabs.appendChild(b);
    });
    // the drawing in words, for who cannot see it
    map.setAttribute("role", "group");
    map.setAttribute("aria-label", links.map(function (k) { return (nodes[k.from] || {}).label + " to " + (nodes[k.to] || {}).label + (k.label ? ": " + k.label : ""); }).join(". "));
    scroll.appendChild(map);
    if (all.length > 1) card.appendChild(tabs);
    card.append(scroll, foot);
    parent.appendChild(card);
    place();
    if (all.length) pick(all[0], tabs.firstChild);
    new ResizeObserver(place).observe(scroll);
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
    var card = el("div", "arch-card"), tabs = el("div", "arch-tabs"), body = el("div", "arch-inside"), foot = el("div", "arch-foot");
    var draw = { layers: drawLayers, tree: drawTree, states: drawStates };
    function pick(i) {
      var d = list[i];
      [].forEach.call(tabs.children, function (t, j) { t.setAttribute("aria-pressed", String(j === i)); });
      body.replaceChildren();
      foot.replaceChildren();
      if (d.note) body.appendChild(el("p", "arch-says", d.note));
      (draw[d.kind] || function () { body.appendChild(el("p", "arch-note", "No drawing for " + d.kind + " yet.")); })(body, d);
      foot.hidden = !d.source;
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
    host.appendChild(el("h1", "arch-title", window.BABUL_MODEL.product.name + " architecture"));
    host.appendChild(el("p", "arch-lede", arch.summary));

    if ((arch.headlines || []).length) {
      var facts = el("dl", "arch-facts");
      arch.headlines.forEach(function (h) {
        var f = el("div");
        f.append(el("dt", null, h.label), el("dd", null, h.value));
        if (h.note) f.appendChild(el("p", null, h.note));
        facts.appendChild(f);
      });
      host.appendChild(facts);
    }
    drawSystem(section(host, "The system", (arch.flows || []).length ? "Pick an action to follow it through the parts." : null), arch);
    if ((arch.inside || []).length) drawInside(section(host, "Inside it"), arch.inside);

    var failing = arch.parts.filter(function (p) { return p.ifDown; });
    if (failing.length) {
      var breaks = section(host, "What breaks");
      table(breaks, ["If this fails", "The person sees", "Their data"],
        failing.map(function (p) { return [p.label, p.ifDown.user || "", claim(p.ifDown.data || "", p.ifDown)]; }));
      sources(breaks, failing.map(function (p) { return [p.label, p.ifDown]; }));
    }

    var costs = arch.parts.filter(function (p) { return p.cost && !p.cost.hide; });
    var free = costs.filter(function (p) { return p.cost.today === "$0"; }), paid = costs.filter(function (p) { return p.cost.today !== "$0"; });
    var cost = section(host, "Cost");
    if (paid.length) table(cost, ["Part", "Today", "Grows with"], paid.map(function (p) { return [p.label, claim(p.cost.today, p.cost), p.cost.grows || ""]; }));
    if (free.length) cost.appendChild(el("p", "arch-free", "Costs nothing: " + free.map(function (p) { return p.label; }).join(", ") + "."));
    sources(cost, costs.map(function (p) { return [p.label, p.cost]; }));

    if (arch.growth) drawGrowth(section(host, "If it grows", arch.growth.summary), arch.growth);

    var two = el("div", "arch-two");
    if ((arch.data || []).length) table(section(two, "Where the data goes"), null, arch.data.map(function (d) { return [d.what, d.where]; }));
    if ((arch.unknowns || []).length) {
      var gaps = el("ul", "arch-gaps");
      arch.unknowns.forEach(function (u) { gaps.appendChild(el("li", null, u)); });
      section(two, "Not known yet").appendChild(gaps);
    }
    host.appendChild(two);
    if (arch.verified) host.appendChild(el("p", "arch-checked", "Last checked " + arch.verified));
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
