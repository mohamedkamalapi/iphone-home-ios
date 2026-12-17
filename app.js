/* ============================================================
   iPhone Home — mobile shop system
   part 1: state, helpers, shell, router, dashboard, POS
   ============================================================ */
(function () {
  "use strict";

  var KEY = "iphonehome_v1";
  var A = window.A = {};

  /* ---------------- helpers ---------------- */
  function uid(p) { return (p || "x") + Math.random().toString(36).slice(2, 9); }
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = "0" + n; return n; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(/[^\d.-]/g, "")); return isNaN(n) ? 0 : n; }
  function money(n) { return (Math.round((n || 0) * 100) / 100).toLocaleString("en-US") + " ج.م"; }
  function money0(n) { return Math.round(n || 0).toLocaleString("en-US") + " ج.م"; }
  function nowISO() { return new Date().toISOString(); }
  function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function daysAgo(n) { return new Date(startOfDay(new Date()).getTime() - n * 86400000); }
  function fmtDate(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
  }
  function fmtTime(iso) { return new Date(iso).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "2-digit", minute: "2-digit" }); }
  function fmtDT(iso) { return fmtDate(iso) + " · " + fmtTime(iso); }
  function dayKey(d) { var x = new Date(d); return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate()); }
  function sum(list, f) { return list.reduce(function (a, x) { return a + (f ? f(x) : x); }, 0); }
  function byId(list, id) { return (list || []).filter(function (x) { return x.id === id; })[0]; }
  A.uid = uid; A.esc = esc; A.num = num; A.money = money; A.money0 = money0;
  A.nowISO = nowISO; A.fmtDate = fmtDate; A.fmtTime = fmtTime; A.fmtDT = fmtDT;
  A.startOfDay = startOfDay; A.daysAgo = daysAgo; A.sum = sum; A.byId = byId; A.pad = pad; A.dayKey = dayKey;

  /* ---------------- icons ---------------- */
  var IC = {
    dash: '<path d="M3 3h7v7H3zM14 3h7v4h-7zM14 10h7v11h-7zM3 13h7v8H3z"/>',
    pos: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 8h10M7 12h6M7 16h4"/>',
    box: '<path d="M12 3l9 5v8l-9 5-9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    inv: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
    truck: '<path d="M3 6h11v9H3zM14 10h4l3 3v2h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
    user: '<circle cx="12" cy="8" r="3.4"/><path d="M4.5 21c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
    wrench: '<path d="M14 6a4 4 0 105 5l-9 9-4-4 8-10z"/>',
    down: '<path d="M12 4v14"/><path d="M6 13l6 6 6-6"/>',
    up: '<path d="M12 20V6"/><path d="M6 11l6-6 6 6"/>',
    chart: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    scan: '<path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 12h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="7" y="14" width="10" height="7" rx="1"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
    wallet: '<path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M3 7l2-3h11l2 3"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    excel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8l8 8M16 8l-8 8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    barcode: '<path d="M3 5v14M6 5v14M9 5v10M12 5v14M15 5v10M18 5v14M21 5v14"/>',
    branch: '<path d="M12 3l9 6H3z"/><path d="M5 9v11h14V9"/>',
    logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'
  };
  function icon(n, cls) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") + ' fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (IC[n] || "") + "</svg>"; }
  A.icon = icon;
  var APPLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
  A.APPLE = APPLE;

  /* ---------------- state ---------------- */
  var db;
  function defaults() {
    return {
      settings: {
        storeName: "ايفون هوم", tagline: "موبايلات وإكسسوارات وصيانة", phone: "01000000000",
        address: "القاهرة", taxNo: "", footer: "شكراً لتعاملكم معنا · الاستبدال خلال ٣ أيام بشرط العلبة",
        currency: "ج.م", theme: "black", labelCols: 3, showPrice: true
      },
      branches: [{ id: "br1", name: "الفرع الرئيسي" }],
      users: [{ id: "u1", name: "أحمد رجب", role: "owner", user: "owner" }, { id: "u2", name: "محمد سيد", role: "cashier", user: "cashier" }, { id: "u3", name: "كريم فتحي", role: "tech", user: "tech" }],
      accounts: [{ id: "ac1", name: "الخزنة", kind: "cash" }, { id: "ac2", name: "البنك", kind: "bank" }, { id: "ac3", name: "فودافون كاش", kind: "wallet" }],
      categories: [], products: [], pieces: [], sales: [], receipts: [],
      suppliers: [], customers: [], maint: [], entries: [],
      seq: { sale: 1000, receipt: 100, maint: 40, piece: 200000 }
    };
  }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    db = raw ? JSON.parse(raw) : null;
    if (!db || typeof db !== "object") db = defaults();
    var d = defaults();
    Object.keys(d).forEach(function (k) { if (db[k] == null) db[k] = d[k]; });
    Object.keys(d.settings).forEach(function (k) { if (db.settings[k] == null) db.settings[k] = d.settings[k]; });
    Object.keys(d.seq).forEach(function (k) { if (typeof db.seq[k] !== "number") db.seq[k] = d.seq[k]; });
    A.db = db;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast("تعذر الحفظ", "r"); } }
  A.save = save;
  A.reset = function () { db = defaults(); A.db = db; save(); };

  function nextNo(k) { db.seq[k] = (db.seq[k] || 0) + 1; return db.seq[k]; }
  function nextCode() { db.seq.piece = (db.seq.piece || 0) + 1; return String(db.seq.piece); }
  A.nextNo = nextNo; A.nextCode = nextCode;

  function prod(id) { return byId(db.products, id); }
  function catName(id) { var c = byId(db.categories, id); return c ? c.name : "—"; }
  function stockOf(p) { return db.pieces.filter(function (x) { return x.productId === p.id && x.status === "in"; }).length; }
  function freePiece(pid) { return db.pieces.filter(function (x) { return x.productId === pid && x.status === "in"; })[0]; }
  A.prod = prod; A.catName = catName; A.stockOf = stockOf; A.freePiece = freePiece;

  function toast(msg) {
    var el = document.querySelector(".toast");
    if (el) el.remove();
    el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2400);
  }
  A.toast = toast;

  function modal(opts) {
    var bg = document.createElement("div");
    bg.className = "modal-bg";
    bg.innerHTML = '<div class="modal' + (opts.wide ? " wide" : "") + '">' +
      '<div class="modal-head"><h2>' + (opts.title || "") + '</h2><button class="btn btn-sm btn-ghost" data-close>' + icon("x") + "</button></div>" +
      '<div class="modal-body">' + (opts.body || "") + "</div>" +
      (opts.foot ? '<div class="modal-foot">' + opts.foot + "</div>" : "") + "</div>";
    document.body.appendChild(bg);
    function close() { bg.remove(); }
    bg.addEventListener("click", function (e) { if (e.target === bg || e.target.closest("[data-close]")) close(); });
    var api = { el: bg.querySelector(".modal"), close: close };
    if (opts.onMount) opts.onMount(api.el, close);
    return api;
  }
  A.modal = modal;

  /* ---------------- printing ---------------- */
  function printRoot() {
    var r = document.getElementById("print-root");
    if (!r) { r = document.createElement("div"); r.id = "print-root"; document.body.appendChild(r); }
    return r;
  }
  A.printHTML = function (html) {
    printRoot().innerHTML = html;
    document.body.classList.add("printing");
    setTimeout(function () { window.print(); document.body.classList.remove("printing"); }, 60);
  };
  A.printTable = function (title, sub, heads, rows, total) {
    var html = '<div style="padding:10mm;font-family:Almarai,sans-serif;color:#000">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:10px">' +
      '<div><div style="font-size:16pt;font-weight:800">' + esc(db.settings.storeName) + "</div><div style='font-size:9pt'>" + esc(db.settings.tagline) + "</div></div>" +
      '<div style="text-align:end;font-size:9pt">' + esc(db.settings.phone) + "<br>" + esc(db.settings.address) + "</div></div>" +
      '<div style="font-size:13pt;font-weight:800;margin-bottom:2px">' + esc(title) + "</div>" +
      '<div style="font-size:9pt;color:#333;margin-bottom:8px">' + esc(sub) + "</div>" +
      '<table style="width:100%;border-collapse:collapse;font-size:9.5pt">' +
      "<thead><tr>" + heads.map(function (h) { return '<th style="text-align:start;border-bottom:1px solid #000;padding:5px 6px">' + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr>" + r.map(function (c) { return '<td style="border-bottom:1px solid #ddd;padding:5px 6px">' + esc(c) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table>" +
      (total ? '<div style="margin-top:8px;font-size:11pt;font-weight:800">' + esc(total) + "</div>" : "") +
      "</div>";
    A.printHTML(html);
  };
  A.printReceipt = function (sale) {
    var s = db.settings;
    var html = '<div style="width:80mm;padding:4mm;font-family:Almarai,sans-serif;color:#000;font-size:9pt">' +
      '<div style="text-align:center;font-size:13pt;font-weight:800">' + esc(s.storeName) + "</div>" +
      '<div style="text-align:center;font-size:8pt">' + esc(s.tagline) + " · " + esc(s.phone) + "</div>" +
      '<div style="border-top:1px dashed #000;margin:4mm 0 2mm"></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:8pt"><span>فاتورة #' + sale.no + "</span><span>" + fmtDT(sale.ts) + "</span></div>" +
      (sale.customerName ? '<div style="font-size:8pt">العميل: ' + esc(sale.customerName) + "</div>" : "") +
      '<table style="width:100%;border-collapse:collapse;margin-top:2mm;font-size:8.5pt">' +
      sale.lines.map(function (l) {
        return '<tr><td style="padding:1mm 0">' + esc(l.name) + " ×" + l.qty + '</td><td style="text-align:end">' + money0(l.price * l.qty) + "</td></tr>";
      }).join("") + "</table>" +
      '<div style="border-top:1px dashed #000;margin:2mm 0"></div>' +
      (sale.discount ? '<div style="display:flex;justify-content:space-between;font-size:8.5pt"><span>خصم</span><span>-' + money0(sale.discount) + "</span></div>" : "") +
      '<div style="display:flex;justify-content:space-between;font-size:12pt;font-weight:800;margin-top:1mm"><span>الإجمالي</span><span>' + money0(sale.total) + "</span></div>" +
      '<div style="display:flex;justify-content:space-between;font-size:8pt;margin-top:1mm"><span>' + esc(payLabel(sale.method)) + "</span><span>" + fmtTime(sale.ts) + "</span></div>" +
      '<div style="text-align:center;font-size:8pt;margin-top:4mm">' + esc(s.footer) + "</div></div>";
    A.printHTML(html);
  };

  /* ---------------- labels ---------------- */
  A.labelsHTML = function (pieces, product) {
    var s = db.settings;
    var cols = s.labelCols || 3;
    return '<div class="label-sheet" style="grid-template-columns:repeat(' + cols + ',1fr)">' +
      pieces.map(function (pc) {
        var p = product || prod(pc.productId);
        return '<div class="label"><div class="lb-nm">' + esc(p ? p.name : "") + "</div>" +
          '<div class="lb-bc">' + window.Barcode.toSvg(pc.code) + "</div>" +
          '<div class="lb-cd num">' + esc(pc.code) + "</div>" +
          (s.showPrice ? '<div class="lb-pr num">' + money0(pc.price) + "</div>" : "") + "</div>";
      }).join("") + "</div>";
  };
  A.labelModal = function (pieces, product) {
    var m = modal({
      wide: true,
      title: "طباعة الباركود (" + pieces.length + " ملصق)",
      body: '<div style="background:var(--el);border-radius:14px;padding:10px;max-height:52vh;overflow:auto">' + A.labelsHTML(pieces, product) + "</div>" +
        '<div class="hint">كل ملصق فيه اسم المحل واسم الصنف والباركود وسعر البيع.</div>',
      foot: '<button class="btn" data-close>تم</button><div class="spacer"></div><button class="btn btn-p" id="l-print">' + icon("print") + " طباعة الملصقات</button>"
    });
    m.el.querySelector("#l-print").onclick = function () {
      pieces.forEach(function (pc) { pc.printedAt = nowISO(); });
      save();
      A.printHTML('<div style="padding:6mm">' + A.labelsHTML(pieces, product) + "</div>");
    };
  };

  /* ---------------- payments ---------------- */
  var PAYS = [
    { id: "cash", label: "كاش", ic: "cash" },
    { id: "bank", label: "بنك", ic: "wallet" },
    { id: "instapay", label: "إنستاباي", ic: "phone" },
    { id: "installment", label: "تقسيط", ic: "clock" }
  ];
  function payLabel(id) { var p = PAYS.filter(function (x) { return x.id === id; })[0]; return p ? p.label : id; }
  A.PAYS = PAYS; A.payLabel = payLabel;

  /* ---------------- navigation ---------------- */
  var NAV = [
    { id: "dashboard", label: "لوحة التحكم", ic: "dash" },
    { id: "pos", label: "نقطة البيع", ic: "pos" },
    { id: "products", label: "المنتجات", ic: "box" },
    { id: "invoices", label: "الفواتير", ic: "inv" },
    { id: "suppliers", label: "الموردون", ic: "truck" },
    { id: "customers", label: "العملاء", ic: "user" },
    { id: "maint", label: "الصيانة", ic: "wrench" },
    { id: "in", label: "الوارد", ic: "down" },
    { id: "out", label: "الصادر", ic: "up" },
    { id: "reports", label: "التقارير", ic: "chart" },
    { id: "settings", label: "الإعدادات", ic: "gear" }
  ];
  A.NAV = NAV;

  var VIEWS = {};
  A.views = VIEWS;

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", db.settings.theme || "black");
  }
  A.applyTheme = applyTheme;

  function shell() {
    var nav = NAV.map(function (n) {
      return '<a href="#/' + n.id + '" class="' + (route === n.id ? "on" : "") + '">' + icon(n.ic) + "<span>" + n.label + "</span></a>";
    }).join("");
    var tabs = ["dashboard", "pos", "products", "maint", "settings"].map(function (id) {
      var n = NAV.filter(function (x) { return x.id === id; })[0];
      if (id === "pos") return '<a href="#/pos" class="fab' + (route === "pos" ? " on" : "") + '"><span class="f">' + icon("scan") + "</span><span>بيع</span></a>";
      return '<a href="#/' + id + '" class="' + (route === id ? "on" : "") + '">' + icon(n.ic) + "<span>" + n.label + "</span></a>";
    }).join("");
    return '<div class="wm">' + APPLE + "</div>" +
      '<div class="shell"><aside class="side">' +
        '<div class="brand">' + APPLE + '<div><b>' + esc(db.settings.storeName) + "</b><span>" + esc(db.settings.tagline) + "</span></div></div>" +
        '<nav class="nav">' + nav + "</nav>" +
        '<div class="side-foot"><div class="av">أ</div><div><div class="u-n">' + esc(db.users[0].name) + '</div><div class="u-r">المالك</div></div></div>' +
      "</aside>" +
      '<main class="main" id="view"></main></div>' +
      '<nav class="tabbar">' + tabs + "</nav>";
  }

  var route = "dashboard";
  function go(id) {
    route = id;
    if (location.hash !== "#/" + id) location.hash = "#/" + id;
    render();
  }
  A.go = go;

  function render() {
    applyTheme();
    document.body.innerHTML = shell();
    var v = document.getElementById("view");
    var fn = VIEWS[route] || VIEWS.dashboard;
    v.innerHTML = fn ? fn() : "";
    if (A.after[route]) A.after[route](v);
  }
  A.render = render;
  A.after = {};

  function readHash() {
    var m = /^#\/([a-zA-Z]+)/.exec(location.hash || "");
    return m && VIEWS[m[1]] ? m[1] : "dashboard";
  }

  /* ---------------- scopes / stats ---------------- */
  function salesBetween(from, to) {
    return db.sales.filter(function (s) { var t = new Date(s.ts); return t >= from && t < to; });
  }
  function statsBetween(from, to) {
    var s = salesBetween(from, to);
    var revenue = sum(s, function (x) { return x.total; });
    var cogs = sum(s, function (x) { return sum(x.lines, function (l) { return (l.cost || 0) * (l.qty || 1); }); });
    var items = sum(s, function (x) { return sum(x.lines, function (l) { return l.qty || 1; }); });
    var exp = db.entries.filter(function (e) { return e.type === "out" && e.cat !== "بضاعة ومشتريات" && new Date(e.ts) >= from && new Date(e.ts) < to; });
    var expenses = sum(exp, function (e) { return e.amount; });
    var maint = db.maint.filter(function (m) { return m.status === "delivered" && m.deliveredAt && new Date(m.deliveredAt) >= from && new Date(m.deliveredAt) < to; });
    var maintIn = sum(maint, function (m) { return m.price; });
    return { sales: s, revenue: revenue, cogs: cogs, profit: revenue - cogs, items: items, expenses: expenses, maint: maintIn, count: s.length };
  }
  A.statsBetween = statsBetween;

  function delta(now, before) {
    if (!before) return now > 0 ? 100 : 0;
    return Math.round(((now - before) / before) * 1000) / 10;
  }
  function deltaHTML(d, suffix) {
    var cls = d > 0 ? "up" : d < 0 ? "dn" : "wn";
    return '<span class="' + cls + '">' + (d > 0 ? "+" : "") + d + (suffix || "%") + "</span>";
  }
  A.deltaHTML = deltaHTML;

  /* ---------------- dashboard ---------------- */
  VIEWS.dashboard = function () {
    var range = A.dashRange || "today";
    var from, to = new Date(startOfDay(new Date()).getTime() + 86400000);
    if (range === "today") from = startOfDay(new Date());
    else if (range === "week") from = daysAgo(6);
    else from = daysAgo(29);
    var t = statsBetween(from, to);
    var prevFrom = new Date(from.getTime() - (to.getTime() - from.getTime()));
    var p = statsBetween(prevFrom, from);

    var low = db.products.filter(function (x) { return x.active !== false; })
      .map(function (x) { return { p: x, n: stockOf(x) }; })
      .filter(function (x) { return x.n <= (x.p.minStock || 2); })
      .sort(function (a, b) { return a.n - b.n; }).slice(0, 4);
    var pending = db.maint.filter(function (m) { return m.status !== "delivered" && m.status !== "cancelled"; });
    var receivables = sum(db.sales.filter(function (s) { return s.method === "installment"; }), function (s) { return s.total - (s.paid || 0); });
    var payables = sum(db.suppliers, function (s) { return supplierBalance(s.id); });

    function kpi(lb, val, d, extra) {
      return '<div class="c"><small>' + lb + "</small><b class='num'>" + val + "</b>" +
        (extra != null ? '<span class="wn">' + extra + "</span>" : deltaHTML(d)) + "</div>";
    }
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d0 = daysAgo(i), d1 = new Date(d0.getTime() + 86400000);
      var st = statsBetween(d0, d1);
      days.push({ lb: d0.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "short" }), s: st.revenue, e: st.expenses });
    }
    var max = Math.max(1, Math.max.apply(null, days.map(function (x) { return Math.max(x.s, x.e); })));
    var bars = days.map(function (x) {
      return '<div class="bg"><i style="height:' + Math.max(2, Math.round(x.s / max * 100)) + '%"></i>' +
        '<i class="ex" style="height:' + Math.max(2, Math.round(x.e / max * 100)) + '%"></i></div>';
    }).join("");
    var barsLb = days.map(function (x) { return "<span>" + x.lb + "</span>"; }).join("");

    return '<div class="page-head"><div><h1>لوحة التحكم</h1><div class="sub">' + esc(db.settings.storeName) + " · " + esc(db.branches[0].name) + " · " + fmtDate(nowISO()) + '</div></div>' +
      '<div class="head-actions"><div class="seg" id="d-range">' +
        '<button data-r="today" class="' + (range === "today" ? "on" : "") + '">اليوم</button>' +
        '<button data-r="week" class="' + (range === "week" ? "on" : "") + '">أسبوع</button>' +
        '<button data-r="month" class="' + (range === "month" ? "on" : "") + '">شهر</button></div>' +
        '<a class="btn btn-p" href="#/pos">' + icon("scan") + " بيع جديد</a></div></div>" +

      '<div class="g k4" style="margin-bottom:12px">' +
        kpi("الإيرادات", money0(t.revenue), delta(t.revenue, p.revenue)) +
        kpi("صافي الربح", money0(t.profit), delta(t.profit, p.profit)) +
        kpi("القطع المبيعة", String(t.items), delta(t.items, p.items, "")) +
        kpi("المصاريف", money0(t.expenses), delta(t.expenses, p.expenses)) +
      "</div>" +

      '<div class="g k2" style="margin-bottom:12px">' +
        '<div class="c"><small>المبيعات والمصاريف · آخر ٧ أيام</small><div class="bars">' + bars + '</div><div class="bars"><div class="lb">' + barsLb + '</div></div>' +
          '<div class="legend"><span><em style="background:var(--bl)"></em>مبيعات</span><span><em style="background:var(--or)"></em>مصاريف</span></div></div>' +
        '<div class="c"><small>تنبيهات</small>' +
          (low.length ? low.map(function (x) {
            return '<div class="row"><span>' + esc(x.p.name) + '</span><span class="tag ' + (x.n === 0 ? "rd" : "or") + '">' + (x.n === 0 ? "خلص" : x.n + " متبقي") + "</span></div>";
          }).join("") : '<div class="row"><span>المخزون كويس</span><span class="tag gr">تمام</span></div>') +
          '<div class="row"><span>صيانة في انتظار</span><span class="tag or">' + pending.length + "</span></div>" +
          '<div class="row"><span>مستحق على العملاء</span><span class="tag">' + money0(receivables) + "</span></div>" +
          '<div class="row"><span>مستحق للموردين</span><span class="tag">' + money0(payables) + "</span></div>" +
        "</div></div>" +

      '<div class="g k2">' +
        '<div class="card"><div class="card-head"><h2>' + icon("wrench") + ' الصيانة</h2><a class="btn btn-sm" href="#/maint">الكل</a></div><div>' +
          (pending.length ? pending.slice(0, 4).map(function (m) {
            return '<div class="row" style="padding:11px 15px"><span>' + esc(m.brand + " " + m.model) + " · " + esc(m.issue) + '</span><span class="tag ' + (m.status === "ready" ? "gr" : "or") + '">' + esc(maintLabel(m.status)) + "</span></div>";
          }).join("") : '<div class="empty">مفيش أجهزة في الصيانة</div>') + "</div></div>" +
        '<div class="card"><div class="card-head"><h2>' + icon("inv") + ' آخر الفواتير</h2><a class="btn btn-sm" href="#/invoices">الكل</a></div><div>' +
          (db.sales.length ? db.sales.slice().sort(function (a, b) { return a.ts < b.ts ? 1 : -1; }).slice(0, 4).map(function (s) {
            return '<div class="row" style="padding:11px 15px"><span>فاتورة #' + s.no + " · " + fmtTime(s.ts) + '</span><b class="num">' + money0(s.total) + "</b></div>";
          }).join("") : '<div class="empty">مفيش فواتير</div>') + "</div></div>" +
      "</div>";
  };
  A.after.dashboard = function (view) {
    var seg = view.querySelector("#d-range");
    if (seg) seg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-r]");
      if (!b) return;
      A.dashRange = b.dataset.r;
      render();
    });
  };

  function supplierBalance(id) {
    var bought = sum(db.receipts.filter(function (r) { return r.supplierId === id; }), function (r) { return r.total - (r.paid || 0); });
    return bought;
  }
  A.supplierBalance = supplierBalance;

  function maintLabel(st) {
    return { waiting: "في انتظار", received: "تم الاستلام", progress: "جاري الإصلاح", ready: "جاهز", delivered: "تم التسليم", cancelled: "ملغي" }[st] || st;
  }
  A.maintLabel = maintLabel;

  /* ---------------- POS ---------------- */
  var POS = { cat: "all", q: "", lines: [], disc: 0, pay: "cash", customerId: "" };
  A.POS = POS;

  function cartTotals() {
    var sub = sum(POS.lines, function (l) { return l.price * l.qty; });
    var disc = Math.min(num(POS.disc), sub);
    return { sub: sub, disc: disc, total: sub - disc };
  }
  A.cartTotals = cartTotals;

  VIEWS.pos = function () {
    var cats = db.categories.filter(function (c) { return db.products.some(function (p) { return p.categoryId === c.id && p.active !== false; }); });
    var list = db.products.filter(function (p) { return p.active !== false; })
      .filter(function (p) { return POS.cat === "all" || p.categoryId === POS.cat; })
      .filter(function (p) { return !POS.q || (p.name + " " + p.code).toLowerCase().indexOf(POS.q.toLowerCase()) > -1; })
      .slice(0, 24);
    var t = cartTotals();
    return '<div class="page-head"><div><h1>نقطة البيع</h1><div class="sub">امسح الباركود أو اختار صنف · ' + esc(db.branches[0].name) + '</div></div>' +
      '<div class="head-actions"><a class="btn" href="#/products">' + icon("box") + " إدارة المنتجات</a></div></div>" +
      '<div class="pos"><div>' +
        '<div class="scanbar">' + icon("scan") + '<input id="pos-scan" placeholder="امسح الباركود أو اكتب اسم الصنف…" autocomplete="off"><button class="btn btn-sm" id="pos-clear">تفريغ</button></div>' +
        '<div class="chips" id="pos-cats"><button data-cat="all" class="' + (POS.cat === "all" ? "on" : "") + '">كل الأصناف</button>' +
          cats.map(function (c) { return '<button data-cat="' + c.id + '" class="' + (POS.cat === c.id ? "on" : "") + '">' + esc(c.name) + "</button>"; }).join("") + "</div>" +
        '<div class="prods" id="pos-grid">' + (list.length ? list.map(function (p) {
          var n = stockOf(p);
          return '<button class="pcard" data-add="' + p.id + '"><span class="pc-c">' + esc(catName(p.categoryId)) + '</span><span class="pc-n">' + esc(p.name) + '</span>' +
            '<span class="pc-b"><span class="pc-p num">' + money0(p.price) + '</span><span class="pc-s">' + (n ? n + " متاح" : "خلص") + "</span></span></button>";
        }).join("") : '<div class="empty" style="grid-column:1/-1">مفيش أصناف بالبحث ده</div>') + "</div>" +
      "</div>" +
      '<aside class="cart"><div class="cart-head"><div style="font-weight:800;display:flex;align-items:center;gap:7px">' + icon("inv") + ' الفاتورة <span class="tag bl" id="c-count">' + POS.lines.length + '</span></div>' +
        '<button class="btn btn-sm btn-ghost" id="c-clear">تفريغ</button></div>' +
        '<div class="cart-lines" id="c-lines">' + (POS.lines.length ? POS.lines.map(function (l, i) {
          return '<div class="cline"><div class="cl-n">' + esc(l.name) + '<div class="cl-c num">' + esc(l.code || "") + '</div></div>' +
            '<div class="qty"><button data-q="-" data-i="' + i + '">−</button><span>' + l.qty + '</span><button data-q="+" data-i="' + i + '">+</button></div>' +
            '<div class="cl-p num">' + money0(l.price * l.qty) + '</div><button class="btn btn-sm btn-ghost" data-del="' + i + '">' + icon("x") + "</button></div>";
        }).join("") : '<div class="empty">الفاتورة فاضية<br>امسح باركود القطعة</div>') + "</div>" +
        '<div class="cart-foot">' +
          '<div class="trow"><span>الإجمالي</span><b class="num">' + money0(t.sub) + "</b></div>" +
          '<div class="disc-row"><div class="field"><label>خصم (ج.م)</label><input class="input num" id="c-disc" inputmode="decimal" value="' + (POS.disc || "") + '" placeholder="0"></div>' +
          '<div class="field"><label>العميل</label><select class="select" id="c-cust"><option value="">بدون</option>' +
            db.customers.map(function (c) { return '<option value="' + c.id + '"' + (POS.customerId === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select></div></div>" +
          '<div class="trow total"><span>المطلوب</span><b class="num" id="c-total">' + money0(t.total) + "</b></div>" +
          '<div class="pay" id="c-pay">' + PAYS.map(function (p) {
            return '<button data-pay="' + p.id + '" class="' + (POS.pay === p.id ? "on" : "") + '">' + icon(p.ic) + " " + p.label + "</button>";
          }).join("") + "</div>" +
          '<button class="btn btn-g btn-lg btn-block" id="c-charge">' + icon("check") + " تحصيل " + money0(t.total) + "</button>" +
          '<button class="btn btn-block btn-sm" id="c-hold">تعليق الفاتورة</button>' +
        "</div></aside></div>";
  };

  function addLine(pid, code) {
    var p = prod(pid);
    if (!p) return;
    var exist = POS.lines.filter(function (l) { return l.productId === pid && !code; })[0];
    if (exist && !code) { exist.qty += 1; }
    else POS.lines.push({ productId: pid, name: p.name, code: code || "", price: p.price, cost: p.cost, qty: 1 });
    render();
  }
  A.addLine = addLine;

  A.after.pos = function (view) {
    var scan = view.querySelector("#pos-scan");
    if (scan) {
      scan.focus();
      scan.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        var v = scan.value.trim();
        if (!v) return;
        var pc = db.pieces.filter(function (x) { return x.code === v && x.status === "in"; })[0];
        if (pc) { addLine(pc.productId, pc.code); scan.value = ""; return; }
        var p = db.products.filter(function (x) { return (x.code === v || x.name.toLowerCase().indexOf(v.toLowerCase()) > -1) && x.active !== false; })[0];
        if (p) { addLine(p.id); scan.value = ""; return; }
        toast("مفيش صنف بالكود ده");
      });
      scan.addEventListener("input", function () {
        POS.q = scan.value.trim();
        var grid = view.querySelector("#pos-grid");
        var cats = db.categories;
        var list = db.products.filter(function (p) { return p.active !== false; })
          .filter(function (p) { return POS.cat === "all" || p.categoryId === POS.cat; })
          .filter(function (p) { return !POS.q || (p.name + " " + p.code).toLowerCase().indexOf(POS.q.toLowerCase()) > -1; }).slice(0, 24);
        grid.innerHTML = list.length ? list.map(function (p) {
          var n = stockOf(p);
          return '<button class="pcard" data-add="' + p.id + '"><span class="pc-c">' + esc(catName(p.categoryId)) + '</span><span class="pc-n">' + esc(p.name) + '</span>' +
            '<span class="pc-b"><span class="pc-p num">' + money0(p.price) + '</span><span class="pc-s">' + (n ? n + " متاح" : "خلص") + "</span></span></button>";
        }).join("") : '<div class="empty" style="grid-column:1/-1">مفيش أصناف بالبحث ده</div>';
      });
    }
    view.querySelector("#pos-clear").onclick = function () { POS.q = ""; render(); };
    view.querySelector("#c-clear").onclick = function () { POS.lines = []; POS.disc = 0; render(); };
    view.addEventListener("click", function (e) {
      var a = e.target.closest("[data-add]");
      if (a) return addLine(a.dataset.add);
      var c = e.target.closest("[data-cat]");
      if (c) { POS.cat = c.dataset.cat; return render(); }
      var q = e.target.closest("[data-q]");
      if (q) {
        var i = Number(q.dataset.i);
        if (q.dataset.q === "+") POS.lines[i].qty += 1; else POS.lines[i].qty = Math.max(1, POS.lines[i].qty - 1);
        return render();
      }
      var d = e.target.closest("[data-del]");
      if (d) { POS.lines.splice(Number(d.dataset.del), 1); return render(); }
      var pay = e.target.closest("[data-pay]");
      if (pay) { POS.pay = pay.dataset.pay; return render(); }
    });
    var disc = view.querySelector("#c-disc");
    if (disc) disc.addEventListener("input", function () { POS.disc = num(disc.value); var t = cartTotals(); view.querySelector("#c-total").textContent = money0(t.total); view.querySelector("#c-charge").textContent = "تحصيل " + money0(t.total); });
    var cust = view.querySelector("#c-cust");
    if (cust) cust.onchange = function () { POS.customerId = cust.value; };
    view.querySelector("#c-charge").onclick = function () { charge(true); };
    view.querySelector("#c-hold").onclick = function () {
      A.holds = A.holds || [];
      A.holds.push({ lines: POS.lines.slice(), disc: POS.disc });
      POS.lines = []; POS.disc = 0;
      toast("الفاتورة اتحفظت في المعلّقة"); render();
    };
  };

  function charge(print) {
    if (!POS.lines.length) return toast("الفاتورة فاضية");
    var t = cartTotals();
    var cust = byId(db.customers, POS.customerId);
    var no = nextNo("sale");
    var sale = {
      id: uid("s"), no: no, ts: nowISO(), branchId: db.branches[0].id, userId: db.users[0].id,
      lines: POS.lines.map(function (l) { return { productId: l.productId, name: l.name, code: l.code, price: l.price, cost: l.cost, qty: l.qty }; }),
      subtotal: t.sub, discount: t.disc, total: t.total, method: POS.pay,
      customerId: POS.customerId, customerName: cust ? cust.name : "", paid: POS.pay === "installment" ? Math.round(t.total * 0.4) : t.total, note: ""
    };
    /* consume stock */
    POS.lines.forEach(function (l) {
      var n = l.qty;
      var pcs = db.pieces.filter(function (x) { return x.productId === l.productId && x.status === "in"; });
      if (l.code) { var one = pcs.filter(function (x) { return x.code === l.code; })[0]; if (one) { one.status = "sold"; one.saleId = sale.id; n -= 1; } }
      pcs.filter(function (x) { return x.status === "in"; }).slice(0, Math.max(0, n)).forEach(function (x) { x.status = "sold"; x.saleId = sale.id; });
    });
    db.sales.push(sale);
    db.entries.push({ id: uid("e"), ts: sale.ts, type: "in", cat: "مبيعات", amount: sale.total, note: "فاتورة #" + sale.no, account: "ac1", ref: sale.id });
    save();
    POS.lines = []; POS.disc = 0; POS.customerId = "";
    toast("تم حفظ الفاتورة #" + sale.no);
    render();
    if (print) A.printReceipt(sale);
  }
  A.charge = charge;

  /* ---------------- boot ---------------- */
  A.boot = function () {
    load();
    if (!db.products.length) { A.seed && A.seed(); }
    route = readHash();
    applyTheme();
    window.addEventListener("hashchange", function () {
      var r = readHash();
      if (r !== route) { route = r; render(); }
    });
    render();
  };
})();
