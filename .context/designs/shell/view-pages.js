/* Pages: every page of the set as a small live picture, by group, in the order a
 * person reaches them. A picture opens its page; how pages connect is said on the
 * page itself (shell.js, about).                                              */
(function () {
  var S = window.BABUL_SHELL;
  if (!S) return;

  S.onBuild = function () {
    var M = window.BABUL_MODEL, el = S.el;
    var frame = (M.product.frames || {})[S.size] || { w: 390, h: 844 };
    // A phone is shown to its full height; a window is wide, so it gets a wider picture.
    var width = frame.w > 600 ? 248 : 168, scale = width / frame.w;

    var host = el("div", "pages");
    M.groups.forEach(function (g) {
      var section = el("section", "pages-group"), head = el("h2", "shell-h2", S.words(g.name));
      head.appendChild(el("span", "shell-count", String(g.pages.length)));
      section.appendChild(head);
      var grid = el("div", "pages-grid");
      grid.style.setProperty("--thumb-w", width + "px");
      g.pages.forEach(function (p) {
        var card = S.link("pages-card", S.at(p.file)), thumb = el("span", "pages-thumb"), view = el("iframe");
        thumb.style.height = Math.round(frame.h * scale) + "px";
        view.loading = "lazy";
        view.tabIndex = -1;
        view.setAttribute("aria-hidden", "true");
        view.style.cssText = "width:" + frame.w + "px;height:" + frame.h + "px;transform:scale(" + scale + ")";
        view.src = S.at(p.file) + "?bare";
        thumb.inert = true; // a page that focuses its own input must not take the keyboard
        thumb.appendChild(view);
        card.appendChild(thumb);
        card.appendChild(el("b", null, p.name));
        if (p.states.length > 1) card.appendChild(el("span", "pages-states", p.states.length + " states"));
        grid.appendChild(card);
      });
      section.appendChild(grid);
      host.appendChild(section);
    });
    S.canvas.appendChild(host);
    document.title = M.product.name + " — Pages";
  };
})();
