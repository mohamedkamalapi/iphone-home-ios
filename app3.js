/* ============================================================
   part 3: repairs, accounts (in/out), reports, settings, seed
   ============================================================ */
(function () {
  "use strict";
  var A = window.A, V = A.views;
  var esc = A.esc, num = A.num, money0 = A.money0, icon = A.icon, toast = A.toast, modal = A.modal, save = A.save;
  var db = function () { return A.db; };

  /* ---------------- repairs ---------------- */
  var MV = { tab: "open" };
  var STATUS = [
    { id: "waiting", label: "في انتظار", cls: "or" },
    { id: "progress", label: "جاري الإصلاح", cls: "bl" },
    { id: "ready", label: "جاهز", cls: "gr" },
    { id: "delivered", label: "تم التسليم", cls: "" }
  ];
  A.STATUS = STATUS;

  V.maint = function () {
    var d = db();
    var all = d.maint.slice().sort(function (a, b) { return a.ts < b.ts ? 1 : -1; });
    var open = all.filter(function (m) { return m.status !== "delivered" && m.status !== "cancelled"; });
    var list = MV.tab === "open" ? open : all.filter(function (m) { return m.status === "delivered"; });
    var income = A.sum(all.filter(function (m) { return m.status === "delivered"; }), function (m) { return m.price; });
    return '<div class="page-head"><div><h1>الصيانة</h1><div class="sub">' + open.length + " جهاز على الكونتر · " + all.filter(function (m) { return m.status === "delivered"; }).length + ' تم تسليمهم</div></div>' +
      '<div class="head-actions"><div class="seg" id="m-tab"><button data-t="open" class="' + (MV.tab === "open" ? "on" : "") + '">على الكونتر (' + open.length + ')</button><button data-t="done" class="' + (MV.tab === "done" ? "on" : "") + '">تم التسليم</button></div>' +
      '<button class="btn btn-p" id="m-new">' + icon("plus") + " جهاز جديد</button></div></div>" +
      '<div class="g k4" style="margin-bottom:12px">' +
        '<div class="c"><small>أجهزة على الكونتر</small><b class="num">' + open.length + '</b><span class="wn">محتاجة متابعة</span></div>' +
        '<div class="c"><small>جاهزة للتسليم</small><b class="num">' + all.filter(function (m) { return m.status === "ready"; }).length + '</b><span class="up">كلم العميل</span></div>' +
        '<div class="c"><small>إيراد الصيانة</small><b class="num">' + money0(income) + '</b><span class="up">تم تسليمها</span></div>' +
        '<div class="c"><small>متوسط السعر</small><b class="num">' + money0(all.length ? income / Math.max(1, all.filter(function (m) { return m.status === "delivered"; }).length) : 0) + '</b><span class="up">للجهاز</span></div>' +
      "</div>" +
      '<div class="g" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' +
      (list.length ? list.map(function (m) {
        var st = STATUS.filter(function (s) { return s.id === m.status; })[0] || STATUS[0];
        return '<div class="c"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">' +
          '<div><div style="font-weight:800;font-size:13.5px">' + esc(m.brand + " " + m.model) + '</div><div style="font-size:11.5px;color:var(--mut)">' + esc(m.customer) + " · " + esc(m.phone) + "</div></div>" +
          '<span class="tag ' + st.cls + '">' + esc(st.label) + "</span></div>" +
          '<div style="font-size:12px;color:var(--mut);margin-top:8px">' + esc(m.issue) + "</div>" +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;gap:8px">' +
          '<b class="num">' + money0(m.price) + "</b>" +
          '<div style="display:flex;gap:5px"><button class="btn btn-sm" data-mnext="' + m.id + '">' + icon("check") + ' تغيير الحالة</button>' +
          '<button class="btn btn-sm" data-mprint="' + m.id + '">' + icon("print") + '</button><button class="btn btn-sm" data-medit="' + m.id + '">' + icon("edit") + "</button></div></div></div>";
      }).join("") : '<div class="empty">مفيش أجهزة في القسم ده</div>') + "</div>";
  };
  A.after.maint = function (view) {
    view.querySelector("#m-new").onclick = function () { maintModal(null); };
    view.querySelector("#m-tab").addEventListener("click", function (e) {
      var b = e.target.closest("[data-t]");
      if (b) { MV.tab = b.dataset.t; A.render(); }
    });
    view.addEventListener("click", function (e) {
      var n = e.target.closest("[data-mnext]");
      if (n) return statusModal(n.dataset.mnext);
      var p = e.target.closest("[data-mprint]");
      if (p) return printTicket(A.byId(db().maint, p.dataset.mprint));
      var ed = e.target.closest("[data-medit]");
      if (ed) return maintModal(ed.dataset.medit);
    });
  };

  function statusModal(id) {
    var m0 = A.byId(db().maint, id);
    var m = modal({
      title: "حالة الجهاز #" + m0.no,
      body: '<div style="display:flex;flex-direction:column;gap:8px">' + STATUS.map(function (s) {
        return '<button class="btn' + (m0.status === s.id ? " btn-p" : "") + '" data-set="' + s.id + '" style="justify-content:flex-start">' + esc(s.label) + "</button>";
      }).join("") + "</div>",
      foot: '<button class="btn" data-close>إغلاق</button>'
    });
    m.el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-set]");
      if (!b) return;
      var st = b.dataset.set;
      m0.status = st;
      if (st === "delivered" && !m0.deliveredAt) {
        m0.deliveredAt = A.nowISO();
        db().entries.push({ id: A.uid("e"), ts: m0.deliveredAt, type: "in", cat: "صيانات", amount: m0.price, note: "صيانة #" + m0.no + " · " + m0.brand + " " + m0.model, account: "ac1", ref: m0.id });
      }
      save(); m.close(); A.render(); toast("الحالة بقت: " + A.maintLabel(st));
    });
  }

  function printTicket(m) {
    A.printHTML('<div style="width:80mm;padding:4mm;font-family:Almarai,sans-serif;color:#000;font-size:9pt">' +
      '<div style="text-align:center;font-size:13pt;font-weight:800">' + esc(db().settings.storeName) + "</div>" +
      '<div style="text-align:center;font-size:8pt">إيصال استلام جهاز للصيانة</div>' +
      '<div style="border-top:1px dashed #000;margin:3mm 0"></div>' +
      '<div style="font-size:8.5pt">رقم: <b>#' + m.no + "</b> · " + A.fmtDate(m.ts) + "</div>" +
      '<div style="font-size:8.5pt">العميل: ' + esc(m.customer) + " · " + esc(m.phone) + "</div>" +
      '<div style="font-size:8.5pt">الجهاز: ' + esc(m.brand + " " + m.model) + "</div>" +
      '<div style="font-size:8.5pt">العيب: ' + esc(m.issue) + "</div>" +
      '<div style="display:flex;justify-content:space-between;font-size:11pt;font-weight:800;margin-top:2mm"><span>التقدير</span><span>' + money0(m.price) + "</span></div>" +
      '<div style="text-align:center;font-size:7.5pt;margin-top:4mm">الاستلام بموجب الإيصال ده · المدة حسب توافر قطعة الغيار</div></div>');
  }

  function maintModal(id) {
    var m0 = id ? A.byId(db().maint, id) : { customer: "", phone: "", brand: "", model: "", imei: "", issue: "", price: "", cost: "", deposit: 0, tech: "" };
    var m = modal({
      title: id ? "تعديل جهاز صيانة" : "جهاز صيانة جديد",
      body: '<div class="form-grid">' +
        '<div class="field"><label>اسم العميل</label><input class="input" id="m-cust" value="' + esc(m0.customer) + '"></div>' +
        '<div class="field"><label>الهاتف</label><input class="input num" id="m-phone" value="' + esc(m0.phone) + '"></div>' +
        '<div class="field"><label>الماركة</label><input class="input" id="m-brand" value="' + esc(m0.brand) + '"></div>' +
        '<div class="field"><label>الموديل</label><input class="input" id="m-model" value="' + esc(m0.model) + '"></div>' +
        '<div class="field"><label>IMEI / سيريال</label><input class="input num" id="m-imei" value="' + esc(m0.imei || "") + '"></div>' +
        '<div class="field"><label>الفني</label><select class="select" id="m-tech">' + db().users.map(function (u) { return '<option' + (m0.tech === u.name ? " selected" : "") + ">" + esc(u.name) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field full"><label>العيب</label><input class="input" id="m-issue" value="' + esc(m0.issue) + '" placeholder="مثال: شاشة مكسورة"></div>' +
        '<div class="field"><label>السعر للعميل</label><input class="input num" id="m-price" inputmode="decimal" value="' + (m0.price || "") + '"></div>' +
        '<div class="field"><label>تكلفة القطعة</label><input class="input num" id="m-cost" inputmode="decimal" value="' + (m0.cost || "") + '"></div></div>',
      foot: '<button class="btn" data-close>إلغاء</button><div class="spacer"></div><button class="btn btn-p" id="m-save">حفظ</button>'
    });
    m.el.querySelector("#m-save").onclick = function () {
      var cust = A.formVal(m.el, "#m-cust").trim();
      if (!cust) return toast("اكتب اسم العميل");
      var obj = id ? A.byId(db().maint, id) : { id: A.uid("m"), no: A.nextNo("maint"), ts: A.nowISO(), status: "waiting", deliveredAt: null };
      obj.customer = cust; obj.phone = A.formVal(m.el, "#m-phone").trim();
      obj.brand = A.formVal(m.el, "#m-brand").trim(); obj.model = A.formVal(m.el, "#m-model").trim();
      obj.imei = A.formVal(m.el, "#m-imei").trim(); obj.tech = A.formVal(m.el, "#m-tech");
      obj.issue = A.formVal(m.el, "#m-issue").trim();
      obj.price = num(A.formVal(m.el, "#m-price")); obj.cost = num(A.formVal(m.el, "#m-cost"));
      if (!id) db().maint.push(obj);
      save(); m.close(); A.render(); toast("تم الحفظ");
    };
  }

  /* ---------------- accounts: in / out ---------------- */
  var ACC = { range: 30 };
  function entriesOf(type) {
    var from = A.daysAgo(ACC.range);
    return db().entries.filter(function (e) { return e.type === type && new Date(e.ts) >= from; }).sort(function (a, b) { return a.ts < b.ts ? 1 : -1; });
  }
  function sideView(type) {
    var d = db();
    var list = entriesOf(type);
    var other = entriesOf(type === "in" ? "out" : "in");
    var total = A.sum(list, function (e) { return e.amount; });
    var otherTotal = A.sum(other, function (e) { return e.amount; });
    var net = type === "in" ? total - otherTotal : otherTotal - total;
    var cats = {};
    list.forEach(function (e) { cats[e.cat] = (cats[e.cat] || 0) + e.amount; });
    var isIn = type === "in";
    return '<div class="page-head"><div><h1>' + (isIn ? "الوارد" : "الصادر") + '</h1><div class="sub">' +
      (isIn ? "كل الفلوس الداخلة للخزنة" : "كل الفلوس الخارجة من الخزنة") + " · آخر " + ACC.range + " يوم</div></div>" +
      '<div class="head-actions"><select class="select" id="a-range" style="max-width:150px">' +
        [7, 30, 90, 3650].map(function (r) { return '<option value="' + r + '"' + (ACC.range === r ? " selected" : "") + ">" + (r > 3000 ? "كل الفترة" : "آخر " + r + " يوم") + "</option>"; }).join("") + "</select>" +
      '<button class="btn" id="a-print">' + icon("print") + ' طباعة</button>' +
      '<button class="btn btn-p" id="a-new">' + icon("plus") + " حركة جديدة</button></div></div>" +
      '<div class="g k4" style="margin-bottom:12px">' +
        '<div class="c"><small>إجمالي ' + (isIn ? "الوارد" : "الصادر") + '</small><b class="num">' + money0(total) + '</b><span class="' + (isIn ? "up" : "dn") + '">' + list.length + " حركة</span></div>" +
        '<div class="c"><small>' + (isIn ? "الصادر" : "الوارد") + ' (للمقارنة)</small><b class="num">' + money0(otherTotal) + '</b><span class="wn">في نفس الفترة</span></div>' +
        '<div class="c"><small>الصافي</small><b class="num">' + money0(net) + '</b><span class="' + (net >= 0 ? "up" : "dn") + '">' + (net >= 0 ? "موجب" : "سالب") + "</span></div>" +
        '<div class="c"><small>أكبر بند</small><b class="num">' + money0(list.length ? Math.max.apply(null, list.map(function (e) { return e.amount; })) : 0) + '</b><span class="wn">' +
          esc(list.length ? list.slice().sort(function (a, b) { return b.amount - a.amount; })[0].cat : "—") + "</span></div>" +
      "</div>" +
      '<div class="g k2"><div class="card"><div class="card-head"><h2>' + icon("chart") + ' الإجماليات بالبند</h2></div><div class="card-body">' +
        (Object.keys(cats).length ? Object.keys(cats).map(function (k) {
          return '<div class="row"><span>' + esc(k) + '</span><b class="num">' + money0(cats[k]) + "</b></div>";
        }).join("") : '<div class="empty">مفيش حركات</div>') + "</div></div>" +
      '<div class="card"><div class="card-head"><h2>' + icon(isIn ? "down" : "up") + ' سجل الحركات</h2></div><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>التاريخ</th><th>البند</th><th>البيان</th><th class="r">المبلغ</th></tr></thead><tbody>' +
        (list.length ? list.map(function (e) {
          return '<tr><td class="num" style="white-space:nowrap">' + A.fmtDate(e.ts) + '</td><td><span class="tag ' + (isIn ? "gr" : "rd") + '">' + esc(e.cat) + "</span></td>" +
            "<td>" + esc(e.note || "—") + '</td><td class="r num" style="font-weight:800">' + (isIn ? "+" : "−") + money0(e.amount) + "</td></tr>";
        }).join("") : '<tr><td colspan="4"><div class="empty">مفيش حركات في الفترة دي</div></td></tr>') + "</tbody></table></div></div></div>";
  }
  V["in"] = function () { return sideView("in"); };
  V.out = function () { return sideView("out"); };
  function afterSide(type) {
    return function (view) {
      view.querySelector("#a-new").onclick = function () { entryModal(type); };
      view.querySelector("#a-range").onchange = function (e) { ACC.range = Number(e.target.value); A.render(); };
      view.querySelector("#a-print").onclick = function () {
        var list = entriesOf(type);
        A.printTable(type === "in" ? "كشف الحركات الواردة" : "كشف الحركات الصادرة", "آخر " + ACC.range + " يوم",
          ["التاريخ", "البند", "البيان", "المبلغ"],
          list.map(function (e) { return [A.fmtDate(e.ts), e.cat, e.note || "—", money0(e.amount)]; }),
          "الإجمالي " + money0(A.sum(list, function (e) { return e.amount; })));
      };
    };
  }
  A.after["in"] = afterSide("in");
  A.after.out = afterSide("out");

  var OUT_CATS = ["بضاعة ومشتريات", "إيجار المحل", "مرتبات", "كهرباء ومياه", "إنترنت", "صيانة", "تسويق", "مواصلات", "مصاريف أخرى"];
  var IN_CATS = ["مبيعات", "صيانات", "إيراد آخر", "تحصيل عميل"];
  function entryModal(type) {
    var isIn = type === "in";
    var cats = isIn ? IN_CATS : OUT_CATS;
    var m = modal({
      title: isIn ? "حركة وارد جديدة" : "حركة صادر جديدة",
      body: '<div class="form-grid">' +
        '<div class="field"><label>البند</label><select class="select" id="e-cat">' + cats.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>المبلغ (ج.م)</label><input class="input num" id="e-amt" inputmode="decimal" placeholder="0"></div>' +
        '<div class="field full"><label>البيان</label><input class="input" id="e-note" placeholder="مثال: إيجار شهر ديسمبر"></div>' +
        '<div class="field"><label>الخزنة / الحساب</label><select class="select" id="e-acc">' + db().accounts.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>التاريخ</label><input class="input" id="e-date" type="date" value="' + A.dayKey(new Date()) + '"></div></div>',
      foot: '<button class="btn" data-close>إلغاء</button><div class="spacer"></div><button class="btn btn-p" id="e-save">حفظ</button>'
    });
    m.el.querySelector("#e-save").onclick = function () {
      var amt = num(A.formVal(m.el, "#e-amt"));
      if (amt <= 0) return toast("اكتب المبلغ");
      var day = A.formVal(m.el, "#e-date") || A.dayKey(new Date());
      db().entries.push({
        id: A.uid("e"), ts: new Date(day + "T12:00:00").toISOString(), type: type,
        cat: A.formVal(m.el, "#e-cat"), amount: amt, note: A.formVal(m.el, "#e-note").trim(),
        account: A.formVal(m.el, "#e-acc"), ref: ""
      });
      save(); m.close(); A.render(); toast("تم حفظ الحركة");
    };
  }

  /* ---------------- reports ---------------- */
  var RV = { range: 7 };
  V.reports = function () {
    var from = A.daysAgo(RV.range - 1), to = new Date(A.startOfDay(new Date()).getTime() + 86400000);
    var t = A.statsBetween(from, to);
    var paySplit = A.PAYS.map(function (p) {
      var s = t.sales.filter(function (x) { return x.method === p.id; });
      return { label: p.label, total: A.sum(s, function (x) { return x.total; }), count: s.length };
    });
    var byCat = {};
    t.sales.forEach(function (s) {
      s.lines.forEach(function (l) {
        var p = A.prod(l.productId);
        var k = p ? A.catName(p.categoryId) : "أخرى";
        byCat[k] = (byCat[k] || 0) + l.price * l.qty;
      });
    });
    var byProd = {};
    t.sales.forEach(function (s) { s.lines.forEach(function (l) { byProd[l.name] = (byProd[l.name] || 0) + l.price * l.qty; }); });
    var topProd = Object.keys(byProd).sort(function (a, b) { return byProd[b] - byProd[a]; }).slice(0, 6);
    var days = [];
    for (var i = RV.range - 1; i >= 0; i--) {
      var d0 = A.daysAgo(i), d1 = new Date(d0.getTime() + 86400000);
      var st = A.statsBetween(d0, d1);
      days.push({ lb: d0.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" }), s: st });
    }
    return '<div class="page-head"><div><h1>التقارير</h1><div class="sub">' + A.fmtDate(from.toISOString()) + " — " + A.fmtDate(new Date().toISOString()) + '</div></div>' +
      '<div class="head-actions"><div class="seg" id="r-range">' + [[1, "اليوم"], [7, "٧ أيام"], [30, "٣٠ يوم"]].map(function (x) {
        return '<button data-r="' + x[0] + '" class="' + (RV.range === x[0] ? "on" : "") + '">' + x[1] + "</button>";
      }).join("") + '</div><button class="btn" id="r-print">' + icon("print") + " طباعة</button></div></div>" +
      '<div class="g k4" style="margin-bottom:12px">' +
        '<div class="c"><small>المبيعات</small><b class="num">' + money0(t.revenue) + '</b><span class="up">' + t.count + " فاتورة</span></div>" +
        '<div class="c"><small>ربح البضاعة</small><b class="num">' + money0(t.profit) + '</b><span class="up">بعد التكلفة</span></div>' +
        '<div class="c"><small>الصيانة</small><b class="num">' + money0(t.maint) + '</b><span class="up">مسلّمة</span></div>' +
        '<div class="c"><small>صافي الربح</small><b class="num">' + money0(t.profit + t.maint - t.expenses) + '</b><span class="' + (t.profit + t.maint - t.expenses >= 0 ? "up" : "dn") + '">' + money0(t.expenses) + " مصاريف</span></div>" +
      "</div>" +
      '<div class="g k2" style="margin-bottom:12px">' +
        '<div class="card"><div class="card-head"><h2>' + icon("chart") + ' المبيعات باليوم</h2></div><div class="card-body"><table class="tbl"><thead><tr><th>اليوم</th><th>فواتير</th><th class="r">مبيعات</th><th class="r">ربح</th></tr></thead><tbody>' +
          days.map(function (x) {
            return "<tr><td>" + x.lb + '</td><td class="num">' + x.s.count + '</td><td class="r num">' + money0(x.s.revenue) + '</td><td class="r num">' + money0(x.s.profit) + "</td></tr>";
          }).join("") + "</tbody></table></div></div>" +
        '<div class="card"><div class="card-head"><h2>' + icon("cash") + ' طرق الدفع</h2></div><div class="card-body">' +
          paySplit.map(function (p) { return '<div class="row"><span>' + esc(p.label) + ' <span class="tag">' + p.count + "</span></span><b class='num'>" + money0(p.total) + "</b></div>"; }).join("") +
          '<div class="row"><span>إجمالي</span><b class="num">' + money0(t.revenue) + "</b></div></div></div>" +
      "</div>" +
      '<div class="g k2">' +
        '<div class="card"><div class="card-head"><h2>' + icon("box") + ' أعلى الأصناف</h2></div><div class="card-body">' +
          (topProd.length ? topProd.map(function (n) { return '<div class="row"><span>' + esc(n) + '</span><b class="num">' + money0(byProd[n]) + "</b></div>"; }).join("") : '<div class="empty">مفيش مبيعات</div>') + "</div></div>" +
        '<div class="card"><div class="card-head"><h2>' + icon("layers") + ' المبيعات بالفئة</h2></div><div class="card-body">' +
          (Object.keys(byCat).length ? Object.keys(byCat).map(function (k) { return '<div class="row"><span>' + esc(k) + '</span><b class="num">' + money0(byCat[k]) + "</b></div>"; }).join("") : '<div class="empty">مفيش مبيعات</div>') + "</div></div>" +
      "</div>";
  };
  A.after.reports = function (view) {
    view.querySelector("#r-range").addEventListener("click", function (e) {
      var b = e.target.closest("[data-r]");
      if (b) { RV.range = Number(b.dataset.r); A.render(); }
    });
    view.querySelector("#r-print").onclick = function () {
      var from = A.daysAgo(RV.range - 1), to = new Date(A.startOfDay(new Date()).getTime() + 86400000);
      var t = A.statsBetween(from, to);
      A.printTable("تقرير المبيعات", "آخر " + RV.range + " يوم",
        ["الفاتورة", "التاريخ", "الدفع", "الإجمالي"],
        t.sales.map(function (s) { return [s.no, A.fmtDate(s.ts), A.payLabel(s.method), money0(s.total)]; }),
        "المبيعات " + money0(t.revenue) + " · الربح " + money0(t.profit) + " · المصاريف " + money0(t.expenses));
    };
  };

  /* ---------------- settings ---------------- */
  var SV = { tab: "store" };
  var THEMES = [
    { id: "black", name: "Space Black" },
    { id: "silver", name: "فضي" },
    { id: "blue", name: "أزرق ليلي" },
    { id: "purple", name: "بنفسجي غامق" },
    { id: "gold", name: "ذهبي تيتانيوم" }
  ];
  V.settings = function () {
    var d = db(), s = d.settings;
    var tabs = [["store", "بيانات المحل"], ["theme", "المظهر"], ["print", "الطباعة"], ["users", "المستخدمون"], ["backup", "النسخ الاحتياطي"]];
    var body = "";
    if (SV.tab === "store") {
      body = '<div class="card"><div class="card-head"><h2>بيانات المحل</h2></div><div class="card-body"><div class="form-grid">' +
        '<div class="field"><label>اسم المحل</label><input class="input" id="st-name" value="' + esc(s.storeName) + '"></div>' +
        '<div class="field"><label>الوصف</label><input class="input" id="st-tag" value="' + esc(s.tagline) + '"></div>' +
        '<div class="field"><label>الهاتف</label><input class="input num" id="st-phone" value="' + esc(s.phone) + '"></div>' +
        '<div class="field"><label>العنوان</label><input class="input" id="st-addr" value="' + esc(s.address) + '"></div>' +
        '<div class="field"><label>الرقم الضريبي</label><input class="input num" id="st-tax" value="' + esc(s.taxNo || "") + '"></div>' +
        '<div class="field"><label>كلام أسفل الريسيت</label><input class="input" id="st-footer" value="' + esc(s.footer) + '"></div>' +
        '</div><div style="margin-top:12px"><button class="btn btn-p" id="st-save">حفظ البيانات</button></div></div></div>' +
        '<div class="card" style="margin-top:12px"><div class="card-head"><h2>الفروع</h2></div><div class="card-body">' +
        d.branches.map(function (b) { return '<div class="row"><span>' + esc(b.name) + '</span><span class="tag gr">نشط</span></div>'; }).join("") +
        '<div class="hint" style="margin-top:8px">النظام جاهز لأكتر من فرع، والحالي فرع واحد.</div></div></div>';
    } else if (SV.tab === "theme") {
      body = '<div class="card"><div class="card-head"><h2>ثيم النظام</h2></div><div class="card-body"><div style="display:flex;gap:10px;flex-wrap:wrap">' +
        THEMES.map(function (t) {
          return '<button class="btn' + (s.theme === t.id ? " btn-p" : "") + '" data-theme-set="' + t.id + '">' + esc(t.name) + "</button>";
        }).join("") + '</div><div class="hint" style="margin-top:10px">الثيم بيتحفظ ويتطبق على كل الشاشات والمطبوعات.</div></div></div>';
    } else if (SV.tab === "print") {
      body = '<div class="card"><div class="card-head"><h2>الطباعة</h2></div><div class="card-body"><div class="form-grid">' +
        '<div class="field"><label>عدد الملصقات في الصف</label><select class="select" id="pr-cols">' + [2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (s.labelCols === n ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>السعر على الملصق</label><select class="select" id="pr-price"><option value="1"' + (s.showPrice ? " selected" : "") + '>يظهر</option><option value="0"' + (!s.showPrice ? " selected" : "") + ">مخفي</option></select></div>" +
        '</div><div style="margin-top:12px;display:flex;gap:8px"><button class="btn btn-p" id="pr-save">حفظ</button>' +
        '<button class="btn" id="pr-preview">معاينة ملصق</button><button class="btn" id="pr-receipt">معاينة ريسيت</button></div></div></div>';
    } else if (SV.tab === "users") {
      body = '<div class="card"><div class="card-head"><h2>المستخدمون والصلاحيات</h2></div><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الاسم</th><th>الدور</th><th>الصلاحيات</th></tr></thead><tbody>' +
        d.users.map(function (u) {
          var perms = { owner: "كل حاجة", cashier: "بيع · منتجات · صيانة · وارد وصادر", tech: "صيانة فقط" }[u.role] || "—";
          var role = { owner: "مالك", cashier: "كاشير", tech: "فني" }[u.role] || u.role;
          return "<tr><td style='font-weight:700'>" + esc(u.name) + "</td><td><span class='tag bl'>" + role + "</span></td><td>" + esc(perms) + "</td></tr>";
        }).join("") + "</tbody></table></div></div>";
    } else {
      body = '<div class="card"><div class="card-head"><h2>النسخ الاحتياطي</h2></div><div class="card-body">' +
        '<div class="hint">البيانات محفوظة على الجهاز. نزّل نسخة احتياطية كل فترة، أو ارجع نسخة قديمة.</div>' +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn btn-p" id="bk-export">تنزيل نسخة</button>' +
        '<button class="btn" id="bk-import">استرجاع نسخة</button>' +
        '<button class="btn" id="bk-demo">إضافة بيانات تجريبية</button>' +
        '<button class="btn btn-d" id="bk-reset">مسح كل البيانات</button></div>' +
        '<input type="file" id="bk-file" accept="application/json" class="hide"></div></div>';
    }
    return '<div class="page-head"><div><h1>الإعدادات</h1><div class="sub">كل حاجة في النظام قابلة للتعديل من هنا</div></div></div>' +
      '<div class="seg" id="s-tabs" style="margin-bottom:12px">' + tabs.map(function (t) {
        return '<button data-st="' + t[0] + '" class="' + (SV.tab === t[0] ? "on" : "") + '">' + t[1] + "</button>";
      }).join("") + "</div>" + body;
  };
  A.after.settings = function (view) {
    var d = db(), s = d.settings;
    view.querySelector("#s-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-st]");
      if (b) { SV.tab = b.dataset.st; A.render(); }
    });
    if (SV.tab === "store") {
      view.querySelector("#st-save").onclick = function () {
        s.storeName = A.formVal(view, "#st-name").trim() || s.storeName;
        s.tagline = A.formVal(view, "#st-tag").trim();
        s.phone = A.formVal(view, "#st-phone").trim();
        s.address = A.formVal(view, "#st-addr").trim();
        s.taxNo = A.formVal(view, "#st-tax").trim();
        s.footer = A.formVal(view, "#st-footer").trim();
        save(); A.render(); toast("تم حفظ البيانات");
      };
    }
    if (SV.tab === "theme") {
      view.addEventListener("click", function (e) {
        var b = e.target.closest("[data-theme-set]");
        if (!b) return;
        s.theme = b.dataset.themeSet; save(); A.render(); toast("تم تغيير الثيم");
      });
    }
    if (SV.tab === "print") {
      view.querySelector("#pr-save").onclick = function () {
        s.labelCols = Number(A.formVal(view, "#pr-cols"));
        s.showPrice = A.formVal(view, "#pr-price") === "1";
        save(); A.render(); toast("تم الحفظ");
      };
      view.querySelector("#pr-preview").onclick = function () {
        var pc = A.db.pieces.filter(function (x) { return x.status === "in"; }).slice(0, 6);
        A.labelModal(pc, null);
      };
      view.querySelector("#pr-receipt").onclick = function () {
        A.printReceipt({ no: 9999, ts: A.nowISO(), lines: [{ name: "شاحن آيفون 20 وات", price: 380, qty: 1 }], subtotal: 380, discount: 0, total: 380, method: "cash" });
      };
    }
    if (SV.tab === "backup") {
      view.querySelector("#bk-export").onclick = function () {
        var blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "iphone-home-backup-" + A.dayKey(new Date()) + ".json";
        a.click();
      };
      view.querySelector("#bk-import").onclick = function () { view.querySelector("#bk-file").click(); };
      view.querySelector("#bk-file").onchange = function (e) {
        var f = e.target.files[0];
        if (!f) return;
        var fr = new FileReader();
        fr.onload = function () { try { A.db = JSON.parse(fr.result); save(); A.render(); toast("تم الاسترجاع"); } catch (err) { toast("الملف مش صالح"); } };
        fr.readAsText(f);
      };
      view.querySelector("#bk-demo").onclick = function () { A.seed(); A.render(); toast("تمت إضافة بيانات تجريبية"); };
      view.querySelector("#bk-reset").onclick = function () {
        if (!confirm("هيتم مسح كل البيانات. متأكد؟")) return;
        A.reset(); A.render(); toast("تم المسح");
      };
    }
  };

  /* ---------------- seed ---------------- */
  A.seed = function () {
    var d = db();
    var br = d.branches[0].id;
    var cats = ["موبايلات", "شواحن", "وصلات", "سماعات", "شاشات حماية", "جرابات", "بلوجات", "ساعات"];
    cats.forEach(function (n) { if (!d.categories.some(function (c) { return c.name === n; })) d.categories.push({ id: A.uid("cat"), name: n }); });
    function cid(n) { var c = d.categories.filter(function (x) { return x.name === n; })[0]; return c ? c.id : d.categories[0].id; }
    var demo = [
      ["iPhone 15 Pro Max 256 جيجا تيتانيوم", "موبايلات", 42000, 48900, 2],
      ["iPhone 14 Pro 128 جيجا", "موبايلات", 31000, 36500, 1],
      ["Samsung Galaxy S24 Ultra 256", "موبايلات", 38000, 44500, 2],
      ["Xiaomi Redmi Note 13 128", "موبايلات", 6200, 7500, 3],
      ["شاحن آيفون 20 وات أصلي", "شواحن", 240, 380, 9],
      ["شاحن سامسونج 25 وات", "شواحن", 210, 320, 14],
      ["شاحن بلوجات 33 وات Type-C", "بلوجات", 180, 275, 20],
      ["وصلة Type-C to Lightning ١ متر", "وصلات", 45, 90, 32],
      ["وصلة USB-C to USB-C ٢ متر", "وصلات", 55, 110, 18],
      ["سماعة سلكية Samsung AKG", "سماعات", 90, 160, 12],
      ["إيربودز Pro 2", "سماعات", 380, 650, 4],
      ["شاشة حماية زجاج 9D", "شاشات حماية", 18, 60, 60],
      ["شاشة حماية خصوصية Privacy", "شاشات حماية", 25, 120, 22],
      ["جراب سيليكون شفاف MagSafe", "جرابات", 30, 75, 40],
      ["جراب كفر حماية أسود", "جرابات", 45, 110, 22],
      ["ساعة Apple Watch Series 9 41mm", "ساعات", 9500, 11500, 2]
    ];
    demo.forEach(function (x) {
      if (d.products.some(function (p) { return p.name === x[0]; })) return;
      var p = { id: A.uid("p"), code: "P" + A.nextCode(), name: x[0], categoryId: cid(x[1]), brand: x[1] === "موبايلات" ? "Apple/Samsung" : "", cost: x[2], price: x[3], minStock: 2, warranty: 12, active: true, createdAt: A.nowISO() };
      d.products.push(p);
      for (var i = 0; i < x[4]; i++) d.pieces.push({ id: A.uid("pc"), code: A.nextCode(), productId: p.id, price: p.price, branchId: br, status: "in", createdAt: A.nowISO() });
    });
    [["شركة النور للاكسسوارات", "01001234567", "جملة شواحن ووصلات", "آجل ٣٠ يوم"],
     ["مؤسسة السعد للتوكيلات", "01122334455", "موبايلات وسامسونج", "نقدي"],
     ["شركة الأمانة للموبايلات", "01277889900", "موبايلات صيني وتوكيلات", "آجل ٦٠ يوم"],
     ["مؤسسة الصفا للتوزيع", "01099887766", "جرابات وشاشات حماية", "نقدي"]].forEach(function (x) {
      if (!d.suppliers.some(function (s) { return s.name === x[0]; })) d.suppliers.push({ id: A.uid("sup"), name: x[0], phone: x[1], company: x[2], terms: x[3], note: "" });
    });
    [["عمرو حسن", "01011122233", "مدينة نصر"], ["سارة محمد", "01222233344", "المعادي"],
     ["خالد إبراهيم", "01333344455", "شبرا"], ["منى عبد الرحمن", "01444455566", "الهرم"],
     ["يوسف طارق", "01555566677", "مصر الجديدة"]].forEach(function (x) {
      if (!d.customers.some(function (c) { return c.name === x[0]; })) d.customers.push({ id: A.uid("cu"), name: x[0], phone: x[1], address: x[2], nid: "", note: "" });
    });
    /* sales across the last 7 days */
    var custs = d.customers.map(function (c) { return c.id; });
    var pays = ["cash", "cash", "bank", "instapay", "installment"];
    for (var day = 0; day < 7; day++) {
      var n = 2 + (day % 3);
      for (var k = 0; k < n; k++) {
        var avail = d.pieces.filter(function (x) { return x.status === "in"; });
        if (avail.length < 2) break;
        var pick = avail.slice(k, k + 2);
        var lines = pick.map(function (pc) {
          var p = A.prod(pc.productId);
          pc.status = "sold";
          return { productId: p.id, name: p.name, code: pc.code, price: pc.price, cost: p.cost, qty: 1 };
        });
        var sub = A.sum(lines, function (l) { return l.price * l.qty; });
        var ts = new Date(); ts.setDate(ts.getDate() - day); ts.setHours(10 + k * 2, 20 + k * 7, 0, 0);
        var method = pays[(day + k) % pays.length];
        var no = A.nextNo("sale");
        var sale = { id: A.uid("s"), no: no, ts: ts.toISOString(), branchId: br, userId: d.users[0].id, lines: lines, subtotal: sub, discount: 0, total: sub, method: method, customerId: custs[(day + k) % custs.length] || "", customerName: "", paid: method === "installment" ? Math.round(sub * 0.4) : sub, note: "" };
        lines.forEach(function (l) { var pcs = d.pieces.filter(function (x) { return x.code === l.code; })[0]; if (pcs) pcs.saleId = sale.id; });
        var c = A.byId(d.customers, sale.customerId);
        sale.customerName = c ? c.name : "";
        d.sales.push(sale);
        d.entries.push({ id: A.uid("e"), ts: sale.ts, type: "in", cat: "مبيعات", amount: sale.total, note: "فاتورة #" + sale.no, account: "ac1", ref: sale.id });
      }
    }
    /* two stock invoices */
    var sups = d.suppliers.map(function (s) { return s.id; });
    for (var r = 0; r < 2; r++) {
      var rlines = [];
      d.products.slice(r * 4, r * 4 + 3).forEach(function (p) {
        var qty = 3 + r, codes = [];
        for (var i2 = 0; i2 < qty; i2++) {
          var pc2 = { id: A.uid("pc"), code: A.nextCode(), productId: p.id, price: p.price, branchId: br, status: "in", createdAt: A.nowISO() };
          d.pieces.push(pc2); codes.push(pc2.code);
        }
        rlines.push({ productId: p.id, name: p.name, qty: qty, cost: p.cost, codes: codes });
      });
      var rno = A.nextNo("receipt");
      var rtot = A.sum(rlines, function (l) { return l.cost * l.qty; });
      var rts = new Date(Date.now() - (r + 1) * 30 * 3600000).toISOString();
      d.receipts.push({ id: A.uid("rc"), no: rno, ts: rts, supplierId: sups[r] || "", branchId: br, lines: rlines, total: rtot, paid: r === 1 ? rtot : 0 });
      d.entries.push({ id: A.uid("e"), ts: rts, type: "out", cat: "بضاعة ومشتريات", amount: rtot, note: "فاتورة توريد " + rno, account: "ac1", ref: "" });
    }
    /* repairs */
    [["محمد سيد", "01001234567", "Samsung", "A54", "شاشة مكسورة", 850, "waiting"],
     ["هدى عبد الله", "01122334455", "iPhone", "11", "بطارية بتنزل بسرعة", 600, "progress"],
     ["كريم فتحي", "01233445566", "Redmi", "Note 12", "مدخل الشحن مش بيشحن", 250, "ready"],
     ["نادية سمير", "01344556677", "iPhone", "13 Pro", "كاميرا مش شغالة", 700, "delivered"]].forEach(function (x, i) {
      var no = A.nextNo("maint");
      var ts = new Date(Date.now() - (i * 26 + 6) * 3600000).toISOString();
      d.maint.push({ id: A.uid("m"), no: no, ts: ts, customer: x[0], phone: x[1], brand: x[2], model: x[3], imei: "", issue: x[4], price: x[5], cost: Math.round(x[5] * 0.4), tech: "كريم فتحي", status: x[6], deliveredAt: x[6] === "delivered" ? ts : null });
      if (x[6] === "delivered") d.entries.push({ id: A.uid("e"), ts: ts, type: "in", cat: "صيانات", amount: x[5], note: "صيانة #" + no + " · " + x[2] + " " + x[3], account: "ac1", ref: "" });
    });
    /* expenses */
    [["إيجار المحل", 3000, "إيجار ديسمبر"], ["مرتبات", 2500, "مرتب الفني"], ["كهرباء ومياه", 420, "فاتورة الكهرباء"],
     ["إنترنت", 300, "خط النت"], ["تسويق", 600, "إعلان فيسبوك"]].forEach(function (e, i) {
      d.entries.push({ id: A.uid("e"), ts: new Date(Date.now() - (i + 1) * 12 * 3600000).toISOString(), type: "out", cat: e[0], amount: e[1], note: e[2], account: "ac1", ref: "" });
    });
    save();
  };
})();
