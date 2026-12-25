/* 四個 3D 場景：noc 維運中心與機房、pipe 變更流水線、fleet 端點與伺服器群、vault 備份與還原 */
(function () {
  "use strict";
  var T = window.THREE, K = G3.k, mat = K.mat, add = K.add, B = K.B, R = K.R, C = K.C, tex = K.tex, tube = K.tube;
  var RED = "#d63a1e", GREEN = "#1f9d55", YEL = "#ffc414", INK = "#20262e", BLUE = "#2f6fde";
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function spotsOf(scene, pos) {
    return Object.keys(FW_SPOTS[scene]).filter(function (id) { return pos[id]; }).map(function (id) {
      var p = pos[id]; return { id: id, label: FW_SPOTS[scene][id][0], pos: V(p[0], p[1], p[2]), face: p[3] ? V(0, 0, p[3]) : null, on: false };
    });
  }

  /* ── 面板貼圖 ── */
  var TX = null;
  function faces() {
    if (TX) return TX;
    function led(c, x, y, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
    TX = {
      server: tex(512, 96, function (c, w, h) {
        c.fillStyle = "#2a3038"; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 8; i++) { c.fillStyle = "#171b20"; c.fillRect(20 + i * 50, 12, 44, 72); c.fillStyle = "#4a525d"; c.fillRect(24 + i * 50, 16, 36, 8); led(c, 30 + i * 50, 76, "#35e07f"); }
        c.fillStyle = "#14181c"; c.fillRect(428, 12, 70, 72); led(c, 446, 30, "#4aa8ff"); led(c, 466, 30, "#35e07f");
      }),
      sw: tex(512, 48, function (c, w, h) {
        c.fillStyle = "#3b444f"; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 24; i++) { c.fillStyle = "#0e1114"; c.fillRect(24 + i * 17 + (i > 11 ? 10 : 0), 8, 14, 14); c.fillRect(24 + i * 17 + (i > 11 ? 10 : 0), 26, 14, 14); led(c, 0, 0, "#3b444f"); }
        for (i = 0; i < 4; i++) { c.fillStyle = "#c9d0d6"; c.fillRect(450 + (i % 2) * 26, 8 + (i > 1 ? 18 : 0), 22, 14); }
        for (i = 0; i < 24; i++) { c.fillStyle = Math.random() < 0.7 ? "#35e07f" : "#ffc414"; c.fillRect(28 + i * 17 + (i > 11 ? 10 : 0), 23, 4, 2); }
      }),
      patch: tex(512, 48, function (c, w, h) {
        c.fillStyle = "#d5dadd"; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 24; i++) { c.fillStyle = "#222"; c.fillRect(14 + i * 20, 18, 14, 16); c.fillStyle = "#fff"; c.fillRect(14 + i * 20, 6, 14, 8); }
      }),
      fw: tex(512, 96, function (c, w, h) {
        c.fillStyle = "#2a9aa8"; c.fillRect(0, 0, w, h); c.fillStyle = "#1a1e23"; c.fillRect(130, 14, 366, 68);
        c.fillStyle = "#fff"; c.font = "900 30px Arial"; c.fillText("BACK", 18, 44); c.fillText("UP", 18, 74);
        for (var i = 0; i < 12; i++) { c.fillStyle = "#c4cad0"; c.fillRect(146 + i * 28, 22, 22, 22); c.fillRect(146 + i * 28, 52, 22, 22); c.fillStyle = "#050607"; c.fillRect(149 + i * 28, 26, 16, 14); c.fillRect(149 + i * 28, 56, 16, 14); }
      }),
      ups: tex(512, 96, function (c, w, h) {
        c.fillStyle = "#15191d"; c.fillRect(0, 0, w, h); c.fillStyle = "#0b2f44"; c.fillRect(196, 20, 120, 54);
        c.fillStyle = "#7fe3ff"; c.font = "700 22px Arial"; c.fillText("UPS 100%", 206, 54);
        c.fillStyle = "#2a3038"; for (var i = 0; i < 9; i++) { c.fillRect(20 + i * 18, 18, 8, 60); c.fillRect(340 + i * 18, 18, 8, 60); }
      }),
      blank: tex(64, 16, function (c, w, h) { c.fillStyle = "#1c2127"; c.fillRect(0, 0, w, h); c.fillStyle = "#12161a"; for (var i = 0; i < 6; i++) c.fillRect(6 + i * 9, 4, 5, 8); }),
      screen: tex(256, 160, function (c, w, h) {
        c.fillStyle = "#eef6ff"; c.fillRect(0, 0, w, h); c.fillStyle = BLUE; c.fillRect(0, 0, w, 22);
        c.fillStyle = "#b7cbe6"; for (var i = 0; i < 5; i++) c.fillRect(14, 38 + i * 22, 90 + (i * 37) % 60, 10); c.fillStyle = "#1f9d55";
        [40, 70, 55, 90, 76].forEach(function (v, i) { c.fillRect(170 + i * 15, 145 - v, 10, v); });
      }),
      bad: tex(256, 160, function (c, w, h) {
        c.fillStyle = "#b3170a"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "900 90px Arial"; c.textAlign = "center"; c.fillText("!", w / 2, 92); c.font = "700 26px Arial"; c.fillText("LOCKED", w / 2, 134);
      })
    };
    return TX;
  }
  function faced(parent, w, h, d, t, x, y, z) {
    var side = mat("#262c34", { metalness: 0.4, roughness: 0.5 });
    var k = "f_" + t; if (!faced[k]) faced[k] = new T.MeshStandardMaterial({ map: faces()[t], roughness: 0.55, metalness: 0.15 });
    var m = new T.Mesh(B(w, h, d), [side, side, side, side, faced[k], side]);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  function desk(parent, x, z, screens, chairShirt) {
    var g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    add(g, R(1.4, 0.05, 0.7, 0.02), "#f2f0ea", 0, 0.74, 0);
    [[-0.64, -0.3], [0.64, -0.3], [-0.64, 0.3], [0.64, 0.3]].forEach(function (p) { add(g, B(0.05, 0.72, 0.05), "#6d7682", p[0], 0.36, p[1]); });
    var sm = new T.MeshStandardMaterial({ map: faces().screen, emissive: "#ffffff", emissiveMap: faces().screen, emissiveIntensity: 0.35, roughness: 0.4 });
    add(g, R(0.62, 0.38, 0.03, 0.01), INK, 0, 1.06, -0.2);
    add(g, new T.PlaneGeometry(0.57, 0.33), sm, 0, 1.06, -0.183, true);
    add(g, B(0.05, 0.14, 0.05), INK, 0, 0.84, -0.21); add(g, B(0.24, 0.015, 0.16), INK, 0, 0.775, -0.2);
    add(g, B(0.4, 0.015, 0.13), "#dfe3e7", 0, 0.775, 0.08); add(g, C(0.035, 0.09), RED, 0.5, 0.81, 0.05);
    if (screens) screens.push(sm);
    if (chairShirt) {
      add(g, R(0.46, 0.07, 0.44, 0.03), "#3a4350", 0, 0.46, 0.62); add(g, R(0.44, 0.5, 0.06, 0.03), "#3a4350", 0, 0.78, 0.86);
      add(g, C(0.03, 0.42), "#8b94a0", 0, 0.23, 0.62); add(g, C(0.22, 0.04), "#8b94a0", 0, 0.03, 0.62);
      K.person(g, 0, 0.6, chairShirt, ["#2b2320", "#4c3426", "#1d1d22"][Math.abs(Math.round(x * 3 + z)) % 3], true);
    }
    return g;
  }
  function rack(parent, x, z, units, open) {
    var g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    var fr = mat("#1b2026", { metalness: 0.45, roughness: 0.45 });
    add(g, B(0.6, 0.06, 1), fr, 0, 2.03, 0); add(g, B(0.6, 0.08, 1), fr, 0, 0.04, 0);
    add(g, B(0.03, 2, 1), fr, -0.285, 1.03, 0); add(g, B(0.03, 2, 1), fr, 0.285, 1.03, 0); add(g, B(0.6, 2, 0.02), fr, 0, 1.03, -0.49);
    var y = 1.96, H = { sw: 0.05, patch: 0.05, fw: 0.1, server: 0.1, ups: 0.2, blank: 0.05 }, out = {};
    units.forEach(function (u) {
      var h = H[u]; y -= h / 2 + 0.006;
      var m = faced(g, 0.53, h, 0.8, u, 0, y, 0.05); (out[u] = out[u] || []).push(m); y -= h / 2 + 0.006;
    });
    if (open) { var d = add(g, B(0.6, 1.95, 0.025), new T.MeshStandardMaterial({ color: "#1b2026", metalness: 0.4, roughness: 0.4, transparent: true, opacity: 0.35 }), -0.3 + 0, 1.03, 0.5 + 0.3); d.rotation.y = Math.PI / 2; d.position.x = -0.31; }
    g.userData.units = out; return g;
  }


  /* ── 共用：標示牌（永遠面向鏡頭）、光環、資料流 ── */
  var FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  function plate(parent, text, x, y, z, o) {
    o = o || {}; var w = o.w || 2.4, h = o.h || 0.56, cw = 512, ch = Math.round(512 * h / w), cur = text, bg = o.bg || INK;
    var cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; var c = cv.getContext("2d");
    var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    function draw() {
      c.clearRect(0, 0, cw, ch); c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, cw - 8, ch - 8, ch * 0.28); c.fill();
      c.fillStyle = o.fg || "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; var size = Math.round(ch * 0.56);
      do { c.font = "900 " + size + "px " + FONT; } while (c.measureText(cur).width > cw - 44 && (size -= 4) > 18);
      c.fillText(cur, cw / 2, ch / 2 + 2); t.needsUpdate = true;
    }
    draw(); if (document.fonts && document.fonts.load) document.fonts.load('900 40px "Noto Sans TC"', text + (o.alt || "")).then(draw, function () { });
    var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, z); m.renderOrder = 5; parent.add(m);
    m.userData.set = function (tx, b) { if (cur === tx && (!b || b === bg)) return; cur = tx; if (b) bg = b; draw(); };
    return m;
  }
  function halo(parent, x, y, z, r, color) {
    var m = new T.Mesh(new T.TorusGeometry(r, 0.055, 10, 48), new T.MeshBasicMaterial({ color: color, toneMapped: false }));
    m.rotation.x = Math.PI / 2; m.position.set(x, y, z); parent.add(m);
    m.userData.set = function (c) { m.material.color.set(c); m.userData.c = c; }; m.userData.c = color; return m;
  }
  function glass(parent, w, h, d, x, y, z, color) {
    return add(parent, B(w, h, d), new T.MeshStandardMaterial({ color: color || "#bfe3f2", transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, depthWrite: false }), x, y, z, true);
  }
  function slab(parent, x, z, w, d, color) {
    var g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    add(g, R(w, 0.24, d, 0.1), mat(color, { roughness: 0.6 }), 0, 0.12, 0); add(g, R(w - 0.3, 0.06, d - 0.3, 0.02), "#ffffff", 0, 0.25, 0); return g;
  }
  var cubeG = null, spikeG = null;
  function bug(parent) {
    spikeG = spikeG || new T.ConeGeometry(0.08, 0.2, 8); var g = new T.Group(), m = mat("#b3170a", { roughness: 0.4 });
    add(g, R(0.36, 0.36, 0.36, 0.07), m);
    [[0, .26, 0, 0, 0], [.26, 0, 0, 0, -1.57], [-.26, 0, 0, 0, 1.57], [0, 0, .26, 1.57, 0], [0, 0, -.26, -1.57, 0], [0, -.26, 0, 3.14, 0]].forEach(function (p) { var c = add(g, spikeG, m, p[0], p[1], p[2]); c.rotation.set(p[3], 0, p[4]); });
    parent.add(g); return g;
  }
  /* 沿曲線移動的資料方塊 */
  function Flow(s) {
    var list = [], lanes = []; cubeG = cubeG || R(0.24, 0.24, 0.24, 0.05);
    function spawn(L) { var m = add(s, cubeG, mat(L.color, { roughness: 0.35, emissive: L.color, emissiveIntensity: 0.3 })); L.c.getPointAt(0, m.position); list.push({ m: m, L: L, u: 0 }); }
    return {
      lane: function (pts, color, rate, speed) {
        var c = new T.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2]); }));
        var L = { c: c, color: color, rate: rate, k: (speed || 2.6) / c.getLength(), acc: rate, on: false }; lanes.push(L); return L;
      },
      reset: function () { list.forEach(function (p) { s.remove(p.m); }); list.length = 0; lanes.forEach(function (L) { L.on = false; L.acc = L.rate; }); },
      update: function (dt) {
        lanes.forEach(function (L) { if (!L.on) return; L.acc += dt; if (L.acc > L.rate) { L.acc = 0; spawn(L); } });
        for (var i = list.length - 1; i >= 0; i--) {
          var p = list[i]; p.u += dt * p.L.k;
          if (p.u >= 1) { s.remove(p.m); list.splice(i, 1); if (p.L.done) p.L.done(); continue; }
          p.L.c.getPointAt(p.u, p.m.position); p.m.rotation.y += dt * 2.4; p.m.rotation.x += dt * 1.1;
        }
      }
    };
  }
  function floor(s, color) { var fl = add(s, new T.PlaneGeometry(90, 70), mat(color || "#c6cfd6", { roughness: 0.95 }), 0, 0, 0); fl.rotation.x = -Math.PI / 2; return fl; }
  function face(list, cam) { for (var i = 0; i < list.length; i++) list[i].quaternion.copy(cam.quaternion); }
  function screenMat(t) { var m = new T.MeshStandardMaterial({ map: faces()[t], emissive: "#ffffff", emissiveMap: faces()[t], emissiveIntensity: 0.4, roughness: 0.4 }); m.userData.t = t; return m; }
  function setScreen(m, t) { if (m.userData.t === t) return; m.userData.t = t; m.map = m.emissiveMap = faces()[t]; m.needsUpdate = true; }
  /* 另外四種螢幕貼圖 */
  function more() {
    var F = faces(); if (F.warn) return F;
    F.warn = tex(256, 160, function (c, w, h) { c.fillStyle = "#ffc414"; c.fillRect(0, 0, w, h); c.fillStyle = "#14171c"; c.font = "900 96px Arial"; c.textAlign = "center"; c.fillText("!", w / 2, 96); c.font = "700 24px Arial"; c.fillText("VULNERABLE", w / 2, 136); });
    F.good = tex(256, 160, function (c, w, h) { c.fillStyle = "#1f9d55"; c.fillRect(0, 0, w, h); c.strokeStyle = "#fff"; c.lineWidth = 18; c.lineCap = "round"; c.beginPath(); c.moveTo(82, 84); c.lineTo(116, 116); c.lineTo(178, 52); c.stroke(); });
    F.cap = tex(512, 300, function (c, w, h) {
      c.fillStyle = "#0e1620"; c.fillRect(0, 0, w, h); c.fillStyle = "#7fe3ff"; c.font = "700 30px " + FONT; c.fillText("容量趨勢", 22, 44);
      c.strokeStyle = "#ffc414"; c.setLineDash([10, 8]); c.lineWidth = 3; c.beginPath(); c.moveTo(20, 96); c.lineTo(492, 96); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#35e07f"; for (var i = 0; i < 12; i++) { var v = 60 + i * 11 + (i * 37 % 13); c.fillStyle = v > 170 ? "#ffc414" : "#35e07f"; c.fillRect(30 + i * 38, 280 - v, 26, v); }
    });
    F.svc = tex(512, 300, function (c, w, h) {
      c.fillStyle = "#0e1620"; c.fillRect(0, 0, w, h); c.fillStyle = "#7fe3ff"; c.font = "700 30px " + FONT; c.fillText("服務狀態", 22, 44);
      for (var i = 0; i < 15; i++) { c.fillStyle = "#1f9d55"; c.fillRect(24 + (i % 5) * 96, 70 + Math.floor(i / 5) * 74, 84, 60); }
    });
    F.svcBad = tex(512, 300, function (c, w, h) {
      c.fillStyle = "#0e1620"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff8b75"; c.font = "700 30px " + FONT; c.fillText("服務狀態", 22, 44);
      for (var i = 0; i < 15; i++) { c.fillStyle = [3, 7, 8, 12].indexOf(i) >= 0 ? "#d63a1e" : "#1f9d55"; c.fillRect(24 + (i % 5) * 96, 70 + Math.floor(i / 5) * 74, 84, 60); }
    });
    F.alert = tex(512, 300, function (c, w, h) {
      c.fillStyle = "#0e1620"; c.fillRect(0, 0, w, h); c.fillStyle = "#7fe3ff"; c.font = "700 30px " + FONT; c.fillText("告警", 22, 44);
      for (var i = 0; i < 5; i++) { c.fillStyle = "#1c2a3a"; c.fillRect(22, 66 + i * 44, 468, 34); c.fillStyle = i === 1 ? "#ffc414" : "#35e07f"; c.fillRect(30, 74 + i * 44, 18, 18); c.fillStyle = "#5f7a94"; c.fillRect(62, 78 + i * 44, 180 + i * 47 % 160, 10); }
    });
    F.alertBad = tex(512, 300, function (c, w, h) {
      c.fillStyle = "#5a0d08"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "900 30px " + FONT; c.fillText("告警", 22, 44);
      for (var i = 0; i < 5; i++) { c.fillStyle = "#8a1f16"; c.fillRect(22, 66 + i * 44, 468, 34); c.fillStyle = i < 3 ? "#ff5a3c" : "#ffc414"; c.fillRect(30, 74 + i * 44, 18, 18); c.fillStyle = "#ffb3a6"; c.fillRect(62, 78 + i * 44, 200 + i * 47 % 160, 10); }
    });
    F.list = tex(512, 280, function (c, w, h) {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.fillStyle = "#14171c"; c.font = "900 30px " + FONT; c.fillText("資產清冊", 20, 42);
      for (var i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#eef1f3" : "#dfe5ea"; c.fillRect(20, 60 + i * 35, 472, 28); c.fillStyle = "#525c68"; c.fillRect(30, 70 + i * 35, 90, 8); c.fillRect(150, 70 + i * 35, 150 + i * 31 % 70, 8); c.fillStyle = i === 4 ? "#d63a1e" : "#1f9d55"; c.fillRect(440, 66 + i * 35, 36, 16); }
    });
    F.job = tex(512, 320, function (c, w, h) {
      c.fillStyle = "#0e1620"; c.fillRect(0, 0, w, h); c.fillStyle = "#7fe3ff"; c.font = "700 30px " + FONT; c.fillText("備份報表", 22, 44);
      for (var i = 0; i < 6; i++) { c.fillStyle = "#1c2a3a"; c.fillRect(22, 64 + i * 41, 468, 32); c.fillStyle = "#5f7a94"; c.fillRect(34, 76 + i * 41, 200 + i * 53 % 120, 9); c.fillStyle = i === 3 ? "#ff5a3c" : "#35e07f"; c.fillRect(420, 70 + i * 41, 56, 20); }
    });
    F.clock = tex(256, 256, function (c, w, h) {
      c.fillStyle = "#fff"; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.strokeStyle = "#14171c"; c.lineWidth = 10; c.stroke();
      for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; c.beginPath(); c.moveTo(128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); c.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); c.lineWidth = 6; c.stroke(); }
      c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 52); c.stroke(); c.beginPath(); c.moveTo(128, 128); c.lineTo(178, 150); c.stroke();
    });
    return F;
  }
  function panel(parent, w, h, t, x, y, z, ry) {
    var m = screenMat(t), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; parent.add(g);
    add(g, R(w + 0.12, h + 0.12, 0.08, 0.03), INK, 0, 0, -0.045); add(g, new T.PlaneGeometry(w, h), m, 0, 0, 0, true); g.userData.m = m; return g;
  }

  /* ════════ noc：維運中心與機房 ════════ */
  G3.def("noc", function () {
    more(); var s = K.base("#e4e9ec", [-6, 15, 9, 16]), F = Flow(s), bills = [], st = { mode: "", t: 0 };
    floor(s); var room = add(s, B(12.6, 0.06, 9.6), "#9db8c9", -4.2, 0, 0.2); room.castShadow = false; var dc = add(s, B(8, 0.06, 9.6), "#aab3bc", 6.4, 0, 0.2); dc.castShadow = false;
    /* 監控牆 */
    add(s, B(9.4, 3.3, 0.24), "#2a3038", -4.2, 2.25, -4.3);
    var w1 = panel(s, 2.7, 1.6, "cap", -7.2, 2.5, -4.16), w2 = panel(s, 2.7, 1.6, "svc", -4.2, 2.5, -4.16), w3 = panel(s, 2.7, 1.6, "alert", -1.2, 2.5, -4.16);
    var beaconM = new T.MeshStandardMaterial({ color: "#5a1a14", emissive: "#ff2a10", emissiveIntensity: 0, roughness: 0.4 });
    add(s, C(0.16, 0.26, 20), beaconM, -4.2, 4.05, -4.3); add(s, C(0.2, 0.06, 20), INK, -4.2, 3.92, -4.3);
    var blight = new T.PointLight("#ff3b1f", 0, 14); blight.position.set(-4.2, 4.2, -3.6); s.add(blight);
    /* 值班台 */
    var screens = []; [[-7.2, "#2f6fde"], [-4.2, "#1f9d55"], [-1.2, "#e08b1e"]].forEach(function (p) { desk(s, p[0], 0.4, screens, p[1]); });
    /* 作業程序書櫃 */
    add(s, B(1.5, 1.5, 0.4), "#6d7682", -9.6, 0.75, -2.6); add(s, B(1.4, 0.04, 0.42), "#f2f0ea", -9.6, 1.52, -2.6);
    ["#d63a1e", "#2f6fde", "#1f9d55", "#ffc414", "#8a5bd6", "#2a9aa8"].forEach(function (c, i) { add(s, B(0.14, 0.42, 0.3), c, -10.1 + i * 0.2, 1.75, -2.6); });
    /* 玻璃隔間與機櫃 */
    glass(s, 0.06, 2.7, 9.2, 2.25, 1.35, 0.2); add(s, B(0.1, 2.8, 0.1), INK, 2.25, 1.4, -4.4); add(s, B(0.1, 2.8, 0.1), INK, 2.25, 1.4, 4.8);
    var U = ["patch", "sw", "server", "server", "server", "server", "server", "blank", "ups"];
    [4, 5.4, 6.8, 8.2].forEach(function (x, i) { rack(s, x, -2.6, i === 3 ? ["patch", "sw", "fw", "fw", "fw", "server", "blank", "blank", "ups"] : U); });
    var hA = halo(s, 4, 2.4, -2.6, 0.42, "#35e07f"), hB = halo(s, 5.4, 2.4, -2.6, 0.42, "#6d9ff0"), hC = halo(s, 6.8, 2.4, -2.6, 0.42, "#ffc414");
    var pA = plate(s, "主機", 4, 2.95, -2.6, { w: 1.2, h: 0.44, bg: "#14703a", alt: "故障" }), pB = plate(s, "備援", 5.4, 2.95, -2.6, { w: 1.2, h: 0.44, bg: "#2f5fb8", alt: "接手服務中" });
    bills.push(pA, pB);
    /* 時間伺服器 */
    add(s, C(0.5, 0.12, 40), "#f2f0ea", 9.6, 1.9, -2.2).rotation.x = Math.PI / 2;
    var cf = add(s, new T.CircleGeometry(0.46, 40), new T.MeshBasicMaterial({ map: more().clock, toneMapped: false }), 9.6, 1.9, -2.13, true);
    add(s, C(0.06, 1.5), INK, 9.6, 0.75, -2.3); add(s, C(0.3, 0.06, 24), INK, 9.6, 0.03, -2.3);
    var ring = new T.Mesh(new T.TorusGeometry(0.5, 0.03, 8, 48), new T.MeshBasicMaterial({ color: "#35e07f", transparent: true, opacity: 0 })); ring.position.set(9.6, 1.9, -2.1); s.add(ring);
    /* 各設備的時間牌 */
    var CL = [[4, -2.6], [5.4, -2.6], [6.8, -2.6], [8.2, -2.6]].map(function (p) { var m = plate(s, "10:00:07", p[0], 3.5, p[1], { w: 1.25, h: 0.42, bg: "#14703a" }); m.visible = false; bills.push(m); return m; });
    var DR = ["10:00:07", "09:57:41", "10:04:12", "10:00:07"];
    /* 使用者流量：主機與備援 */
    var toA = F.lane([[4.7, 0.5, 4.6], [4.4, 0.9, 2], [4, 1.2, -2]], "#2f6fde", 0.5, 4), toB = F.lane([[4.7, 0.5, 4.6], [5, 0.9, 2], [5.4, 1.2, -2]], "#2f6fde", 0.5, 4);
    add(s, R(1.3, 0.5, 0.5, 0.08), "#2f6fde", 4.7, 0.3, 4.8); bills.push(plate(s, "使用者", 4.7, 1.05, 4.8, { w: 1.3, h: 0.42, bg: "#2f6fde" }));
    /* 日誌流向集中日誌主機 */
    var logs = [[[4, 2.2, -2.6], [5.4, 3.6, -2.2], [6.8, 2.3, -2.6]], [[5.4, 2.2, -2.6], [6.1, 3, -2.2], [6.8, 2.3, -2.6]], [[8.2, 2.2, -2.6], [7.5, 3, -2.2], [6.8, 2.3, -2.6]], [[-4.2, 1.2, 0.2], [0, 4.2, -1], [4.5, 4, -2.2], [6.8, 2.3, -2.6]], [[-7.2, 1.2, 0.2], [-2, 4.8, -1.4], [4, 4.4, -2.2], [6.8, 2.3, -2.6]]].map(function (p, i) { return F.lane(p, "#ffc414", 0.55 + i * 0.13, 3.6); });
    function alarm(on) { setScreen(w2.userData.m, on ? "svcBad" : "svc"); setScreen(w3.userData.m, on ? "alertBad" : "alert"); st.alarm = on; if (!on) { beaconM.emissiveIntensity = 0; blight.intensity = 0; } }
    var api = {
      scene: s, fov: 36, near: 3, far: 34, maxPolar: 1.46,
      views: { overview: { p: [-2.5, 9.5, 16], t: [0.6, 1.1, -0.8] }, hero: { p: [-17.5, 6.6, 15], t: [-10, 1.3, -1.5] }, desk: { p: [-4.2, 4.4, 7.4], t: [-4.2, 1.3, -1.2] }, wall: { p: [-4.2, 3.2, 4.6], t: [-4.2, 2.3, -4.3] }, racks: { p: [6, 4, 8.6], t: [6, 1.5, -2.2] }, logs: { p: [0.5, 7.4, 12.5], t: [2.6, 1.6, -1.6] }, clock: { p: [6.6, 4.4, 8.8], t: [6.6, 2.1, -2.4] } },
      cue: function (c) {
        F.reset(); alarm(false); st.mode = c; st.t = 0; CL.forEach(function (m) { m.visible = false; }); ring.material.opacity = 0;
        hA.userData.set("#35e07f"); hB.userData.set("#6d9ff0"); pA.userData.set("主機", "#14703a"); pB.userData.set("備援", "#2f5fb8"); pA.visible = pB.visible = c === "ha" || c === "racks";
        if (c === "ha") { toA.on = true; return "racks"; }
        if (c === "logs") { logs.forEach(function (L) { L.on = true; }); return "logs"; }
        if (c === "drift" || c === "sync") { CL.forEach(function (m, i) { m.visible = true; var bad = c === "drift" && DR[i] !== DR[0]; m.userData.set(c === "drift" ? DR[i] : "10:00:07", bad ? "#b3200a" : "#14703a"); }); return "clock"; }
        if (c === "alarm") { alarm(true); return "wall"; }
        return api.views[c] ? c : "overview";
      },
      update: function (dt, t) {
        st.t += dt; F.update(dt); face(bills, api.camera);
        if (st.alarm) { beaconM.emissiveIntensity = 1.4 + Math.sin(t * 9) * 1.2; blight.intensity = 14 + Math.sin(t * 9) * 12; }
        if (st.mode === "ha") {
          var k = st.t % 12;
          if (k > 4 && toA.on) { toA.on = false; toB.on = true; hA.userData.set("#ff3b1f"); hB.userData.set("#35e07f"); pA.userData.set("故障", "#b3200a"); pB.userData.set("接手服務中", "#14703a"); }
          if (k < 4 && toB.on) { toB.on = false; toA.on = true; hA.userData.set("#35e07f"); hB.userData.set("#6d9ff0"); pA.userData.set("主機", "#14703a"); pB.userData.set("備援", "#2f5fb8"); }
          hA.visible = hA.userData.c !== "#ff3b1f" || Math.sin(t * 10) > -0.3;
        } else hA.visible = true;
        if (st.mode === "sync") { var u = (t * 0.6) % 1; ring.scale.setScalar(1 + u * 9); ring.material.opacity = 0.7 * (1 - u); }
        hC.rotation.z += dt * (st.mode === "logs" ? 3 : 0.4);
      }
    };
    api.spots = spotsOf("noc", { desk: [-4.2, 1.75, 0.5], wall: [-4.2, 3.55, -4.1], runbook: [-9.6, 2.25, -2.6], main: [4, 2.2, -2.1], standby: [5.4, 2.2, -2.1], siem: [6.8, 2.2, -2.1], store: [8.2, 1.6, -2.1], ntp: [9.6, 2.6, -2.1], ups: [6.1, 0.5, -2.05], alert: [-1.2, 1.55, -4.1], cap: [-7.2, 1.55, -4.1] });
    return api;
  });

  /* ════════ pipe：變更流水線 ════════ */
  G3.def("pipe", function () {
    more(); var s = K.base("#e6eaed", [-5, 15, 10, 16]), bills = [], st = { mode: "flow", t: 0, ph: 0 };
    floor(s);
    var dev = slab(s, -7.5, -0.4, 5.4, 5.2, "#2f6fde"), tst = slab(s, 0, -0.4, 5.4, 5.2, "#ffc414"), prd = slab(s, 7.5, -0.4, 5.4, 5.2, "#1f9d55");
    bills.push(plate(s, "開發環境", -7.5, 3.5, -2.2, { bg: "#2f5fb8" }), plate(s, "測試環境", 0, 3.5, -2.2, { bg: "#a87400" }), plate(s, "正式環境", 7.5, 3.5, -2.2, { bg: "#14703a" }));
    [[-0.9, -0.3, "#2f6fde"], [0.9, -0.3, "#8a5bd6"]].forEach(function (p) { var d = desk(dev, p[0], p[1], null, p[2]); d.position.y = 0.28; d.scale.setScalar(0.9); });
    var td = desk(tst, -1, -0.3, null, "#e08b1e"); td.position.y = 0.28; td.scale.setScalar(0.9);
    var tr = rack(tst, 1.2, -0.6, ["patch", "sw", "server", "server", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "ups"]); tr.position.y = 0.28; tr.scale.setScalar(0.72);
    [-1.2, -0.3, 0.6].forEach(function (x) { var r = rack(prd, x, -0.9, ["patch", "sw", "server", "server", "server", "server", "server", "server", "blank", "ups"]); r.position.y = 0.28; r.scale.setScalar(0.85); });
    var hP = halo(s, 7.2, 2.6, -1.3, 1.5, "#35e07f");
    var k1 = panel(s, 1.1, 0.7, "screen", 6.6, 1.25, 1.5), k2 = panel(s, 1.1, 0.7, "screen", 8.4, 1.25, 1.5);
    [6.6, 8.4].forEach(function (x) { add(s, B(0.08, 0.7, 0.08), INK, x, 0.6, 1.45); });
    /* 組態基準與回復點 */
    add(s, C(0.28, 0.7, 24), "#dfe3e7", 9.6, 0.63, 0.2); add(s, R(0.56, 0.12, 0.42, 0.03), "#e0a81a", 9.6, 1.05, 0.2); add(s, R(0.5, 0.03, 0.36, 0.01), "#fff7cf", 9.6, 1.12, 0.2);
    var snaps = [0, 1, 2].map(function (i) { return add(s, C(0.36, 0.2, 32), i === 1 ? "#ffffff" : "#2a9aa8", 5.5, 0.4 + i * 0.23, 0.6); });
    /* 環境之間的隔牆 */
    [-3.75, 3.75].forEach(function (x) { glass(s, 0.08, 1.7, 5, x, 0.85, -0.4, "#9ad0e6"); add(s, B(0.12, 0.08, 5.1), INK, x, 1.74, -0.4); add(s, B(0.12, 0.1, 5.1), INK, x, 0.05, -0.4); });
    /* 輸送帶與兩道關卡 */
    var belt = add(s, B(19.4, 0.3, 1.2), "#f8f9fa", 0, 0.15, 3.4); [-1, 1].forEach(function (k) { add(s, B(19.4, 0.1, 0.08), "#aab3bc", 0, 0.33, 3.4 + k * 0.6); });
    for (var i = -9; i <= 9; i++) add(s, B(0.06, 0.02, 1.1), "#d5dbe1", i + 0.5, 0.31, 3.4, true);
    function gate(x, label, bg) {
      var g = new T.Group(); g.position.set(x, 0, 3.4); s.add(g);
      add(g, B(0.16, 1.7, 0.16), INK, 0, 0.85, -0.78); add(g, B(0.16, 1.7, 0.16), INK, 0, 0.85, 0.78); add(g, B(0.2, 0.16, 1.72), INK, 0, 1.72, 0);
      var arm = new T.Group(); arm.position.set(0, 0.95, -0.7); g.add(arm); var bar = add(arm, B(0.1, 0.12, 1.4), "#d63a1e", 0, 0, 0.7);
      add(arm, B(0.11, 0.13, 0.3), "#ffffff", 0, 0, 0.5); add(arm, B(0.11, 0.13, 0.3), "#ffffff", 0, 0, 1.1);
      var lamp = new T.MeshBasicMaterial({ color: "#ff3b1f", toneMapped: false }); add(g, new T.SphereGeometry(0.13, 16, 12), lamp, 0, 1.95, 0, true);
      bills.push(plate(s, label, x, 2.55, 3.4, { w: 1.7, h: 0.5, bg: bg }));
      return { arm: arm, lamp: lamp, open: 0, want: 0 };
    }
    var g1 = gate(-3.75, "測試", "#a87400"), g2 = gate(3.75, "核准", "#14703a");
    /* 變更包裹 */
    var pk = new T.Group(), pm = new T.MeshStandardMaterial({ color: YEL, roughness: 0.45 }); add(pk, R(0.62, 0.48, 0.62, 0.08), pm); add(pk, B(0.64, 0.1, 0.64), "#ffffff", 0, 0.05, 0); add(pk, B(0.14, 0.5, 0.64), "#ffffff"); s.add(pk);
    var stamp = plate(s, "變更單", 0, 0, 0, { w: 1.3, h: 0.42, bg: INK, alt: "測試通過已核准上線未經核准回復中" }); bills.push(stamp);
    function prodBad(b) { setScreen(k1.userData.m, b ? "bad" : "screen"); setScreen(k2.userData.m, b ? "bad" : "screen"); hP.userData.set(b ? "#ff3b1f" : "#35e07f"); st.bad = b; }
    function start(mode) { st.mode = mode; st.t = 0; st.ph = 0; pk.scale.setScalar(1); pk.visible = true; g1.want = g2.want = 0; }
    var api = {
      scene: s, fov: 36, near: 3, far: 36, maxPolar: 1.46,
      views: { overview: { p: [0, 10.5, 18], t: [0, 1, 0.6] }, dev: { p: [-7.5, 5.2, 10], t: [-7, 1.1, 0.6] }, test: { p: [0, 5.2, 10.4], t: [0, 1.1, 1] }, prod: { p: [7.5, 5.2, 10], t: [7.3, 1.2, 0.4] } },
      cue: function (c) {
        prodBad(c === "rollback"); pm.color.set(c === "bypass" || c === "rollback" ? "#d63a1e" : YEL); stamp.userData.set(c === "bypass" ? "未經核准" : c === "rollback" ? "回復中" : "變更單", c === "bypass" || c === "rollback" ? "#b3200a" : INK);
        start(c === "bypass" || c === "rollback" ? c : "flow"); if (c === "rollback") pk.position.set(7.5, 0.56, 3.4); else pk.position.set(-8.6, 0.56, 3.4);
        return api.views[c] ? c : c === "bypass" ? "overview" : c === "rollback" ? "overview" : "overview";
      },
      update: function (dt, t) {
        st.t += dt; face(bills, api.camera); var x = pk.position.x, sp = 3.2 * dt;
        [g1, g2].forEach(function (g) { g.open += (g.want - g.open) * Math.min(1, dt * 5); g.arm.rotation.x = -g.open * 1.35; g.lamp.color.set(g.want ? "#35e07f" : "#ff3b1f"); });
        if (st.mode === "flow") {
          if (st.ph === 0) { pk.position.x = Math.min(-4.6, x + sp); if (x >= -4.6) { st.ph = 1; st.t = 0; } }
          else if (st.ph === 1) { pk.rotation.y += dt * 4; if (st.t > 1.6) { st.ph = 2; g1.want = 1; pm.color.set("#2f9fe0"); stamp.userData.set("測試通過", "#2f5fb8"); pk.rotation.y = 0; } }
          else if (st.ph === 2) { pk.position.x = Math.min(2.9, x + sp); if (x > -2.6) g1.want = 0; if (x >= 2.9) { st.ph = 3; st.t = 0; } }
          else if (st.ph === 3) { if (st.t > 1.4) { st.ph = 4; g2.want = 1; pm.color.set("#1f9d55"); stamp.userData.set("已核准", "#14703a"); } }
          else if (st.ph === 4) { pk.position.x = Math.min(7.5, x + sp); if (x > 4.9) g2.want = 0; if (x >= 7.5) { st.ph = 5; st.t = 0; stamp.userData.set("上線", "#14703a"); } }
          else if (st.ph === 5) { pk.scale.setScalar(Math.max(0.01, 1 - st.t * 1.4)); pk.position.z = 3.4 - st.t * 3; hP.scale.setScalar(1 + Math.sin(Math.min(1, st.t) * Math.PI) * 0.25); if (st.t > 1.6) { pk.position.set(-8.6, 0.56, 3.4); pm.color.set(YEL); stamp.userData.set("變更單", INK); start("flow"); } }
        } else if (st.mode === "bypass") {
          if (st.ph === 0) { var u = Math.min(1, st.t / 2.2); pk.position.set(-7.5 + 15 * u, 0.56 + Math.sin(u * Math.PI) * 5.2, 3.4 - 4.2 * u); pk.rotation.z = -u * 6.28; if (u >= 1) { st.ph = 1; st.t = 0; prodBad(true); pk.visible = false; } }
          else if (st.t > 4.2) { pk.position.set(-7.5, 0.56, 3.4); pk.rotation.z = 0; start("bypass"); }
        } else if (st.mode === "rollback") {
          if (st.ph === 0) { if (st.t > 1.2) st.ph = 1; }
          else if (st.ph === 1) { pk.position.x = Math.max(0, x - sp); g2.want = x > 2.6 && x < 5 ? 1 : 0; snaps.forEach(function (m, i) { m.position.y = 0.4 + i * 0.23 + Math.abs(Math.sin(t * 5 + i)) * 0.12; }); if (x < 3.2 && st.bad) prodBad(false); if (x <= 0) { st.ph = 2; st.t = 0; } }
          else if (st.t > 3) { prodBad(true); pk.position.set(7.5, 0.56, 3.4); start("rollback"); }
        }
        stamp.position.set(pk.position.x, pk.position.y + 0.72, pk.position.z); stamp.visible = pk.visible && pk.scale.x > 0.5;
        hP.visible = !st.bad || Math.sin(t * 9) > -0.2;
      }
    };
    api.spots = spotsOf("pipe", { dev: [-7.5, 2.1, -0.6], test: [0, 2.1, -0.6], prod: [7.2, 2.2, -1.2], form: [-8.6, 1.5, 3.4], gate: [-3.75, 1.4, 4.2], cab: [3.75, 1.4, 4.2], wall: [3.75, 2, -1.6], baseline: [9.6, 1.55, 0.2], snap: [5.5, 1.5, 0.6], kiosk: [7.5, 1.95, 1.5] });
    return api;
  });

  /* ════════ fleet：端點與伺服器群 ════════ */
  G3.def("fleet", function () {
    more(); var s = K.base("#e4e9ec", [-6, 16, 9, 17]), bills = [], st = { mode: "", t: 0, n: 0 }, nodes = [], bugs = [];
    floor(s); var of = add(s, B(9.4, 0.06, 7.6), "#9db8c9", -1.5, 0, 1); of.castShadow = false; var sv = add(s, B(5.4, 0.06, 3), "#aab3bc", 6, 0, -4); sv.castShadow = false;
    /* 網際網路與郵件閘道 */
    var globe = new T.Group(); globe.position.set(-10.2, 2.3, 0.6); s.add(globe); add(globe, new T.SphereGeometry(1.4, 36, 24), mat("#2f6fde", { roughness: 0.35 }));
    globe.add(new T.Mesh(new T.SphereGeometry(1.44, 16, 10), new T.MeshBasicMaterial({ color: "#cfe0ff", wireframe: true, transparent: true, opacity: 0.5 }))); add(s, C(0.7, 0.7, 28), "#c4ccd4", -10.2, 0.35, 0.6);
    add(s, R(1, 1.3, 0.9, 0.08), "#3b444f", -7.6, 0.65, 0.6); add(s, B(0.7, 0.46, 0.02), "#f2f0ea", -7.6, 0.85, 1.06); var fl = add(s, new T.ConeGeometry(0.36, 0.24, 3), "#c4ccd4", -7.6, 0.92, 1.075); fl.rotation.set(Math.PI, Math.PI / 6, 0); fl.scale.z = 0.05;
    /* 12 台電腦 */
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
      var x = -4.8 + c * 2.2, z = -1.1 + r * 2.1, m = screenMat("screen");
      add(s, R(1.2, 0.05, 0.62, 0.02), "#f2f0ea", x, 0.74, z); add(s, B(1.1, 0.7, 0.05), "#8b94a0", x, 0.37, z - 0.26); add(s, R(0.66, 0.42, 0.04, 0.01), INK, x, 1.08, z - 0.12); add(s, new T.PlaneGeometry(0.6, 0.36), m, x, 1.08, z - 0.097, true); add(s, B(0.06, 0.12, 0.06), INK, x, 0.83, z - 0.12);
      nodes.push({ m: m, p: V(x, 1.1, z), pc: true });
    }
    /* 伺服器 */
    [4.4, 5.5, 6.6, 7.7].forEach(function (x) { rack(s, x, -4, ["patch", "sw", "server", "server", "server", "server", "server", "blank", "ups"]); nodes.push({ h: halo(s, x, 2.4, -4, 0.4, "#35e07f"), p: V(x, 1.4, -3.4) }); });
    /* 防護中控台 */
    var cd = desk(s, 5, 2.6, null, "#1c2a4a"); var shield = new T.Mesh(new T.OctahedronGeometry(0.42, 0), new T.MeshStandardMaterial({ color: "#1f9d55", roughness: 0.3, metalness: 0.2, emissive: "#1f9d55", emissiveIntensity: 0.3 })); shield.position.set(5, 2.3, 2.4); shield.scale.set(1, 1.25, 0.35); s.add(shield);
    /* 弱點掃描主機與雷達 */
    add(s, C(0.34, 0.9, 24), "#3b444f", 8.3, 0.45, 0.6); add(s, C(0.42, 0.08, 24), "#2a9aa8", 8.3, 0.94, 0.6); var dish = add(s, new T.SphereGeometry(0.4, 24, 12, 0, Math.PI * 2, 0, 1.1), "#dfe3e7", 8.3, 1.5, 0.6); dish.rotation.x = Math.PI;
    var beam = new T.Mesh(new T.CircleGeometry(17, 20, 0, 0.42), new T.MeshBasicMaterial({ color: "#35e07f", transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false })); beam.rotation.x = -Math.PI / 2; var bg = new T.Group(); bg.position.set(8.3, 0.12, 0.6); bg.add(beam); s.add(bg); bg.visible = false;
    /* 資產清冊看板 */
    panel(s, 3, 1.64, "list", -1.5, 1.9, -3.4); add(s, B(0.1, 1.1, 0.1), INK, -2.6, 0.55, -3.45); add(s, B(0.1, 1.1, 0.1), INK, -0.4, 0.55, -3.45);
    /* 老舊系統 */
    var lg = slab(s, -8.2, 5.2, 2.8, 2.6, "#ffc414"); add(lg, B(0.46, 0.95, 0.9), "#d9cfb8", -0.5, 0.76, 0); add(lg, R(0.8, 0.66, 0.7, 0.08), "#d9cfb8", 0.42, 0.98, -0.1); add(lg, new T.PlaneGeometry(0.56, 0.42), new T.MeshBasicMaterial({ color: "#1c5e3a" }), 0.42, 1, 0.255, true); add(lg, B(0.9, 0.36, 0.7), "#8b94a0", 0.42, 0.46, -0.1);
    glass(lg, 2.4, 1.7, 2.2, 0, 1.13, 0, "#ffe08a"); [[-1.2, -1.1], [1.2, -1.1], [-1.2, 1.1], [1.2, 1.1]].forEach(function (p) { add(lg, B(0.08, 1.74, 0.08), "#a87400", p[0], 1.14, p[1]); });
    bills.push(plate(s, "EOL 老舊系統", -8.2, 2.6, 5.2, { w: 2.2, h: 0.46, bg: "#a87400" }));
    /* 防護罩 */
    var dome = new T.Mesh(new T.SphereGeometry(6.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: "#35e07f", transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); dome.position.set(-1.5, 0, 1); s.add(dome);
    var ORDER = [4, 0, 5, 8, 1, 9, 6, 2, 10, 12, 7, 13, 3, 14], VUL = [14, 5, 12, 2, 7, 10];
    function set(n, state) {
      n.s = state; if (n.pc) setScreen(n.m, { ok: "screen", bad: "bad", warn: "warn", good: "good" }[state]);
      else n.h.userData.set({ ok: "#35e07f", bad: "#ff3b1f", warn: "#ffc414", good: "#35e07f" }[state]);
    }
    function clear() { bugs.forEach(function (b) { s.remove(b.g); }); bugs.length = 0; nodes.forEach(function (n) { set(n, "ok"); if (n.h) n.h.visible = true; }); }
    function shoot(to, bounce) { var g = bug(s); g.position.set(-8.8, 2, 0.6); bugs.push({ g: g, to: to, v: to.clone().sub(g.position).normalize().multiplyScalar(7), bounce: bounce }); }
    var api = {
      scene: s, fov: 36, near: 3, far: 36, maxPolar: 1.46,
      views: { overview: { p: [-1.5, 11.5, 17], t: [-0.6, 0.9, 0.4] }, office: { p: [-2.5, 7.4, 11], t: [-1.8, 0.9, 0.8] }, srv: { p: [6, 4.4, 5], t: [6, 1.5, -3.6] }, legacy: { p: [-6.6, 4, 11.6], t: [-8.2, 1, 5] }, console: { p: [5.6, 3.6, 8.4], t: [5.6, 1.4, 1.6] } },
      cue: function (c) {
        clear(); st.mode = c; st.t = 0; st.n = 0; st.acc = 0; bg.visible = c === "scan" || c === "patch"; dome.material.opacity = 0;
        if (c === "patch") VUL.forEach(function (i, k) { set(nodes[i], k ? "warn" : "bad"); });
        return api.views[c] ? c : c === "infect" || c === "protect" ? "office" : "overview";
      },
      update: function (dt, t) {
        st.t += dt; face(bills, api.camera); globe.rotation.y += dt * 0.25; shield.rotation.y += dt * 1.2; shield.position.y = 2.3 + Math.sin(t * 2) * 0.08;
        if (st.mode === "infect") {
          if (st.n === 0 && st.t > 0.6) { shoot(nodes[ORDER[0]].p); st.n = 1; st.t = 0; }
          else if (st.n > 0 && st.n < ORDER.length && st.t > (st.n === 1 ? 1.4 : 0.75)) { set(nodes[ORDER[st.n - 1]], "bad"); st.n++; st.t = 0; }
          else if (st.n === ORDER.length && st.t > 5) { clear(); st.n = 0; st.t = 0; }
        } else if (st.mode === "protect") {
          st.acc += dt; if (st.acc > 0.9) { st.acc = 0; shoot(FW.pick(nodes).p, true); } dome.material.opacity = 0.1 + 0.04 * Math.sin(t * 3);
        } else if (st.mode === "scan") {
          bg.rotation.y -= dt * 1.5; if (st.n < VUL.length && st.t > 1.2 + st.n * 0.9) { set(nodes[VUL[st.n]], st.n ? "warn" : "bad"); st.n++; }
          if (st.t > 14) { clear(); st.t = 0; st.n = 0; }
        } else if (st.mode === "patch") {
          bg.rotation.y -= dt * 0.6; if (st.n < VUL.length && st.t > 1.6 + st.n * 1.3) { set(nodes[VUL[st.n]], "good"); st.n++; }
          if (st.t > 15) { VUL.forEach(function (i, k) { set(nodes[i], k ? "warn" : "bad"); }); st.t = 0; st.n = 0; }
        }
        nodes.forEach(function (n) { if (n.h) n.h.visible = n.s !== "bad" || Math.sin(t * 10) > -0.3; });
        for (var i = bugs.length - 1; i >= 0; i--) {
          var b = bugs[i], g = b.g; g.rotation.x += dt * 5; g.rotation.y += dt * 4;
          if (b.back) { b.vy -= 9 * dt; g.position.x -= 5 * dt; g.position.y += b.vy * dt; if (g.position.y < 0.2) { s.remove(g); bugs.splice(i, 1); } continue; }
          g.position.addScaledVector(b.v, dt);
          if (b.bounce && g.position.distanceTo(dome.position) < 6.5) { b.back = true; b.vy = 3.4; dome.material.opacity = 0.3; continue; }
          if (g.position.distanceTo(b.to) < 0.35) { s.remove(g); bugs.splice(i, 1); }
        }
      }
    };
    api.spots = spotsOf("fleet", { net: [-10.2, 4.1, 0.6], gw: [-7.6, 1.7, 0.6], pc: [-1.5, 1.75, 1], srv: [6, 2.9, -4], console: [5, 3.1, 2.4], scanner: [8.3, 2.2, 0.6], inv: [-1.5, 3, -3.4], legacy: [-8.2, 1.9, 6.4] });
    return api;
  });

  /* ════════ vault：備份與還原 ════════ */
  G3.def("vault", function () {
    more(); var s = K.base("#e4e9ec", [-6, 16, 9, 17]), F = Flow(s), bills = [], bugs = [], st = { mode: "", t: 0 };
    floor(s);
    var site = slab(s, -6.5, -0.4, 7.4, 5.4, "#1f9d55"), off = slab(s, 6.8, -0.6, 5, 4.6, "#8a5bd6"), sand = slab(s, 0.6, 4.2, 3, 2.4, "#2a9aa8");
    var U = ["patch", "sw", "server", "server", "server", "server", "server", "blank", "ups"];
    [-2.2, -1.5].forEach(function (x) { var r = rack(site, x, -0.6, U); r.position.y = 0.28; r.scale.setScalar(0.9); });
    var nr = rack(site, 1.7, -0.6, ["patch", "sw", "fw", "fw", "fw", "fw", "blank", "blank", "ups"]); nr.position.y = 0.28; nr.scale.setScalar(0.9);
    var hP = halo(s, -8.35, 2.45, -1, 0.75, "#35e07f"), hN = halo(s, -4.8, 2.45, -1, 0.5, "#35e07f"), hO = halo(s, 6.8, 3.1, -0.8, 1.5, "#35e07f");
    var p1 = plate(s, "① 正式資料", -8.35, 3.1, -1, { w: 2.2, h: 0.5, bg: "#14703a", alt: "已被加密" }), p2 = plate(s, "② 本地備份", -4.8, 3.1, -1, { w: 2.2, h: 0.5, bg: "#14703a" }), p3 = plate(s, "③ 異地離線備份", 6.8, 3.8, -0.8, { w: 2.8, h: 0.5, bg: "#5b3ea6" });
    bills.push(p1, p2, p3);
    /* 備份報表與金鑰保險箱 */
    var jp = panel(s, 1.5, 0.94, "job", -6.6, 1.55, 1.55); add(s, B(0.08, 1, 0.08), INK, -6.6, 0.75, 1.5);
    add(s, R(0.56, 0.56, 0.46, 0.05), INK, -3.5, 0.56, 1.5); add(s, C(0.12, 0.05, 20), YEL, -3.5, 0.6, 1.75).rotation.x = Math.PI / 2;
    /* 異地金庫 */
    add(off, R(3, 2.3, 2.4, 0.08), "#dfe3e7", 0, 1.43, -0.3); var door = add(off, C(0.8, 0.14, 40), mat("#8b94a0", { metalness: 0.7, roughness: 0.3 }), 0, 1.35, 0.93); door.rotation.x = Math.PI / 2;
    var wheel = new T.Group(); wheel.position.set(0, 1.35, 1.03); off.add(wheel); add(wheel, new T.TorusGeometry(0.34, 0.045, 10, 32), mat("#20262e", { metalness: 0.6, roughness: 0.3 })); [0, 1, 2].forEach(function (i) { var b = add(wheel, B(0.68, 0.05, 0.05), INK); b.rotation.z = i * Math.PI / 3; });
    /* 雲端不可變備份 */
    var cloud = new T.Group(); cloud.position.set(1, 4.7, -4.6); s.add(cloud); [[0, 0, 0, .95], [.95, -.2, .1, .7], [-.95, -.2, 0, .7], [.35, .45, 0, .62], [0, -.3, .5, .62]].forEach(function (p) { add(cloud, new T.SphereGeometry(p[3], 24, 18), mat("#ffffff", { roughness: 1 }), p[0], p[1], p[2]); });
    add(cloud, R(0.5, 0.42, 0.2, 0.05), YEL, 0, -0.15, 0.98); add(cloud, new T.TorusGeometry(0.16, 0.045, 8, 20, Math.PI), INK, 0, 0.08, 0.98);
    bills.push(plate(s, "雲端不可變備份", 1, 6.15, -4.6, { w: 2.8, h: 0.5, bg: "#2f5fb8" }));
    /* 還原演練沙箱 */
    var sr = rack(sand, 0, -0.1, ["patch", "sw", "server", "server", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank", "ups"]); sr.position.y = 0.28; sr.scale.setScalar(0.62);
    glass(sand, 2.2, 1.7, 1.7, 0, 1.13, 0); var hS = halo(s, 0.6, 2.2, 4.2, 0.9, "#6d9ff0");
    var pS = plate(s, "還原演練", 0.6, 2.75, 4.2, { w: 2.6, h: 0.5, bg: "#1c6f7a", alt: "還原成功 42 分鐘" }); bills.push(pS);
    /* 線路 */
    tube(s, [[-8, 0.3, 1.2], [-6.5, 0.3, 2.3], [-4.8, 0.3, 1.2]], 0.05, "#2f6fde").castShadow = false;
    var link = tube(s, [[-4.4, 0.3, 0.6], [-1, 0.3, -1.6], [3, 0.3, -1.6], [5.6, 0.3, 0.6]], 0.06, "#8a5bd6", { transparent: true, opacity: 0.6 }); link.castShadow = false;
    var L1 = F.lane([[-8.35, 2, -0.6], [-6.6, 3.2, -0.2], [-4.8, 2, -0.6]], "#2f6fde", 0.6, 3), L2 = F.lane([[-4.8, 2, -0.6], [-1, 4, -1.4], [3.4, 3.8, -1.2], [6.8, 2.2, 0.4]], "#8a5bd6", 0.8, 4), L3 = F.lane([[-4.8, 2, -0.6], [-2.4, 4, -2.6], [1, 4.5, -4.2]], "#2f6fde", 1, 3.4);
    var L4 = F.lane([[6.8, 2.2, 0.4], [3.4, 4.2, 0.6], [-3, 4.4, 0.4], [-8.35, 2, -0.6]], "#1f9d55", 0.5, 4.6), L5 = F.lane([[-4.8, 2, -0.6], [-2.4, 3.2, 2], [0.6, 1.6, 4]], "#2a9aa8", 0.6, 3.4);
    function hit(b) {
      hP.userData.set(b ? "#ff3b1f" : "#35e07f"); hN.userData.set(b ? "#ff3b1f" : "#35e07f"); p1.userData.set(b ? "已被加密" : "① 正式資料", b ? "#b3200a" : "#14703a"); p2.userData.set(b ? "已被加密" : "② 本地備份", b ? "#b3200a" : "#14703a");
      setScreen(jp.userData.m, b ? "bad" : "job"); link.visible = !b; st.bad = b;
      bugs.forEach(function (g) { s.remove(g); }); bugs.length = 0; if (b) for (var i = 0; i < 4; i++) bugs.push(bug(s));
    }
    var api = {
      scene: s, fov: 36, near: 3, far: 36, maxPolar: 1.46,
      views: { overview: { p: [-1, 10.5, 18], t: [-0.3, 1.5, 0] }, site: { p: [-6.5, 5.4, 9.6], t: [-6.5, 1.4, -0.2] }, offsite: { p: [4.6, 5.4, 10], t: [6.2, 1.6, -0.6] }, test: { p: [-0.8, 4.8, 11.4], t: [-0.6, 1.3, 2.6] } },
      cue: function (c) {
        F.reset(); st.mode = c; st.t = 0; hit(c === "ransom" || c === "restore"); hO.userData.set("#35e07f"); hS.userData.set("#6d9ff0"); pS.userData.set("還原演練", "#1c6f7a");
        if (c === "backup") { L1.on = L2.on = L3.on = true; return "overview"; }
        if (c === "offsite") { L2.on = true; return "offsite"; }
        if (c === "restore") { bugs.forEach(function (g) { s.remove(g); }); bugs.length = 0; L4.on = true; return "overview"; }
        if (c === "test") { L5.on = true; return "test"; }
        if (c === "three" || c === "ransom") return "overview";
        if (c === "overview") { L1.on = L2.on = true; }
        return api.views[c] ? c : "overview";
      },
      update: function (dt, t) {
        st.t += dt; F.update(dt); face(bills, api.camera); wheel.rotation.z += dt * (st.mode === "restore" || st.mode === "offsite" ? 1.6 : 0.15); cloud.position.y = 4.7 + Math.sin(t * 0.8) * 0.12;
        var bob = st.mode === "three"; [p1, p2, p3].forEach(function (p, i) { p.position.y = (i === 2 ? 3.8 : 3.1) + (bob ? Math.abs(Math.sin(t * 3 - i * 0.7)) * 0.35 : 0); p.scale.setScalar(bob ? 1.15 : 1); });
        [hP, hN].forEach(function (h) { h.visible = h.userData.c !== "#ff3b1f" || Math.sin(t * 10) > -0.3; });
        bugs.forEach(function (g, i) { var a = t * 1.6 + i * 1.57, cx = i % 2 ? -4.8 : -8.35; g.position.set(cx + Math.cos(a) * 1.1, 1.5 + Math.sin(a * 1.7) * 0.5, -1 + Math.sin(a) * 1.1); g.rotation.x += dt * 4; g.rotation.y += dt * 3; });
        if (st.mode === "ransom") hO.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
        if (st.mode === "restore" && st.t > 5) { hP.userData.set("#35e07f"); p1.userData.set("① 正式資料", "#14703a"); }
        if (st.mode === "restore" && st.t > 11) api.cue("restore");
        if (st.mode === "test") { if (st.t > 4.5) { hS.userData.set("#35e07f"); pS.userData.set("還原成功 42 分鐘", "#14703a"); L5.on = false; } if (st.t > 10) api.cue("test"); }
      }
    };
    api.spots = spotsOf("vault", { prod: [-8.35, 2, 0.1], nas: [-4.8, 2, 0.1], off: [6.8, 2.2, 1.3], cloud: [1, 3.7, -4.2], sand: [0.6, 1.5, 5.2], sched: [-6.6, 2.25, 1.6], key: [-3.5, 1.1, 1.8], link: [0.8, 0.8, -1.7] });
    return api;
  });
})();
