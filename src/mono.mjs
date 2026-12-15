// Luật cờ tỉ phú (chạy trên máy chủ). Hàm thuần: act(g, playerIndex, message) -> "" nếu hợp lệ.
const DATA = `Xuất phát|go
Cà Mau|p|60|1|2,10,30,90,160,250|50
Khí vận|chest
Bạc Liêu|p|60|1|4,20,60,180,320,450|50
Thuế thu nhập|tax|200
Ga Sài Gòn|rr|200
Vũng Tàu|p|100|2|6,30,90,270,400,550|50
Cơ hội|chance
Phan Thiết|p|100|2|6,30,90,270,400,550|50
Nha Trang|p|120|2|8,40,100,300,450,600|50
Nhà tù|jail
Đà Lạt|p|140|3|10,50,150,450,625,750|100
Điện lực|util|150
Buôn Ma Thuột|p|140|3|10,50,150,450,625,750|100
Pleiku|p|160|3|12,60,180,500,700,900|100
Ga Đà Nẵng|rr|200
Huế|p|180|4|14,70,200,550,750,950|100
Khí vận|chest
Đà Nẵng|p|180|4|14,70,200,550,750,950|100
Hội An|p|200|4|16,80,220,600,800,1000|100
Bãi đỗ xe|park
Hải Phòng|p|220|5|18,90,250,700,875,1050|150
Cơ hội|chance
Hạ Long|p|220|5|18,90,250,700,875,1050|150
Thanh Hóa|p|240|5|20,100,300,750,925,1100|150
Ga Hà Nội|rr|200
Cần Thơ|p|260|6|22,110,330,800,975,1150|150
Mỹ Tho|p|260|6|22,110,330,800,975,1150|150
Cấp nước|util|150
Long Xuyên|p|280|6|24,120,360,850,1025,1200|150
Vào tù|gojail
Quảng Ninh|p|300|7|26,130,390,900,1100,1275|200
Nam Định|p|300|7|26,130,390,900,1100,1275|200
Khí vận|chest
Hải Dương|p|320|7|28,150,450,1000,1200,1400|200
Ga Huế|rr|200
Cơ hội|chance
TP.HCM|p|350|8|35,175,500,1100,1300,1500|200
Thuế đặc biệt|tax|100
Hà Nội|p|400|8|50,200,600,1400,1700,2000|200`;
export const SQ = DATA.split("\n").map(l => { const a = l.split("|"); return { n: a[0], t: a[1], pr: +a[2] || 0, gr: +a[3] || 0, rent: a[4] ? a[4].split(",").map(Number) : [], hc: +a[5] || 0 }; });

// Cơ hội (chance)
const CH = [
  ["Tiến tới Xuất phát, nhận 200", "goto", 0], ["Tiến tới Thanh Hóa", "goto", 24], ["Tiến tới Đà Lạt", "goto", 11],
  ["Tiến tới Hà Nội", "goto", 39], ["Tiến tới Ga Sài Gòn", "goto", 5], ["Tiến tới ga gần nhất (trả gấp đôi)", "nearRR"],
  ["Tiến tới công ty tiện ích gần nhất", "nearU"], ["Nhận cổ tức 50", "gain", 50], ["Phiếu ra tù miễn phí", "gojf"],
  ["Lùi 3 ô", "back3"], ["Vào tù", "jail"], ["Sửa chữa nhà: 25/nhà, 100/khách sạn", "repair", 25, 100],
  ["Nộp phạt vi phạm 15", "pay", 15], ["Được bầu làm chủ tịch: trả mỗi người 50", "eachpay", 50], ["Khoản vay đến hạn, nhận 150", "gain", 150],
];
// Khí vận (community chest)
const CC = [
  ["Ngân hàng nhầm có lợi, nhận 200", "gain", 200], ["Phí bác sĩ, trả 50", "pay", 50], ["Bán cổ phiếu, nhận 50", "gain", 50],
  ["Phiếu ra tù miễn phí", "gojf"], ["Vào tù", "jail"], ["Quỹ nghỉ lễ, nhận 100", "gain", 100], ["Hoàn thuế, nhận 20", "gain", 20],
  ["Sinh nhật: mỗi người tặng 10", "eachget", 10], ["Bảo hiểm đáo hạn, nhận 100", "gain", 100], ["Viện phí, trả 100", "pay", 100],
  ["Học phí, trả 50", "pay", 50], ["Phí tư vấn, nhận 25", "gain", 25], ["Sửa đường: 40/nhà, 115/khách sạn", "repair", 40, 115],
  ["Giải nhì thi sắc đẹp, nhận 10", "gain", 10], ["Thừa kế 100", "gain", 100],
];

const R = () => 1 + Math.floor(Math.random() * 6);
const shuf = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const L = (g, s) => { g.log.push(s); if (g.log.length > 40) g.log.shift(); };

export function newGame() {
  return { started: false, pl: [], cur: 0, phase: "lobby", dice: [0, 0], dbl: 0, again: false, own: {}, hs: {}, log: [], winner: -1, dc: shuf(CH.length), dh: shuf(CC.length), ic: 0, ih: 0 };
}
export function addPlayer(g, tok, n) {
  if (g.started || g.pl.length >= 4) return -1;
  g.pl.push({ n, tok, m: 1500, p: 0, jail: false, jt: 0, g: 0, out: false });
  return g.pl.length - 1;
}
export function pub(g, on) {
  return { started: g.started, cur: g.cur, phase: g.phase, dice: g.dice, own: g.own, hs: g.hs, winner: g.winner, log: g.log.slice(-12),
    pl: g.pl.map((p, k) => ({ n: p.n, m: p.m, p: p.p, jail: p.jail, g: p.g, out: p.out, on: !!(on && on[k]) })) };
}

const grp = gr => SQ.map((s, i) => (s.gr === gr && s.t === "p" ? i : -1)).filter(i => i >= 0);
const owns = (g, i, gr) => grp(gr).every(k => g.own[k] === i);
const cnt = (g, i, t) => SQ.reduce((a, s, k) => a + (s.t === t && g.own[k] === i ? 1 : 0), 0);
function rentOf(g, pos, sum) {
  const s = SQ[pos], o = g.own[pos];
  if (s.t === "p") { const h = g.hs[pos] || 0; return h ? s.rent[h] : s.rent[0] * (owns(g, o, s.gr) ? 2 : 1); }
  if (s.t === "rr") return 25 * 2 ** (cnt(g, o, "rr") - 1);
  return (cnt(g, o, "util") > 1 ? 10 : 4) * sum;
}
function pay(g, i, to, amt, why) {
  const p = g.pl[i];
  if (p.m >= amt) { p.m -= amt; if (to >= 0) g.pl[to].m += amt; L(g, `${p.n}: -${amt} (${why})`); return true; }
  L(g, `${p.n}: không đủ số dư (${why}: ${amt}) → thanh lý`);
  if (to >= 0) { g.pl[to].m += p.m; g.pl[to].g += p.g; }
  p.m = 0; p.g = 0; p.out = true;
  for (const k of Object.keys(g.own)) if (g.own[k] === i) { if (to >= 0) g.own[k] = to; else delete g.own[k]; delete g.hs[k]; }
  return false;
}
function next(g) { do { g.cur = (g.cur + 1) % g.pl.length; } while (g.pl[g.cur].out); g.dbl = 0; g.again = false; g.phase = "roll"; }
function finish(g) {
  const a = g.pl.filter(p => !p.out);
  if (a.length === 1) { g.winner = g.pl.indexOf(a[0]); g.phase = "over"; L(g, `${a[0].n}: hoàn tất – còn lại duy nhất`); return; }
  const p = g.pl[g.cur];
  if (p.out) { next(g); return; }
  g.phase = g.again && !p.jail ? "roll" : "end";
}
function jail(g, i) { const p = g.pl[i]; p.p = 10; p.jail = true; p.jt = 0; g.again = false; L(g, `${p.n}: vào nhà tù`); }
function mv(g, i, to, collect) { const p = g.pl[i]; if (collect && to < p.p) { p.m += 200; L(g, `${p.n}: +200 (xuất phát)`); } p.p = to; }

function land(g, i, sum, rx) {
  const p = g.pl[i], s = SQ[p.p];
  if (s.t === "p" || s.t === "rr" || s.t === "util") {
    const o = g.own[p.p];
    if (o === undefined) {
      if (p.m >= s.pr) { g.phase = "buy"; L(g, `${p.n}: tại ${s.n} (giá ${s.pr})`); return; }
      L(g, `${p.n}: tại ${s.n} – không đủ tiền mua`);
    } else if (o !== i) pay(g, i, o, rx ? rx(g, p.p) : rentOf(g, p.p, sum), "thuê " + s.n);
  } else if (s.t === "tax") pay(g, i, -1, s.pr, s.n);
  else if (s.t === "gojail") jail(g, i);
  else if (s.t === "chance" || s.t === "chest") return card(g, i, s.t, sum);
  finish(g);
}
function card(g, i, t, sum) {
  const ch = t === "chance", deck = ch ? CH : CC, ord = ch ? g.dc : g.dh, k = ch ? "ic" : "ih";
  const c = deck[ord[g[k]++ % ord.length]], p = g.pl[i], T = c[1];
  L(g, `${p.n}: ${ch ? "Cơ hội" : "Khí vận"} – ${c[0]}`);
  if (T === "gain") p.m += c[2];
  else if (T === "pay") pay(g, i, -1, c[2], "phạt");
  else if (T === "gojf") p.g++;
  else if (T === "jail") jail(g, i);
  else if (T === "back3") { p.p = (p.p + 37) % 40; return land(g, i, sum); }
  else if (T === "goto") { mv(g, i, c[2], true); return land(g, i, sum); }
  else if (T === "nearRR" || T === "nearU") {
    const rr = T === "nearRR"; let q = p.p; do { q = (q + 1) % 40; } while (SQ[q].t !== (rr ? "rr" : "util"));
    mv(g, i, q, true);
    return land(g, i, sum, rr ? (g2, pos) => rentOf(g2, pos, sum) * 2 : () => 10 * sum);
  }
  else if (T === "eachpay") { for (let j = 0; j < g.pl.length && !p.out; j++) if (j !== i && !g.pl[j].out) pay(g, i, j, c[2], "chi " + g.pl[j].n); }
  else if (T === "eachget") { for (let j = 0; j < g.pl.length; j++) if (j !== i && !g.pl[j].out) pay(g, j, i, c[2], "tặng " + p.n); }
  else if (T === "repair") { let a = 0; for (const q of Object.keys(g.own)) if (g.own[q] === i) { const h = g.hs[q] || 0; a += h === 5 ? c[3] : h * c[2]; } if (a) pay(g, i, -1, a, "sửa chữa"); }
  finish(g);
}

export function act(g, i, m) {
  const p = g.pl[i], t = m.t;
  if (!p || p.out) return "x";
  if (t === "start") { if (i !== 0 || g.started || g.pl.length < 2) return "x"; g.started = true; g.phase = "roll"; g.cur = 0; L(g, `Bắt đầu phiên (${g.pl.length} người)`); return ""; }
  if (!g.started || g.winner >= 0 || g.cur !== i) return "x";
  if (t === "roll" && g.phase === "roll") {
    const a = R(), b = R(), sum = a + b, d = a === b;
    g.dice = [a, b]; L(g, `${p.n}: số liệu ${a}+${b}=${sum}`);
    if (p.jail) {
      g.again = false;
      if (d) { p.jail = false; p.jt = 0; L(g, `${p.n}: ra khỏi nhà tù`); mv(g, i, (p.p + sum) % 40, true); land(g, i, sum); }
      else if (++p.jt >= 3) {
        if (!pay(g, i, -1, 50, "phí ra tù")) { finish(g); return ""; }
        p.jail = false; p.jt = 0; mv(g, i, (p.p + sum) % 40, true); land(g, i, sum);
      } else g.phase = "end";
      return "";
    }
    if (d) { if (++g.dbl >= 3) { jail(g, i); g.phase = "end"; return ""; } } else g.dbl = 0;
    g.again = d; mv(g, i, (p.p + sum) % 40, true); land(g, i, sum);
    return "";
  }
  if (t === "buy" && g.phase === "buy") {
    const s = SQ[p.p]; if (p.m < s.pr) return "x";
    p.m -= s.pr; g.own[p.p] = i; L(g, `${p.n}: mua ${s.n} (-${s.pr})`); finish(g); return "";
  }
  if (t === "skip" && g.phase === "buy") { finish(g); return ""; }
  if (t === "end" && g.phase === "end") { next(g); return ""; }
  if (t === "build" && (g.phase === "end" || g.phase === "roll")) {
    const k = m.p | 0, s = SQ[k];
    if (!s || s.t !== "p" || g.own[k] !== i || !owns(g, i, s.gr)) return "x";
    const h = g.hs[k] || 0;
    if (h >= 5 || p.m < s.hc || grp(s.gr).some(q => (g.hs[q] || 0) < h)) return "x";
    p.m -= s.hc; g.hs[k] = h + 1; L(g, `${p.n}: đầu tư ${s.n} (-${s.hc})`); return "";
  }
  if (t === "jailpay" && g.phase === "roll" && p.jail && p.m >= 50) { p.m -= 50; p.jail = false; p.jt = 0; L(g, `${p.n}: nộp 50 ra tù`); return ""; }
  if (t === "jailcard" && g.phase === "roll" && p.jail && p.g > 0) { p.g--; p.jail = false; p.jt = 0; L(g, `${p.n}: dùng phiếu ra tù`); return ""; }
  return "x";
}
