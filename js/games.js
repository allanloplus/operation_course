/* 八個闖關遊戲 */
(function () {
  "use strict";
  var $ = FW.$, $$ = FW.$$, S = FW.S, esc = FW.esc, G, id, root, alive = 0, tm = 0;
  function mood(l, m) { return { w: l.w, t: l.t, m: m || l.m }; }
  function say(l, done) { FW.bubble($("#gsay"), l, done); }
  function ok() { FW.beep("ok"); say(FW.pick(FW_GAMES.fb.ok)); }
  function no() { FW.beep("no"); say(FW.pick(FW_GAMES.fb.no)); }

  function open(n, el) {
    id = n; G = FW_GAMES[n]; root = el; alive++; clearInterval(tm);
    el.innerHTML = '<section class="game g' + n + '"><div class="lhead"><a class="back" href="#home">課程地圖</a><h1><span class="pt">' + FW_LESSONS[n - 1].port + "</span>" + G.name + '</h1><a class="btn ghost" href="#ch' + n + '">回到課程</a></div><div id="gsay" class="say"></div><div id="gbody" class="gbody"></div></section>';
    $("#gbody").innerHTML = '<div class="how"><h2>怎麼玩</h2><p>' + G.how + "</p>" + (n === 8 ? '<div class="who2"><button data-p="F"><img alt="" src="assets/char/auditee-f.webp"><b>阿花</b><small>文件整理派</small></button><button data-p="M"><img alt="" src="assets/char/auditee-m.webp"><b>阿發</b><small>機房現場派</small></button></div>' : '<button class="btn red big" id="gstart">開始</button>') + (S.best[n] != null ? '<p class="note">最佳成績 ' + S.best[n] + " 分 " + FW.stars(S.stars[n] || 0) + "</p>" : "") + "</div>";
    FW.bubble($("#gsay"), G.intro);
    var run = { 1: g1, 2: g5, 3: g6, 4: g3, 5: gPick, 6: gRows, 7: g7, 8: g8 }[n];
    if (n === 8) $$(".who2 button").forEach(function (b) { b.onclick = function () { g8(b.dataset.p); }; });
    else $("#gstart").onclick = function () { run(); };
  }
  function close() { alive++; clearInterval(tm); }
  /* 結算：60 分一星、75 分二星、90 分三星 */
  function end(score, extra, line) {
    clearInterval(tm); score = Math.max(0, Math.min(100, Math.round(score))); var st = score >= 90 ? 3 : score >= 75 ? 2 : score >= 60 ? 1 : 0;
    S.best[id] = Math.max(S.best[id] || 0, score); S.stars[id] = Math.max(S.stars[id] || 0, st); if (st) S.lesson[id] = 1; FW.save();
    FW.beep(st ? "win" : "no"); say(line || (st === 3 ? FW_GAMES.fb.perfect : st ? FW_GAMES.fb.clear : FW_GAMES.fb.fail));
    $("#gbody").innerHTML = '<div class="result ' + (st ? "win" : "") + '">' + FW.stars(st) + "<h2>" + score + " 分</h2><p>" + (st ? (id < 8 ? "第 " + id + " 關過關，下一關已解鎖。" : "八關全破！可以參加課後測驗了。") : "60 分以上過關，再試一次吧。") + '</p><div class="row">' + (st ? '<a class="btn red" href="#' + (id < 8 ? "ch" + (id + 1) : "exam") + '">' + (id < 8 ? "前往第 " + (id + 1) + " 關" : "參加課後測驗") + "</a>" : "") + '<button class="btn ' + (st ? "ghost" : "red") + '" id="re">再玩一次</button><a class="btn ghost" href="#home">課程地圖</a></div></div>' + (extra || "");
    $("#re").onclick = function () { open(id, root); }; FW.into($("#gbody"));
  }
  function why(good, t, next, label) {
    var d = document.createElement("div"); d.className = "why " + (good ? "good" : "wrong"); d.innerHTML = "<b>" + (good ? "正確" : "不對") + "</b><p>" + esc(t) + '</p><button class="btn red">' + (label || "下一題") + "</button>";
    d.lastChild.onclick = next; return d;
  }

  /* 1 作業巡檢員：限時判斷每個做法有沒有問題 */
  function g1() {
    var q = FW.shuffle(G.items), i = 0, right = 0, combo = 0, wait = false, left, my = alive, LIM = 20;
    $("#gbody").innerHTML = '<div class="g1w"><div class="pk" id="pk" style="margin-top:0"></div><aside><h3>安穩科技的作業原則</h3><ol>' + G.policy.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ol></aside></div>";
    next();
    function next() {
      if (my !== alive) return; if (i >= q.length) { document.onkeydown = null; return end(right / q.length * 100); }
      wait = false; left = LIM; var p = q[i];
      $("#pk").innerHTML = '<div class="meta"><span>巡檢 ' + (i + 1) + " / " + q.length + "</span><span>連對 " + combo + '</span></div><div class="bar"><i id="tb"></i></div><p class="note">' + p.w + '</p><p class="q">' + p.s + '</p><div class="row two"><button class="btn deny" data-a="0">有問題</button><button class="btn allow" data-a="1">沒問題</button></div>';
      $$("#pk [data-a]").forEach(function (b) { b.onclick = function () { judge(b.dataset.a === "1"); }; });
      clearInterval(tm); tm = setInterval(function () { if (my !== alive) return clearInterval(tm); left -= 0.1; var t = $("#tb"); if (t) t.style.width = Math.max(0, left / LIM * 100) + "%"; if (left <= 0) judge(null); }, 100);
    }
    function judge(a) {
      if (wait) return; wait = true; clearInterval(tm); var p = q[i], good = a === p.ok;
      if (good) { right++; combo++; FW.beep("ok"); } else { combo = 0; FW.beep("no"); }
      $("#pk .two").remove(); $("#pk").appendChild(why(good, (a === null ? "時間到。" : "") + (p.ok ? "這個做法沒問題：" : "這個做法有問題：") + p.why, function () { i++; next(); }, i === q.length - 1 ? "看結果" : "下一項")); $("#pk .why .btn").focus({ preventScroll: true });
    }
    document.onkeydown = function (e) { if (my !== alive) { document.onkeydown = null; return; } if (!wait && e.key === "ArrowLeft") { e.preventDefault(); judge(false); } if (!wait && e.key === "ArrowRight") { e.preventDefault(); judge(true); } };
  }

  /* 4 修補分級台：把每個項目放進正確的區域 */
  function g3() {
    var place = {}, sel = null, items = FW.shuffle(G.items);
    $("#gbody").innerHTML = '<div class="card" style="margin-bottom:14px"><h3>' + G.ph + '</h3><ol class="facts">' + G.policy.map(function (p) { return "<li>" + p + "</li>"; }).join("") + '</ol></div><div class="zones">' + G.zones.map(function (z) { return '<button class="zone z-' + z[0] + '" data-z="' + z[0] + '"><b>' + z[1] + "</b><span></span></button>"; }).join("") + '</div><div class="tray" id="tray"></div><div class="row"><button class="btn red" id="atk" disabled>' + G.go + "</button></div>";
    function draw() {
      $("#tray").innerHTML = items.filter(function (t) { return !place[t[0]]; }).map(chip).join("") || "<p>全部放好了。點區域裡的項目可以收回。</p>";
      $$(".zone").forEach(function (z) { z.lastChild.innerHTML = items.filter(function (t) { return place[t[0]] === z.dataset.z; }).map(chip).join(""); });
      $("#atk").disabled = Object.keys(place).length < items.length;
      $$(".chip").forEach(function (c) { c.ondragstart = function (e) { sel = c.dataset.i; e.dataTransfer.setData("text", sel); }; });
    }
    function chip(t) { return '<span class="chip' + (sel === t[0] ? " on" : "") + '" draggable="true" role="button" tabindex="0" data-i="' + t[0] + '">' + t[0] + "</span>"; }
    function put(z) { if (sel) { place[sel] = z; sel = null; FW.beep("tick"); draw(); } }
    $("#gbody").onclick = function (e) {
      var c = e.target.closest(".chip"), z = e.target.closest(".zone");
      if (c && !sel) { sel = c.dataset.i; if (place[sel]) delete place[sel]; draw(); } else if (c && !z) { sel = sel === c.dataset.i ? null : c.dataset.i; draw(); } else if (z) put(z.dataset.z);
    };
    $("#gbody").onkeydown = function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("chip")) { e.preventDefault(); e.target.click(); } };
    $$(".zone").forEach(function (z) { z.ondragover = function (e) { e.preventDefault(); }; z.ondrop = function (e) { e.preventDefault(); put(z.dataset.z); }; });
    draw();
    $("#atk").onclick = function (e) {
      e.stopPropagation(); $("#gbody").onclick = null; var bad = items.filter(function (t) { return place[t[0]] !== t[1]; }), nm = {}; G.zones.forEach(function (z) { nm[z[0]] = z[1]; });
      end(100 - bad.length * 10, '<p class="banner ' + (bad.length ? "bad" : "good") + '">' + (bad.length ? G.bad.replace("{n}", bad.length) : G.good) + '</p><div class="rev"><h3>逐項檢討</h3><ul>' + items.map(function (t) { var g = place[t[0]] === t[1]; return '<li class="' + (g ? "good" : "wrong") + '"><b>' + t[0] + "：" + nm[t[1]] + "</b><p>" + (g ? "" : "你放在「" + nm[place[t[0]]] + "」。") + t[2] + "</p></li>"; }).join("") + "</ul></div>");
    };
  }

  /* 2 變更審查會 */
  function g5() {
    var q = FW.shuffle(G.rules), i = 0, right = 0, log = []; show();
    function show() {
      var r = q[i]; $("#gbody").innerHTML = '<div class="g5w"><div class="card"><div class="meta"><span>變更單 ' + (i + 1) + " / " + q.length + "</span><span>判斷正確 " + right + "</span></div><h2>" + r.r + '</h2><ul class="facts">' + r.m.map(function (m) { return "<li>" + m + "</li>"; }).join("") + '</ul><div class="acts">' + G.acts.map(function (a) { return '<button data-a="' + a[0] + '">' + a[1] + "</button>"; }).join("") + '</div></div><aside><h3>變更管理程序摘要</h3><ol>' + G.policy.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ol></aside></div>";
      $$(".acts button").forEach(function (b) { b.onclick = function () {
        var g = b.dataset.a === r.a, nm = G.acts.filter(function (a) { return a[0] === r.a; })[0][1]; if (g) { right++; ok(); } else no(); log.push([r.r, nm, g]);
        $$(".acts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", x.dataset.a === r.a); x.classList.toggle("wrong", x === b && !g); });
        $(".card").appendChild(why(g, "建議決議：" + nm + "。" + r.why, function () { i++; i < q.length ? show() : done(); }, i === q.length - 1 ? "產生會議紀錄" : "下一張變更單"));
      }; });
    }
    function done() { end(right / q.length * 100, '<div class="rev"><h3>變更審查會議紀錄</h3><div class="scroll"><table><thead><tr><th>變更</th><th>建議決議</th><th>你的判斷</th></tr></thead><tbody>' + log.map(function (l) { return "<tr><td>" + l[0] + "</td><td>" + l[1] + "</td><td>" + (l[2] ? "正確" : "需複習") + "</td></tr>"; }).join("") + '</tbody></table></div><p class="note">真實的會議紀錄還要有：出席人員、每一筆的核准人、附帶條件與預定實施時段。</p></div>'); }
  }

  /* 3 容量管家 */
  function g6() {
    var i = 0, m = [50, 50, 50], N = G.meters, good = 0; show();
    function meters() { return '<ul class="meters">' + N.map(function (n, k) { return "<li><span>" + n + "</span><b>" + m[k] + '</b><i style="--v:' + m[k] + '%"></i></li>'; }).join("") + "</ul>"; }
    function show() {
      var e = G.events[i]; $("#gbody").innerHTML = '<div class="shift">' + meters() + '<div class="clock">' + e.h + '</div><div class="opts">' + FW.shuffle(e.o.map(function (o, k) { return '<button data-k="' + k + '">' + o[0] + "</button>"; })).join("") + "</div></div>"; say(e.e);
      $$(".opts button").forEach(function (b) { b.onclick = function () {
        var o = e.o[+b.dataset.k], best = e.o.reduce(function (a, x) { return x[1][0] + x[1][1] + x[1][2] > a[1][0] + a[1][1] + a[1][2] ? x : a; }), g = o === best; if (g) good++; m = m.map(function (v, k) { return Math.max(0, Math.min(100, v + o[1][k])); });
        FW.beep(g ? "ok" : "no"); $(".meters").outerHTML = meters(); $$(".opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", e.o[+x.dataset.k] === best); }); if (!g) b.classList.add("wrong");
        $(".shift").appendChild(why(g, o[2], function () { i++; i < G.events.length ? show() : end((good / G.events.length) * 70 + (m[0] + m[1] + m[2]) / 10, '<div class="rev">' + meters() + "</div>"); }, i === G.events.length - 1 ? "年度檢討" : "下一個月份"));
      }; });
    }
  }

  /* 5 備份救援隊：從清單挑出唯一正確的一列 */
  function gPick() {
    var i = 0, right = 0; show();
    function show() {
      var r = G.rounds[i]; say(r.q);
      $("#gbody").innerHTML = '<div class="case"><div class="meta"><span>任務 ' + (i + 1) + " / " + G.rounds.length + "</span><span>救援成功 " + right + "</span></div><h2>" + r.t + "</h2><p>" + r.d + '</p><div class="scroll"><table class="pickt"><thead><tr>' + r.head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + r.rows.map(function (x, k) { return '<tr tabindex="0" role="button" data-k="' + k + '">' + x.map(function (c, j) { return '<td data-l="' + r.head[j] + '">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table></div><p class="note">點選你要用來還原的那一份備份。</p></div>';
      var done = false; function pick(k) {
        if (done) return; done = true; var g = k === r.a; if (g) { right++; ok(); } else no();
        $$(".pickt tbody tr").forEach(function (tr, j) { tr.className = j === r.a ? "on" : j === k ? "bad" : ""; tr.removeAttribute("tabindex"); });
        $(".case").appendChild(why(g, r.why, function () { i++; i < G.rounds.length ? show() : end(right / G.rounds.length * 100); }, i === G.rounds.length - 1 ? "看結果" : "下一個任務")); FW.into($(".case .why"));
      }
      $$(".pickt tbody tr").forEach(function (tr) { tr.onclick = function () { pick(+tr.dataset.k); }; tr.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(+tr.dataset.k); } }; });
    }
  }

  /* 6 日誌偵探：勾出所有有問題的紀錄 */
  function gRows() {
    var i = 0, sum = 0; show();
    function show() {
      var r = G.rounds[i]; say(r.q); var n = r.head.length;
      $("#gbody").innerHTML = '<div class="case"><div class="meta"><span>案件 ' + (i + 1) + " / " + G.rounds.length + "</span><span>" + r.c + "</span></div><h2>" + r.t + "</h2><p>" + r.d + '</p><div class="scroll"><table class="pickt"><thead><tr><th>選</th>' + r.head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + r.rows.map(function (x, k) { return '<tr><td><input type="checkbox" id="rw' + k + '" aria-label="標示第 ' + (k + 1) + ' 筆有問題"></td>' + x.slice(0, n).map(function (c, j) { return '<td data-l="' + r.head[j] + '">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table></div><div class="row"><button class="btn red" id="give">送出調查結果</button></div></div>';
      $$(".pickt tbody tr").forEach(function (tr) { tr.onclick = function (e) { var c = $("input", tr); if (c.disabled) return; if (e.target !== c) c.checked = !c.checked; tr.classList.toggle("on", c.checked); }; });
      $("#give").onclick = function () {
        var err = 0; r.rows.forEach(function (x, k) { var c = $("#rw" + k).checked; if (!!x[n] !== c) err++; $("#rw" + k).disabled = true; $$(".pickt tbody tr")[k].className = x[n] ? "bad" : ""; });
        sum += Math.max(0, 100 - err * 25); $("#give").parentNode.remove(); if (err) no(); else ok();
        $(".case").appendChild(why(!err, (err ? "紅色標示的才是有問題的紀錄，你有 " + err + " 筆判斷錯誤。" : "") + r.why, function () { i++; i < G.rounds.length ? show() : end(sum / G.rounds.length); }, i === G.rounds.length - 1 ? "看結果" : "下一個案件")); FW.into($(".case .why"));
      };
    }
  }

  /* 7 證據配對 */
  function g7() {
    var i = 0, sum = 0; show();
    function show() {
      var r = G.rounds[i], sel = {}; say(r.q);
      $("#gbody").innerHTML = '<div class="case"><div class="meta"><span>要求 ' + (i + 1) + " / " + G.rounds.length + "</span><span>" + r.c + '</span></div><h2>' + r.q.t + '</h2><div class="evs">' + FW.shuffle(r.e.map(function (e, k) { return '<button data-k="' + k + '" aria-pressed="false">' + e[0] + "</button>"; })).join("") + '</div><div class="row"><button class="btn red" id="give" disabled>提交證據</button></div></div>';
      $$(".evs button").forEach(function (b) { b.onclick = function () { var k = b.dataset.k; sel[k] = !sel[k]; b.setAttribute("aria-pressed", sel[k]); FW.beep("tick"); $("#give").disabled = !Object.keys(sel).some(function (x) { return sel[x]; }); }; });
      $("#give").onclick = function () {
        var err = 0; $$(".evs button").forEach(function (b) { var e = r.e[+b.dataset.k], c = !!sel[b.dataset.k]; b.disabled = true; if (e[1]) b.classList.add("good"); else if (c) b.classList.add("wrong"); if (!!e[1] !== c) err++; });
        sum += Math.max(0, 100 - err * 34); $("#give").parentNode.remove(); if (err) no(); else ok(); $(".case").appendChild(why(!err, (err ? "綠框的三項才是有效證據。" : "") + r.why, function () { i++; i < G.rounds.length ? show() : end(sum / G.rounds.length); }, i === G.rounds.length - 1 ? "看結果" : "下一個要求"));
      };
    }
  }

  /* 8 大魔王稽核戰 */
  var LV = ["無稽核發現", "觀察事項", "次要不符合", "重大不符合"];
  function g8(p) {
    var i = 0, hp = 100, find = [], step = 100 / G.qs.length; FW.bubble($("#gsay"), G.hello[p], show); show(true);
    function arena() { return '<div class="arena"><figure><img alt="受稽人員" src="' + FW.WHO[p].img() + '"><figcaption>' + (p === "F" ? "阿花" : "阿發") + '</figcaption></figure><div class="hp"><b>大魔王的疑慮</b><span><i style="width:' + hp + '%"></i></span><em>' + Math.round(hp) + '</em></div><figure class="dv"><img alt="大魔王稽核員" src="assets/char/devil.webp"><figcaption>大魔王</figcaption></figure></div>'; }
    function show(hold) {
      if (hold === true) { $("#gbody").innerHTML = arena() + '<div class="row"><button class="btn red" id="go8">迎接第一題</button></div>'; $("#go8").onclick = function () { show(); }; return; }
      if ($("#go8") || i || !$(".case")) draw();
    }
    function draw() {
      var q = G.qs[i]; say(q.q); var body = q.type === "rows"
        ? '<div class="scroll"><table class="pickt"><thead><tr><th>選</th>' + q.head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + q.rows.map(function (r, k) { return '<tr><td><input type="checkbox" id="rw' + k + '" aria-label="標示 ' + r[0] + ' 有問題"></td>' + r.slice(0, q.head.length).map(function (c, j) { return '<td data-l="' + q.head[j] + '">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table></div><p class="note">' + (q.note || "稽核日期為 2026/12/22。") + '</p><div class="row"><button class="btn red" id="give">指出問題</button></div>'
        : '<div class="opts">' + FW.shuffle(q.o.map(function (o, k) { return '<button data-k="' + k + '">' + o[0] + "</button>"; })).join("") + "</div>";
      $("#gbody").innerHTML = arena() + '<div class="case"><div class="meta"><span>第 ' + (i + 1) + " / " + G.qs.length + " 題</span><span>" + q.c + "</span></div><h2>" + q.q.t + "</h2>" + body + "</div>";
      if (q.type === "rows") {
        $$(".pickt tbody tr").forEach(function (tr) { tr.onclick = function (e) { var c = $("input", tr); if (e.target !== c) c.checked = !c.checked; tr.classList.toggle("on", c.checked); }; });
        $("#give").onclick = function () { var hit = 0, fa = 0, need = 0; q.rows.forEach(function (r, k) { var c = $("#rw" + k).checked; var bad = r[q.head.length]; if (bad) need++; if (bad && c) hit++; if (!bad && c) fa++; $("#rw" + k).disabled = true; $$(".pickt tbody tr")[k].className = r[q.head.length] ? "bad" : ""; }); var lv = hit === need && !fa ? 0 : hit >= need - 1 && fa <= 1 ? 1 : 2; res(lv, lv === 0, q.why, q.lv[lv]); };
      } else $$(".opts button").forEach(function (b) { b.onclick = function () {
        var o = q.o[+b.dataset.k], bi = q.best || 0, g = +b.dataset.k === bi; $$(".opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", +x.dataset.k === bi); }); if (!g) b.classList.add("wrong"); res(o[1], g, "", o[2]);
      }; });
    }
    function res(lv, best, w, text) {
      var q = G.qs[i]; find.push({ c: q.c, lv: lv, t: text, tip: q.tip.t, best: best }); hp = Math.max(0, hp - (best ? step : lv === 1 ? step * 0.6 : lv === 2 ? step * 0.2 : 0));
      $(".hp i").style.width = hp + "%"; $(".hp em").textContent = Math.round(hp); $(".dv").classList.add(best ? "hurt" : "mad"); FW.beep(best ? "ok" : "no");
      var d = document.createElement("div"); d.className = "why " + (best ? "good" : "wrong"); d.innerHTML = "<b>判定：" + LV[lv] + "</b><p>" + (w ? w + "<br>" : "") + "稽核敘述：" + text + '</p><p class="tip">Allan 提醒：' + q.tip.t + '</p><button class="btn red">' + (i === G.qs.length - 1 ? "結束會議" : "下一題") + "</button>"; $(".case").appendChild(d); FW.into(d);
      var cur = i; d.querySelector(".btn").onclick = next; say(G.say[lv], function () { if (i === cur && $(".case .why")) say(q.tip); });
    }
    function next() { i++; if (i < G.qs.length) return draw(); var cnt = [0, 0, 0, 0]; find.forEach(function (f) { cnt[f.lv]++; }); var sc = 100 - hp, maj = cnt[3];
      if (maj) sc = Math.min(sc, 74); end(sc, '<div class="rev report"><h3>稽核發現報告</h3><ul class="cnt">' + LV.map(function (n, k) { return '<li class="l' + k + '"><b>' + cnt[k] + "</b>" + n + "</li>"; }).join("") + '</ul><div class="scroll"><table class="stack"><thead><tr><th>條款／控制項</th><th>判定</th><th>稽核敘述</th><th>建議</th></tr></thead><tbody>' + find.map(function (f) { return '<tr><td data-l="條款">' + f.c + '</td><td data-l="判定"><b class="lv l' + f.lv + '">' + LV[f.lv] + '</b></td><td data-l="敘述">' + f.t + '</td><td data-l="建議">' + f.tip + "</td></tr>"; }).join("") + '</tbody></table></div><p class="note">情境與公司皆為虛構。有重大不符合時最多一顆星；實際判定依驗證機構規定及稽核員專業判斷。</p></div>', sc >= 85 && !maj ? G.end.good : sc >= 60 ? G.end.mid : G.end.bad); }
  }
  window.Games = { open: open, close: close };
})();
