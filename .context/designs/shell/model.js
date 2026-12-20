/* The derived model of the set — window.BABUL_MODEL.
 * ============================================================================
 * Derived once from what crawl.js read out of the HTML, and shared by the shell
 * and every view, so no two of them can disagree about what a page or a state is.
 * One file holds every state of a page; ?state=<name> picks one (expand.js).  */
(function () {
  var S = window.BABUL_SHELL;
  if (S) S.buildModel = build;
  function build() {
    var B = window.BABUL || {}, DEFAULT_STATE = "data";
    var pageOf = function (id) { return String(id).split(".")[0]; };

    var meta = {}, groups = [], byName = {};
    B.pages.forEach(function (p) {
      var name = p.id.split("/")[0];
      var m = meta[p.id] = {
        id: p.id, name: p.name, group: name, file: p.id + ".html", page: p,
        states: [{ name: DEFAULT_STATE, note: p.note, file: p.id + ".html" }].concat(p.states.map(function (s) {
          return { name: s.name, note: s.note, file: p.id + ".html?state=" + s.name };
        })),
        from: [], to: [],   // the pages one tap before and after this one
      };
      // Pages come in the order a person reaches them, so groups do too.
      if (!byName[name]) groups.push((byName[name] = { name: name, pages: [] }));
      byName[name].pages.push(m);
    });

    /* A return (back) leads nowhere new, and an auto link is not a tap: neither is
       how a person gets to a page. */
    (B.links || []).forEach(function (l) {
      var from = meta[pageOf(l.from)], to = meta[pageOf(l.to)];
      if (l.back || l.tap === false || !from || !to || from === to || from.to.indexOf(to) >= 0) return;
      from.to.push(to);
      to.from.push(from);
    });

    window.BABUL_MODEL = {
      product: B.product || {},
      DEFAULT_STATE: DEFAULT_STATE,
      meta: meta,
      groups: groups,         // [{ name, pages: [meta] }]
      components: (B.components || {}).components || [],
      assets: B.assets || {},
    };
  }
})();
