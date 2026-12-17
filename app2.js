/* ============================================================
   part 2: products, invoices (stock in), suppliers, customers
   ============================================================ */
(function () {
  "use strict";
  var A = window.A, V = A.views;
  var esc = A.esc, num = A.num, money0 = A.money0, icon = A.icon, toast = A.toast, modal = A.modal, save = A.save;
  var db = function () { return A.db; };
  A.formVal = function (el, sel) { var x = el.querySelector(sel); return x ? x.value : ""; };

  /* ---------------- products ---------------- */
  var PV = { q: "", cat: "all" };
  V.products = function () {
    var d = db();
    var list = d.products.filter(function (p) { return p.active !== false; })
      .filter(function (p) { return PV.cat === "all" || p.categoryId === PV.cat; })
      .filter(function (p) { return !PV.q || (p.name + " " + p.code).toLowerCase().indexOf(PV.q.toLowerCase()) > -1; });
    var totalPieces = A.sum(d.products, function (p) { return A.stockOf(p); });
    return '<div class="page-head"><div><h1>المنتجات</h1><div class="sub">' + d.products.length + " صنف · " + totalPieces + ' قطعة في المخزن</div></div>' +
      '<div class="head-actions"><button class="btn" id="p-cats">' + icon("layers") + ' الفئات</button>' +
      '<button class="btn" id="p-print">' + icon("print") + ' طباعة القائمة</button>' +
      '<button class="btn btn-p" id="p-new">' + icon("plus") + " صنف جديد</button></div></div>" +
      '<div class="card" style="margin-bottom:12px"><div class="card-body" style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<input class="input" id="p-q" placeholder="ابحث بالاسم أو الكود" value="' + esc(PV.q) + '" style="max-width:320px">' +
        '<select class="select" id="p-cat" style="max-width:220px"><option value="all">كل الفئات</option>' +
          d.categories.map(function (c) { return '<option value="' + c.id + '"' + (PV.cat === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select>" +
      "</div></div>" +
      '<div class="card"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الصنف</th><th>الفئة</th><th>التكلفة</th><th>سعر البيع</th><th>المخزون</th><th>الباركود</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map(function (p) {
        var n = A.stockOf(p);
        return "<tr><td><div style='font-weight:700'>" + esc(p.name) + "</div><div style='font-size:11px;color:var(--mut)'>" + esc(p.code) + "</div></td>" +
          "<td>" + esc(A.catName(p.categoryId)) + "</td>" +
          '<td class="num">' + money0(p.cost) + "</td>" +
          '<td class="num" style="font-weight:800">' + money0(p.price) + "</td>" +
          '<td><span class="tag ' + (n === 0 ? "rd" : n <= (p.minStock || 2) ? "or" : "gr") + '">' + n + "</span></td>" +
          '<td><div style="display:flex;gap:5px"><button class="btn btn-sm" data-gen="' + p.id + '">' + icon("barcode") + ' توليد</button>' +
          '<button class="btn btn-sm" data-lbl="' + p.id + '">' + icon("print") + "</button></div></td>" +
          '<td><div style="display:flex;gap:5px"><button class="btn btn-sm" data-edit="' + p.id + '">' + icon("edit") + '</button><button class="btn btn-sm" data-del="' + p.id + '">' + icon("trash") + "</button></div></td></tr>";
      }).join("") : '<tr><td colspan="7"><div class="empty">مفيش أصناف لسه — اضغط «صنف جديد»</div></td></tr>') +
      "</tbody></table></div></div>";
  };
  A.after.products = function (view) {
    var d = db();
    var q = view.querySelector("#p-q");
    q.addEventListener("input", function () {
      PV.q = q.value.trim();
      var rows = d.products.filter(function (p) { return p.active !== false; })
        .filter(function (p) { return PV.cat === "all" || p.categoryId === PV.cat; })
        .filter(function (p) { return !PV.q || (p.name + " " + p.code).toLowerCase().indexOf(PV.q.toLowerCase()) > -1; });
      view.querySelector("tbody").innerHTML = rows.length ? rows.map(function (p) {
        var n = A.stockOf(p);
        return "<tr><td><div style='font-weight:700'>" + esc(p.name) + "</div><div style='font-size:11px;color:var(--mut)'>" + esc(p.code) + "</div></td>" +
          "<td>" + esc(A.catName(p.categoryId)) + "</td>" +
          '<td class="num">' + money0(p.cost) + "</td>" +
          '<td class="num" style="font-weight:800">' + money0(p.price) + "</td>" +
          '<td><span class="tag ' + (n === 0 ? "rd" : n <= (p.minStock || 2) ? "or" : "gr") + '">' + n + "</span></td>" +
          '<td><div style="display:flex;gap:5px"><button class="btn btn-sm" data-gen="' + p.id + '">' + icon("barcode") + ' توليد</button>' +
          '<button class="btn btn-sm" data-lbl="' + p.id + '">' + icon("print") + "</button></div></td>" +
          '<td><div style="display:flex;gap:5px"><button class="btn btn-sm" data-edit="' + p.id + '">' + icon("edit") + '</button><button class="btn btn-sm" data-del="' + p.id + '">' + icon("trash") + "</button></div></td></tr>";
      }).join("") : '<tr><td colspan="7"><div class="empty">مفيش نتايج</div></td></tr>';
    });
    view.querySelector("#p-cat").onchange = function (e) { PV.cat = e.target.value; A.render(); };
    view.querySelector("#p-new").onclick = function () { productModal(null); };
    view.querySelector("#p-cats").onclick = function () { catsModal(); };
    view.querySelector("#p-print").onclick = function () {
      A.printTable("قائمة المنتجات", A.db.branches[0].name + " · " + new Date().toLocaleDateString("ar-EG-u-nu-latn"),
        ["الصنف", "الفئة", "التكلفة", "البيع", "المخزون"],
        d.products.map(function (p) { return [p.name, A.catName(p.categoryId), money0(p.cost), money0(p.price), A.stockOf(p)]; }));
    };
    view.addEventListener("click", function (e) {
      var b = e.target.closest("[data-edit]"); if (b) return productModal(b.dataset.edit);
      var g = e.target.closest("[data-gen]"); if (g) return genModal(g.dataset.gen);
      var l = e.target.closest("[data-lbl]"); if (l) return labelForProduct(l.dataset.lbl);
      var x = e.target.closest("[data-del]");
      if (x) {
        var p = A.prod(x.dataset.del);
        if (!confirm("تحذف الصنف «" + p.name + "»؟")) return;
        p.active = false; save(); A.render(); toast("تم حذف الصنف");
      }
    });
  };

  function productModal(id) {
    var d = db();
    var p = id ? A.prod(id) : { name: "", categoryId: d.categories[0] ? d.categories[0].id : "", brand: "", cost: "", price: "", minStock: 2, warranty: 12, code: "" };
    var m = modal({
      title: id ? "تعديل صنف" : "صنف جديد",
      body: '<div class="form-grid">' +
        '<div class="field full"><label>اسم الصنف</label><input class="input" id="f-name" value="' + esc(p.name) + '" placeholder="مثال: شاحن آيفون 20 وات"></div>' +
        '<div class="field"><label>الفئة</label><select class="select" id="f-cat">' + d.categories.map(function (c) { return '<option value="' + c.id + '"' + (p.categoryId === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>الماركة</label><input class="input" id="f-brand" value="' + esc(p.brand || "") + '"></div>' +
        '<div class="field"><label>سعر التكلفة</label><input class="input num" id="f-cost" inputmode="decimal" value="' + (p.cost || "") + '"></div>' +
        '<div class="field"><label>سعر البيع</label><input class="input num" id="f-price" inputmode="decimal" value="' + (p.price || "") + '"></div>' +
        '<div class="field"><label>أقل مخزون</label><input class="input num" id="f-min" inputmode="numeric" value="' + (p.minStock || 2) + '"></div>' +
        '<div class="field"><label>الضمان (شهر)</label><input class="input num" id="f-war" inputmode="numeric" value="' + (p.warranty || 0) + '"></div>' +
        '<div class="field full"><label>الباركود (يتولد أوتوماتيك لو فاضي)</label><input class="input num" id="f-code" value="' + esc(p.code || "") + '" placeholder="اتركه فاضي"></div>' +
      "</div>" + (id ? "" : '<div class="hint">هيتولد كود لكل قطعة أوتوماتيك، وتقدر تطبع الملصقات بعد الحفظ.</div>'),
      foot: '<button class="btn" data-close>إلغاء</button><div class="spacer"></div><button class="btn btn-p" id="f-save">حفظ</button>'
    });
    m.el.querySelector("#f-save").onclick = function () {
      var el = m.el;
      var name = A.formVal(el, "#f-name").trim();
      if (!name) return toast("اكتب اسم الصنف");
      var obj = id ? A.prod(id) : { id: A.uid("p"), active: true, createdAt: A.nowISO() };
      obj.name = name;
      obj.categoryId = A.formVal(el, "#f-cat");
      obj.brand = A.formVal(el, "#f-brand").trim();
      obj.cost = num(A.formVal(el, "#f-cost"));
      obj.price = num(A.formVal(el, "#f-price"));
      obj.minStock = num(A.formVal(el, "#f-min")) || 2;
      obj.warranty = num(A.formVal(el, "#f-war"));
      var code = A.formVal(el, "#f-code").trim();
      if (code) obj.code = code;
      if (!id) { obj.code = code || ("P" + A.nextCode()); d.products.push(obj); }
      save(); m.close(); A.render(); toast(id ? "تم تعديل الصنف" : "تم إضافة الصنف");
      if (!id) genModal(obj.id);
    };
  }
  A.productModal = productModal;

  function genModal(pid) {
    var p = A.prod(pid);
    var m = modal({
      title: "توليد باركود — " + p.name,
      body: '<div class="form-grid">' +
        '<div class="field"><label>عدد القطع</label><input class="input num" id="g-qty" inputmode="numeric" value="1"></div>' +
        '<div class="field"><label>السعر على الملصق</label><input class="input num" id="g-price" inputmode="decimal" value="' + p.price + '"></div>' +
        "</div><div class='hint'>كل قطعة بتاخد باركود فريد بسعرها.</div>",
      foot: '<button class="btn" data-close>إلغاء</button><div class="spacer"></div><button class="btn btn-p" id="g-go">توليد وطباعة</button>'
    });
    m.el.querySelector("#g-go").onclick = function () {
      var qty = Math.max(1, Math.round(num(A.formVal(m.el, "#g-qty"))));
      var price = num(A.formVal(m.el, "#g-price")) || p.price;
      var made = [];
      for (var i = 0; i < qty; i++) {
        var pc = { id: A.uid("pc"), code: A.nextCode(), productId: p.id, price: price, branchId: db().branches[0].id, status: "in", createdAt: A.nowISO() };
        db().pieces.push(pc); made.push(pc);
      }
      save(); m.close(); A.render(); toast("تم توليد " + made.length + " باركود");
      A.labelModal(made, p);
    };
  }
  A.genModal = genModal;

  function labelForProduct(pid) {
    var pcs = db().pieces.filter(function (x) { return x.productId === pid && x.status === "in"; });
    if (!pcs.length) return toast("مفيش قطع متاحة للصنف ده");
    A.labelModal(pcs.slice(0, 30), A.prod(pid));
  }

  function catsModal() {
    var d = db();
    var m = modal({
      title: "الفئات",
      body: '<div style="display:flex;flex-direction:column;gap:8px">' +
        d.categories.map(function (c) {
          return '<div style="display:flex;align-items:center;gap:8px"><input class="input" value="' + esc(c.name) + '" data-cat-name="' + c.id + '"><button class="btn btn-sm btn-d" data-cat-del="' + c.id + '">' + icon("trash") + "</button></div>";
        }).join("") +
        '<div style="display:flex;gap:8px;margin-top:6px"><input class="input" id="cat-new" placeholder="فئة جديدة"><button class="btn btn-p" id="cat-add">إضافة</button></div></div>',
      foot: '<button class="btn btn-p" data-close>تم</button>'
    });
    m.el.querySelector("#cat-add").onclick = function () {
      var v = A.formVal(m.el, "#cat-new").trim();
      if (!v) return;
      d.categories.push({ id: A.uid("cat"), name: v }); save(); m.close(); A.render(); toast("تمت إضافة الفئة");
    };
    m.el.addEventListener("click", function (e) {
      var del = e.target.closest("[data-cat-del]");
      if (del) { d.categories = d.categories.filter(function (c) { return c.id !== del.dataset.catDel; }); save(); m.close(); A.render(); return; }
    });
    m.el.addEventListener("change", function (e) {
      var inp = e.target.closest("[data-cat-name]");
      if (inp) { var c = A.byId(d.categories, inp.dataset.catName); if (c) c.name = inp.value.trim(); save(); }
    });
  }

  /* ---------------- invoices (stock in) ---------------- */
  V.invoices = function () {
    var d = db();
    var all = d.receipts.slice().sort(function (a, b) { return a.ts < b.ts ? 1 : -1; });
    var pieces = A.sum(all, function (r) { return A.sum(r.lines, function (l) { return l.qty; }); });
    var cost = A.sum(all, function (r) { return r.total; });
    return '<div class="page-head"><div><h1>الفواتير</h1><div class="sub">' + all.length + " فاتورة توريد · " + pieces + ' قطعة دخلت · ' + money0(cost) + '</div></div>' +
      '<div class="head-actions"><button class="btn" id="i-print">' + icon("print") + ' طباعة الكشف</button>' +
      '<button class="btn btn-p" id="i-new">' + icon("plus") + " فاتورة توريد جديدة</button></div></div>" +
      '<div class="card"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الفاتورة</th><th>التاريخ</th><th>المورد</th><th>القطع</th><th class="r">التكلفة</th><th>الباركودات</th></tr></thead><tbody>' +
      (all.length ? all.map(function (r) {
        var n = A.sum(r.lines, function (l) { return (l.codes || []).length; });
        var sup = A.byId(d.suppliers, r.supplierId);
        return '<tr><td style="font-weight:800">فاتورة ' + r.no + "</td><td class=\"num\">" + A.fmtDate(r.ts) + "</td><td>" + esc(sup ? sup.name : "بدون مورد") + "</td>" +
          '<td class="num">' + A.sum(r.lines, function (l) { return l.qty; }) + '</td><td class="r num" style="font-weight:800">' + money0(r.total) + "</td>" +
          '<td><div style="display:flex;gap:5px"><button class="btn btn-sm" data-lbls="' + r.id + '">' + icon("barcode") + " طباعة (" + n + ")</button>" +
          '<button class="btn btn-sm" data-csv="' + r.id + '">' + icon("excel") + " CSV</button></div></td></tr>";
      }).join("") : '<tr><td colspan="6"><div class="empty">مفيش فواتير لسه — اضغط «فاتورة توريد جديدة»</div></td></tr>') +
      "</tbody></table></div></div>";
  };
  A.after.invoices = function (view) {
    view.querySelector("#i-new").onclick = invoiceModal;
    view.querySelector("#i-print").onclick = function () {
      A.printTable("كشف فواتير التوريد", A.db.branches[0].name,
        ["الفاتورة", "التاريخ", "المورد", "القطع", "التكلفة"],
        db().receipts.map(function (r) {
          var s = A.byId(db().suppliers, r.supplierId);
          return [r.no, A.fmtDate(r.ts), s ? s.name : "—", A.sum(r.lines, function (l) { return l.qty; }), money0(r.total)];
        }));
    };
    view.addEventListener("click", function (e) {
      var b = e.target.closest("[data-lbls]");
      if (b) {
        var r = A.byId(db().receipts, b.dataset.lbls);
        var codes = r.lines.reduce(function (a, l) { return a.concat(l.codes || []); }, []);
        var pcs = db().pieces.filter(function (x) { return codes.indexOf(x.code) > -1; });
        return A.labelModal(pcs, null);
      }
      var c = e.target.closest("[data-csv]");
      if (c) {
        var rc = A.byId(db().receipts, c.dataset.csv);
        var rows = [["الباركود", "الصنف", "السعر", "التكلفة"]];
        rc.lines.forEach(function (l) {
          var p = A.prod(l.productId);
          (l.codes || []).forEach(function (code) { rows.push([code, l.name, p ? p.price : "", l.cost]); });
        });
        var csv = "\ufeff" + rows.map(function (r2) { return r2.join(","); }).join("\n");
        var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "barcodes-invoice-" + rc.no + ".csv";
        a.click();
        toast("تم تنزيل ملف الباركودات");
      }
    });
  };

  function invoiceModal() {
    var d = db();
    var prods = d.products.filter(function (p) { return p.active !== false; });
    function lineHTML() {
      return '<div class="rline" style="display:grid;grid-template-columns:1fr 70px 90px 34px;gap:7px;margin-bottom:7px">' +
        '<select class="select" data-p>' + prods.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + "</option>"; }).join("") + "</select>" +
        '<input class="input num" data-q inputmode="numeric" value="1" placeholder="كمية">' +
        '<input class="input num" data-c inputmode="decimal" placeholder="التكلفة">' +
        '<button class="btn btn-sm" data-rowdel>' + icon("x") + "</button></div>";
    }
    var m = modal({
      wide: true,
      title: "فاتورة توريد جديدة",
      body: '<div class="form-grid"><div class="field"><label>المورد</label><select class="select" id="i-sup"><option value="">بدون مورد</option>' +
        d.suppliers.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>اسم مورد جديد (اختياري)</label><input class="input" id="i-supname" placeholder="اسم المورد"></div></div>' +
        '<div id="i-lines">' + lineHTML() + lineHTML() + "</div>" +
        '<button class="btn btn-sm" id="i-addrow">' + icon("plus") + " سطر</button>" +
        '<div class="hint">كل قطعة بتاخد باركود أوتوماتيك، وبعد الحفظ تقدر تطبع كل الملصقات مرة واحدة.</div>',
      foot: '<button class="btn" data-close>إلغاء</button><div class="spacer"></div><button class="btn btn-p" id="i-save">حفظ وتوليد الباركودات</button>'
    });
    m.el.querySelector("#i-addrow").onclick = function () { m.el.querySelector("#i-lines").insertAdjacentHTML("beforeend", lineHTML()); };
    m.el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-rowdel]");
      if (b) { var row = b.closest(".rline"); if (m.el.querySelectorAll(".rline").length > 1) row.remove(); }
    });
    m.el.querySelector("#i-save").onclick = function () {
      var lines = [];
      m.el.querySelectorAll(".rline").forEach(function (row) {
        var pid = row.querySelector("[data-p]").value;
        var qty = Math.max(0, Math.round(num(row.querySelector("[data-q]").value)));
        if (!qty) return;
        var p = A.prod(pid);
        var cost = num(row.querySelector("[data-c]").value) || p.cost;
        var codes = [];
        for (var i = 0; i < qty; i++) {
          var pc = { id: A.uid("pc"), code: A.nextCode(), productId: p.id, price: p.price, branchId: d.branches[0].id, status: "in", createdAt: A.nowISO() };
          d.pieces.push(pc); codes.push(pc.code);
        }
        if (cost !== p.cost) p.cost = cost;
        lines.push({ productId: p.id, name: p.name, qty: qty, cost: cost, codes: codes });
      });
      if (!lines.length) return toast("اختار صنف وكمية");
      var supId = A.formVal(m.el, "#i-sup");
      var newName = A.formVal(m.el, "#i-supname").trim();
      if (!supId && newName) {
        var s = { id: A.uid("sup"), name: newName, phone: "", company: "", terms: "نقدي", note: "" };
        d.suppliers.push(s); supId = s.id;
      }
      var no = A.nextNo("receipt");
      var total = A.sum(lines, function (l) { return l.cost * l.qty; });
      var rec = { id: A.uid("rc"), no: no, ts: A.nowISO(), supplierId: supId, branchId: d.branches[0].id, lines: lines, total: total, paid: 0 };
      d.receipts.push(rec);
      d.entries.push({ id: A.uid("e"), ts: rec.ts, type: "out", cat: "بضاعة ومشتريات", amount: total, note: "فاتورة توريد " + no, account: "ac1", ref: rec.id });
      save(); m.close(); A.render();
      toast("تم حفظ الفاتورة " + no);
      var pcs = d.pieces.filter(function (x) { return rec.lines.some(function (l) { return (l.codes || []).indexOf(x.code) > -1; }); });
      A.labelModal(pcs, null);
    };
  }
  A.invoiceModal = invoiceModal;

  /* ---------------- suppliers ---------------- */
  V.suppliers = function () {
    var d = db();
    return '<div class="page-head"><div><h1>الموردون</h1><div class="sub">' + d.suppliers.length + " مورد</div></div>" +
      '<div class="head-actions"><button class="btn" id="s-print">' + icon("print") + ' طباعة القائمة</button>' +
      '<button class="btn btn-p" id="s-new">' + icon("plus") + " مورد جديد</button></div></div>" +
      '<div class="card"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>المورد</th><th>الهاتف</th><th>النشاط</th><th>الشروط</th><th>فواتير</th><th class="r">المستحق</th><th></th></tr></thead><tbody>' +
      (d.suppliers.length ? d.suppliers.map(function (s) {
        var inv = d.receipts.filter(function (r) { return r.supplierId === s.id; });
        var bal = A.supplierBalance(s.id);
        return "<tr><td style='font-weight:700'>" + esc(s.name) + "</td><td class='num'>" + esc(s.phone || "—") + "</td><td>" + esc(s.company || "—") + "</td>" +
          '<td><span class="tag">' + esc(s.terms || "نقدي") + "</span></td><td class='num'>" + inv.length + "</td>" +
          '<td class="r num" style="font-weight:800">' + money0(bal) + "</td>" +
          '<td><div style="display:flex;gap:5px"><button class="btn btn-sm" data-stm="' + s.id + '">كشف</button><button class="btn btn-sm" data-sdel="' + s.id + '">' + icon("trash") + "</button></div></td></tr>";
      }).join("") : '<tr><td colspan="7"><div class="empty">مفيش موردين لسه</div></td></tr>') +
      "</tbody></table></div></div>";
  };
  A.after.suppliers = function (view) {
    view.querySelector("#s-new").onclick = function () { supplierModal(); };
    view.querySelector("#s-print").onclick = function () {
      A.printTable("قائمة الموردين", A.db.branches[0].name, ["المورد", "الهاتف", "النشاط", "فواتير", "المستحق"],
        db().suppliers.map(function (s) {
          return [s.name, s.phone || "—", s.company || "—", db().receipts.filter(function (r) { return r.supplierId === s.id; }).length, money0(A.supplierBalance(s.id))];
        }));
    };
    view.addEventListener("click", function (e) {
      var st = e.target.closest("[data-stm]");
      if (st) {
        var s = A.byId(db().suppliers, st.dataset.stm);
        var inv = db().receipts.filter(function (r) { return r.supplierId === s.id; });
        A.printTable("كشف حساب المورد — " + s.name, s.phone + " · " + (s.company || ""),
          ["الفاتورة", "التاريخ", "القطع", "التكلفة"],
          inv.map(function (r) { return [r.no, A.fmtDate(r.ts), A.sum(r.lines, function (l) { return l.qty; }), money0(r.total)]; }),
          "الإجمالي " + money0(A.sum(inv, function (r) { return r.total; })));
        return;
      }
      var del = e.target.closest("[data-sdel]");
      if (del) {
        if (!confirm("تحذف المورد؟")) return;
        db().suppliers = db().suppliers.filter(function (x) { return x.id !== del.dataset.sdel; });
        save(); A.render();
      }
    });
  };

  function supplierModal(id) {
    var s = id ? A.byId(db().suppliers, id) : { name: "", phone: "", company: "", terms: "نقدي", note: "" };
    var m = modal({
      title: id ? "تعديل مورد" : "مورد جديد",
      body: '<div class="form-grid"><div class="field full"><label>اسم المورد</label><input class="input" id="s-name" value="' + esc(s.name) + '"></div>' +
        '<div class="field"><label>الهاتف</label><input class="input num" id="s-phone" value="' + esc(s.phone) + '"></div>' +
        '<div class="field"><label>النشاط</label><input class="input" id="s-company" value="' + esc(s.company) + '"></div>' +
        '<div class="field"><label>شروط الدفع</label><select class="select" id="s-terms">' + ["نقدي", "آجل ٣٠ يوم", "آجل ٦٠ يوم"].map(function (t) { return '<option' + (s.terms === t ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>ملاحظات</label><input class="input" id="s-note" value="' + esc(s.note || "") + '"></div></div>',
      foot: '<button class="btn" data-close>إلغاء</button><div class="spacer"></div><button class="btn btn-p" id="s-save">حفظ</button>'
    });
    m.el.querySelector("#s-save").onclick = function () {
      var name = A.formVal(m.el, "#s-name").trim();
      if (!name) return toast("اكتب اسم المورد");
      var obj = id ? A.byId(db().suppliers, id) : { id: A.uid("sup") };
      obj.name = name; obj.phone = A.formVal(m.el, "#s-phone").trim();
      obj.company = A.formVal(m.el, "#s-company").trim(); obj.terms = A.formVal(m.el, "#s-terms");
      obj.note = A.formVal(m.el, "#s-note").trim();
      if (!id) db().suppliers.push(obj);
      save(); m.close(); A.render(); toast("تم الحفظ");
    };
  }
  A.supplierModal = supplierModal;

  /* ---------------- customers ---------------- */
  V.customers = function () {
    var d = db();
    return '<div class="page-head"><div><h1>العملاء</h1><div class="sub">' + d.customers.length + " عميل</div></div>" +
      '<div class="head-actions"><button class="btn" id="cu-print">' + icon("print") + ' طباعة القائمة</button>' +
      '<button class="btn btn-p" id="cu-new">' + icon("plus") + " عميل جديد</button></div></div>" +
      '<div class="card"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>العميل</th><th>الهاتف</th><th>العنوان</th><th>فواتير</th><th class="r">إجمالي الشراء</th><th class="r">مستحق</th><th></th></tr></thead><tbody>' +
      (d.customers.length ? d.customers.map(function (c) {
        var sales = d.sales.filter(function (s) { return s.customerId === c.id; });
        var tot = A.sum(sales, function (s) { return s.total; });
        var due = A.sum(sales.filter(function (s) { return s.method === "installment"; }), function (s) { return s.total - (s.paid || 0); });
        return "<tr><td style='font-weight:700'>" + esc(c.name) + "</td><td class='num'>" + esc(c.phone || "—") + "</td><td>" + esc(c.address || "—") + "</td>" +
          '<td class="num">' + sales.length + '</td><td class="r num">' + money0(tot) + '</td><td class="r num" style="font-weight:800">' + money0(due) + "</td>" +
          '<td><div style="display:flex;gap:5px"><button class="btn btn-sm" data-cstm="' + c.id + '">كشف</button><button class="btn btn-sm" data-cdel="' + c.id + '">' + icon("trash") + "</button></div></td></tr>";
      }).join("") : '<tr><td colspan="7"><div class="empty">مفيش عملاء لسه</div></td></tr>') +
      "</tbody></table></div></div>";
  };
  A.after.customers = function (view) {
    view.querySelector("#cu-new").onclick = function () { customerModal(); };
    view.querySelector("#cu-print").onclick = function () {
      A.printTable("قائمة العملاء", A.db.branches[0].name, ["العميل", "الهاتف", "العنوان", "فواتير", "إجمالي الشراء"],
        db().customers.map(function (c) {
          var sales = db().sales.filter(function (s) { return s.customerId === c.id; });
          return [c.name, c.phone || "—", c.address || "—", sales.length, money0(A.sum(sales, function (s) { return s.total; }))];
        }));
    };
    view.addEventListener("click", function (e) {
      var st = e.target.closest("[data-cstm]");
      if (st) {
        var c = A.byId(db().customers, st.dataset.cstm);
        var sales = db().sales.filter(function (s) { return s.customerId === c.id; });
        A.printTable("كشف حساب العميل — " + c.name, c.phone + " · " + (c.address || ""),
          ["الفاتورة", "التاريخ", "الدفع", "الإجمالي"],
          sales.map(function (s) { return [s.no, A.fmtDate(s.ts), A.payLabel(s.method), money0(s.total)]; }),
          "الإجمالي " + money0(A.sum(sales, function (s) { return s.total; })));
        return;
      }
      var del = e.target.closest("[data-cdel]");
      if (del) {
        if (!confirm("تحذف العميل؟")) return;
        db().customers = db().customers.filter(function (x) { return x.id !== del.dataset.cdel; });
        save(); A.render();
      }
    });
  };

  function customerModal(id) {
    var c = id ? A.byId(db().customers, id) : { name: "", phone: "", nid: "", address: "", note: "" };
    var m = modal({
      title: id ? "تعديل عميل" : "عميل جديد",
      body: '<div class="form-grid"><div class="field full"><label>الاسم</label><input class="input" id="c-name" value="' + esc(c.name) + '"></div>' +
        '<div class="field"><label>الهاتف</label><input class="input num" id="c-phone" value="' + esc(c.phone) + '"></div>' +
        '<div class="field"><label>الرقم القومي</label><input class="input num" id="c-nid" value="' + esc(c.nid || "") + '"></div>' +
        '<div class="field full"><label>العنوان</label><input class="input" id="c-addr" value="' + esc(c.address || "") + '"></div>' +
        '<div class="field full"><label>ملاحظات</label><input class="input" id="c-note" value="' + esc(c.note || "") + '"></div></div>',
      foot: '<button class="btn" data-close>إلغاء</button><div class="spacer"></div><button class="btn btn-p" id="c-save">حفظ</button>'
    });
    m.el.querySelector("#c-save").onclick = function () {
      var name = A.formVal(m.el, "#c-name").trim();
      if (!name) return toast("اكتب اسم العميل");
      var obj = id ? A.byId(db().customers, id) : { id: A.uid("cu") };
      obj.name = name; obj.phone = A.formVal(m.el, "#c-phone").trim();
      obj.nid = A.formVal(m.el, "#c-nid").trim(); obj.address = A.formVal(m.el, "#c-addr").trim();
      obj.note = A.formVal(m.el, "#c-note").trim();
      if (!id) db().customers.push(obj);
      save(); m.close(); A.render(); toast("تم الحفظ");
    };
  }
  A.customerModal = customerModal;
})();
