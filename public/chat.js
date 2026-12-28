// Khung "Comments" (chat realtime) – nằm bên phải như bình luận của Excel
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var st = { caro: { m: [], u: 0, send: null, ready: null }, draw: { m: [], u: 0, send: null, ready: null } };
  var SHEETS = { 1: "caro", 2: "draw", 4: "mine", 5: "bulls", 6: "typing", 7: "c4", 8: "chess", 11: "noitu", 14: "spy", 10: "tft" };
  Object.keys(SHEETS).forEach(function (n) { st[SHEETS[n]] = st[SHEETS[n]] || { m: [], u: 0, send: null, ready: null }; });
  var kind = "caro", open = false, boss = false, tab = "all", inRoom = true, lib = [];
  st.all = { m: [], u: 0, send: null, ready: null };
  function cur() { return tab === "all" || !inRoom ? "all" : kind; }
  var PAS = ["#ffd9d9", "#d6e8ff", "#d9f2d9", "#fff1bd", "#e6dcf5", "#d6efe9", "#fbe0c2", "#f8d7ea"];
  var css = document.createElement("style");
  css.textContent = [
    ".cpane{position:fixed;right:0;top:120px;bottom:52px;width:300px;background:var(--bg);border-left:1px solid var(--line);box-shadow:-4px 0 14px rgba(0,0,0,.12);z-index:8;display:flex;flex-direction:column;font:12px 'Segoe UI',Calibri,Arial,sans-serif;color:var(--fg)}",
    ".cpane.hidden{display:none}",
    ".cdock #main{margin-right:300px}",
    ".c-h{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--line);font-size:13px}",
    ".c-s{color:var(--hfg);flex:1}.c-x{cursor:pointer;padding:0 4px;color:var(--hfg)}",
    ".c-l{flex:1;overflow:auto;padding:8px 10px}",
    ".c-m{display:flex;gap:8px;margin-bottom:10px}",
    ".c-a{flex:none;width:28px;height:28px;border-radius:50%;text-align:center;line-height:28px;font-weight:700;color:#201f1e}",
    ".c-b{min-width:0}.c-n{font-weight:600}.c-t{color:var(--hfg);margin-left:6px;font-size:11px}",
    ".c-x2{white-space:pre-wrap;word-break:break-word;margin-top:1px}",
    ".c-f{border-top:1px solid var(--line);padding:8px;display:flex;gap:6px}",
    ".c-f textarea{flex:1;resize:none;border:1px solid var(--grid);background:var(--bg);color:var(--fg);padding:5px;font:inherit}",
    ".c-f button{background:var(--g);color:#fff;border:0;padding:0 12px;cursor:pointer}.c-f button:disabled,.c-f textarea:disabled{opacity:.5}",
    ".c-e{color:var(--hfg);text-align:center;margin-top:20px}",
    ".c-bd{background:#d13438;color:#fff;border-radius:9px;padding:0 5px;font-size:10px;margin-left:3px}"
  ].join("\n");
  document.head.appendChild(css);
  var p = document.createElement("div");
  p.id = "cpane"; p.className = "cpane hidden";
  p.innerHTML = '<div class="c-h"><button type="button" id="tall">Chat tổng</button><button type="button" id="troom">Phòng chơi</button><span class="c-s"></span><span class="c-x" title="Hồ sơ của tôi" onclick="PROFILE.open()">👤</span><span class="c-x" id="cclose" title="Close">✕</span></div><div class="c-l" id="clist"></div><div class="c-f"><textarea id="cin" rows="2" maxlength="300" placeholder="Reply…"></textarea><button id="csend" type="button">Post</button></div>';
  document.body.appendChild(p);

  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function hm(t) { try { return new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function addMsg(m) {
    var row = el("div", "c-m"), av = el("div", "c-a", (m.n || "?").trim().charAt(0).toUpperCase());
    av.style.background = PAS[hash(m.n || "") % PAS.length];
    var b = el("div", "c-b"), h = el("div", "c-h2");
    h.appendChild(el("span", "c-n", m.n)); h.appendChild(el("span", "c-t", hm(m.at)));
    b.appendChild(h); b.appendChild(body(m.t));
    var pic = (window.AV || {})[m.n]; if (pic) { av.textContent = ""; av.style.background = "url(" + pic + ") center/cover"; }
    av.style.cursor = "pointer"; av.onclick = function () { PROFILE.card(m.n); };
    var rb = el("button", "", "↩"); rb.type = "button"; rb.title = "Trả lời"; rb.style.cssText = "margin-left:6px;cursor:pointer;background:none;border:0;color:var(--hfg)";
    rb.onclick = function () { window.REPLY = { n: m.n, t: m.t.replace(/^\[re:[^\]]*\] /, "").replace(/^\[.*\]$/, "ảnh/sticker").replace(/[\[\]|]/g, "").slice(0, 40) }; $("cin").placeholder = "Trả lời " + m.n + "…"; $("cin").focus(); };
    h.appendChild(rb);
    if (mentions(m.t)) row.style.background = "rgba(255,193,7,.2)";
    if (cur() === "all" && window.AUTH && AUTH.user() === "admin") h.appendChild(delBtn("Xóa", "Xóa tin nhắn này?", { del: m.at, n: m.n }));
    row.appendChild(av); row.appendChild(b); $("clist").appendChild(row);
  }
  function delBtn(label, ask, cmd) {
    var b = el("button", "", label); b.type = "button"; b.style.cssText = "margin-left:8px;cursor:pointer;font-size:11px;color:#d13438;background:none;border:0";
    b.onclick = function () { if (gws && gws.readyState === 1 && confirm(ask)) gws.send(JSON.stringify(cmd)); };
    return b;
  }
  function mentions(t) { var me = window.AUTH && AUTH.user(); return !!me && new RegExp("(^|\\s)@" + me.replace(/\./g, "\\.") + "(?![a-z0-9_-])", "i").test(t); }
  function body(t) {
    var re = /^\[re:([^|\]]*)\|([^\]]*)\] ([\s\S]*)$/.exec(t);
    if (re) { var w = el("div"), q = el("div", "", "↩ " + re[1] + ": " + re[2]); q.style.cssText = "border-left:3px solid var(--line);padding-left:6px;opacity:.7;font-size:11px"; w.appendChild(q); w.appendChild(body(re[3])); return w; }
    var img = /^\[img:(\/img\/[0-9a-f-]{36})\]$/.exec(t), st2 = /^\[sticker:(.{1,16})\]$/.exec(t);
    if (img) { var a = el("a"), i = el("img"); a.href = i.src = img[1]; a.target = "_blank"; i.alt = "Ảnh"; i.style.cssText = "max-width:100%;max-height:200px"; i.onload = scroll; a.appendChild(i); return a; }
    if (st2) { var s = el("div", "", st2[1]); s.style.cssText = "font-size:56px;line-height:1.2"; return s; }
    var an = /^\[anim:(.{1,16})\]$/.exec(t), stk = /^\[stk:(\/img\/[0-9a-f-]{36})\]$/.exec(t);
    if (an) { var m = el("div", "c-anim", an[1]); return m; }
    if (stk) { var g = el("img"); g.src = stk[1]; g.alt = "Sticker"; g.style.cssText = "max-width:120px;max-height:120px"; g.onload = scroll; return g; }
    var d = el("div", "c-x2");
    t.split(/(:[a-z0-9_]{2,20}:)/).forEach(function (part) {
      var e = lib.filter(function (x) { return x.t === "e" && ":" + x.name + ":" === part; })[0];
      if (!e) return d.appendChild(document.createTextNode(part));
      var i = el("img"); i.src = "/img/" + e.id; i.alt = i.title = part; i.style.cssText = "height:22px;vertical-align:middle"; d.appendChild(i);
    });
    return d;
  }
  function tools() {
    var bar = el("div"), tray = el("div"), file = el("input");
    bar.style.cssText = "display:flex;gap:4px;padding:6px 8px 0;border-top:1px solid var(--line)";
    tray.style.cssText = "display:none;flex-wrap:wrap;gap:2px;padding:6px 8px;max-height:130px;overflow:auto";
    file.type = "file"; file.accept = "image/*"; file.hidden = true;
    function btn(parent, label, fn, title) { var b = el("button", "", label); b.type = "button"; b.title = title || label; b.style.cssText = "cursor:pointer;background:none;border:0;font-size:20px;color:var(--fg)"; b.onclick = fn; parent.appendChild(b); }
    function pick(list, fn) {
      var key = list.join(); if (tray.dataset.k === key && tray.style.display !== "none") { tray.style.display = "none"; return; }
      tray.dataset.k = key; tray.textContent = ""; tray.style.display = "flex";
      list.forEach(function (x) { btn(tray, x, function () { fn(x); }); });
    }
    function send(x) { if (ready()) { st[cur()].send(x); tray.style.display = "none"; } }
    function type(x) { var c = $("cin"); if (!c.disabled && c.value.length + x.length <= 300) { c.value += x; c.focus(); } }
    function show(t) {
      tray.textContent = ""; tray.style.display = "flex"; tray.dataset.k = t;
      if (t === "e") "😀 😂 🤣 😊 😍 😘 😎 🤔 😅 😭 😡 😱 👍 👎 👏 🙏 💪 ❤️ 🔥 🎉".split(" ").forEach(function (x) { btn(tray, x, function () { type(x); }); });
      else "🐱 🐶 🐼 🦊 🦄 🎉 🔥 ❤️ 😂 🚀".split(" ").forEach(function (x) { btn(tray, x, function () { send("[anim:" + x + "]"); }); tray.lastChild.className = "c-mini"; });
      lib.filter(function (x) { return x.t === t; }).forEach(function (x) {
        btn(tray, "", function () { if (t === "e") type(":" + x.name + ":"); else send("[stk:/img/" + x.id + "]"); }, x.name || "Sticker");
        var i = el("img"); i.src = "/img/" + x.id; i.alt = x.name || "Sticker"; i.style.height = t === "e" ? "24px" : "56px"; tray.lastChild.appendChild(i);
        if (AUTH.user() === "admin" || AUTH.user() === x.u) btn(tray, "✕", function () { if (confirm("Xóa mục này?")) libCall("?id=" + x.id, { method: "DELETE" }).then(function () { show(t); }); }, "Xóa");
      });
      if (t === "s" || AUTH.user() === "admin") btn(tray, "➕", function () { add.dataset.t = t; add.click(); }, t === "s" ? "Thêm sticker" : "Thêm emoji");
    }
    function toggle(t) { if (tray.style.display !== "none" && tray.dataset.k === t) tray.style.display = "none"; else libCall().then(function () { show(t); }); }
    var add = el("input"); add.type = "file"; add.accept = "image/gif,image/webp,image/png,image/jpeg"; add.hidden = true; bar.appendChild(add);
    add.onchange = function () {
      var f = add.files[0], t = add.dataset.t; add.value = ""; if (!f) return;
      var name = t === "e" ? prompt("Tên emoji (chữ không dấu, ví dụ: meo_cuoi)") : ""; if (name === null) return;
      libCall("?t=" + t + "&n=" + encodeURIComponent(name), { method: "POST", body: f }).then(function () { show(t); });
    };
    btn(bar, "😀", function () { toggle("e"); }, "Emoji");
    btn(bar, "🏷️", function () { toggle("s"); }, "Sticker");
    btn(bar, "🖼️", function () { if (ready()) file.click(); }, "Gửi ảnh");
    file.onchange = function () {
      var f = file.files[0], k = cur(); file.value = ""; if (!f) return;
      PROFILE.upload(f, "c", 800).then(function (url) { if (st[k].ready && st[k].ready()) st[k].send("[img:" + url + "]"); }).catch(function (e) { alert(e.message); });
    };
    bar.appendChild(file);
    var foot = p.querySelector(".c-f"); foot.style.borderTop = "0"; p.insertBefore(bar, foot); p.insertBefore(tray, foot);
  }
  function libCall(q, opt) {
    opt = opt || {}; opt.headers = { Authorization: "Bearer " + AUTH.token() };
    return fetch("/api/lib" + (q || ""), opt).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) { alert(d.error || "Hãy đăng nhập lại"); throw new Error("lib"); }
      if (d.items) { lib = d.items; return; }
      return libCall();
    });
  }
  tools();
  $("tall").onclick = function () { tab = "all"; apply(); };
  $("troom").onclick = function () { tab = "room"; apply(); };
  css.textContent += "@keyframes cjump{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-10px) rotate(8deg) scale(1.12)}}.c-anim{font-size:56px;line-height:1.4;width:max-content;animation:cjump 1s ease-in-out infinite}.c-mini{animation:cjump 1s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.c-anim,.c-mini{animation:none}}";
  // Chat tổng: một phòng chung cho mọi người đã đăng nhập, tự kết nối lại
  var gws, who = "";
  setInterval(function () {
    var tk = window.AUTH ? AUTH.token() : "";
    if (gws && who !== tk) { gws.close(); gws = null; st.all.m = []; if (open && !boss) render(); }
    if (gws && gws.readyState < 2) { if (gws.readyState === 1) gws.send("ping"); return; }
    if (!tk) return;
    who = tk; libCall().catch(function () {});
    var w = gws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wsr/g/CHAT" + AUTH.q());
    CHAT.bind("all", function (x) { w.send(JSON.stringify({ text: x })); }, function () { return w.readyState === 1; });
    w.onopen = w.onclose = function () { CHAT.refresh(); };
    w.onmessage = function (e) { if (e.data === "pong" || gws !== w) return; var m = JSON.parse(e.data); if (m.t === "chat") CHAT.recv("all", m.m); else CHAT.hist("all", m.m); };
  }, 3000);
  function scroll() { var l = $("clist"); l.scrollTop = l.scrollHeight; }
  function ready() { var s = st[cur()]; return !!(s.send && s.ready && s.ready()); }
  function render() {
    var s = st[cur()], l = $("clist"), ok = ready();
    l.textContent = ""; $("tall").style.fontWeight = cur() === "all" ? "700" : "400"; $("troom").style.fontWeight = cur() === "all" ? "400" : "700"; $("troom").disabled = !inRoom;
    if (!ok) l.appendChild(el("div", "c-e", "Chưa có phiên kết nối"));
    else if (!s.m.length) l.appendChild(el("div", "c-e", "Chưa có bình luận"));
    if (ok && cur() === "all" && s.m.length && AUTH.user() === "admin") l.appendChild(delBtn("Xóa toàn bộ chat tổng", "Xóa toàn bộ tin nhắn chat tổng? Không thể khôi phục.", { clear: true }));
    s.m.forEach(addMsg);
    $("cin").disabled = $("csend").disabled = !ok; scroll();
  }
  function badge() {
    var n = st.all.u + (inRoom ? st[kind].u : 0), b = $("cbtn"); if (!b) return;
    b.innerHTML = "💬 Comments" + (n ? '<span class="c-bd">' + n + "</span>" : "");
  }
  function layout() {
    var f = $("fbar").getBoundingClientRect(), sb = document.querySelector(".sbar").getBoundingClientRect();
    p.style.top = f.bottom + "px"; p.style.bottom = Math.max(0, innerHeight - sb.top) + "px";
  }
  function apply() {
    var show = open && !boss;
    p.classList.toggle("hidden", !show); document.documentElement.classList.toggle("cdock", show);
    if (show) { st[cur()].u = 0; layout(); render(); }
    badge();
    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
  }
  function post() {
    var t = $("cin").value.trim(); if (!t || !ready()) return;
    st[cur()].send(t); $("cin").value = "";
  }
  $("csend").onclick = post;
  $("cclose").onclick = function () { open = false; apply(); };
  $("cin").addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); post(); }
    else if (e.key === "Escape") { e.preventDefault(); if (window.__boss) window.__boss(); }
  });
  window.addEventListener("resize", function () { if (open && !boss) layout(); });
  window.CHAT = {
    bind: function (k, fn, rd) { st[k].send = fn; st[k].ready = rd; },
    recv: function (k, m) {
      var s = st[k]; s.m.push(m); if (s.m.length > 80) s.m.shift();
      if (k === cur() && open && !boss) { var e = p.querySelector(".c-e"); if (e) render(); else { addMsg(m); scroll(); } }
      else { s.u++; badge(); }
    },
    hist: function (k, l) { st[k].m = (l || []).slice(); if (k === cur() && open && !boss) render(); },
    toggle: function () { open = !open; apply(); },
    refresh: function () { if (open && !boss) { layout(); render(); } },
    sheet: function (n) {
      boss = n === 3;
      inRoom = !!SHEETS[n]; if (inRoom) kind = SHEETS[n];
      apply();
    },
    open: function () { if (!open) { open = true; apply(); } }
  };
})();

// Trả lời, nhắc tên và âm báo
(function () {
  var bind = CHAT.bind, recv = CHAT.recv, ac;
  CHAT.bind = function (k, send, ready) {
    return bind.call(CHAT, k, function (x) {
      var r = window.REPLY;
      if (r && x.charAt(0) !== "[") { x = ("[re:" + r.n + "|" + r.t + "] " + x).slice(0, 300); window.REPLY = null; document.getElementById("cin").placeholder = ""; }
      return send(x);
    }, ready);
  };
  CHAT.recv = function (k, m) {
    var me = window.AUTH && AUTH.user();
    if (m && m.n !== me && localStorage.getItem("ss:mute") !== "1") try {
      ac = ac || new AudioContext(); var o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = String(m.t).toLowerCase().indexOf("@" + me) >= 0 ? 1100 : 600; g.gain.value = 0.05;
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.12);
    } catch (e) {}
    return recv.apply(CHAT, arguments);
  };
})();
