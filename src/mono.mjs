// Luật cờ tỉ phú (chạy trên máy chủ). Hàm thuần: act(g, playerIndex, message) -> "" nếu hợp lệ.
const DATA = `Xuất phát|go
Chợ nổi Cái Răng|p|60|1|2,10,30,90,160,250|50
Khí vận|chest
Địa đạo Củ Chi|p|60|1|4,20,60,180,320,450|50
Vé tham quan|tax|200
Sân bay Nội Bài|rr|200
Mũi Né|p|100|2|6,30,90,270,400,550|50
Cơ hội|chance
Núi Bà Đen|p|100|2|6,30,90,270,400,550|50
Côn Đảo|p|120|2|8,40,100,300,450,600|50
Nhà tù|jail
Chùa Hương|p|140|3|10,50,150,450,625,750|100
Cáp treo|util|150
Mù Cang Chải|p|140|3|10,50,150,450,625,750|100
Hồ Ba Bể|p|160|3|12,60,180,500,700,900|100
Sân bay Tân Sơn Nhất|rr|200
Ngũ Hành Sơn|p|180|4|14,70,200,550,750,950|100
Khí vận|chest
Đèo Hải Vân|p|180|4|14,70,200,550,750,950|100
Thánh địa Mỹ Sơn|p|200|4|16,80,220,600,800,1000|100
Khu nghỉ dưỡng|park
Tràng An|p|220|5|18,90,250,700,875,1050|150
Cơ hội|chance
Phong Nha|p|220|5|18,90,250,700,875,1050|150
Fansipan|p|240|5|20,100,300,750,925,1100|150
Sân bay Đà Nẵng|rr|200
Cầu Vàng Bà Nà|p|260|6|22,110,330,800,975,1150|150
Phú Quốc|p|260|6|22,110,330,800,975,1150|150
Du thuyền|util|150
Đà Lạt|p|280|6|24,120,360,850,1025,1200|150
Vào tù|gojail
Phố cổ Hội An|p|300|7|26,130,390,900,1100,1275|200
Hang Sơn Đoòng|p|300|7|26,130,390,900,1100,1275|200
Khí vận|chest
Sa Pa|p|320|7|28,150,450,1000,1200,1400|200
Sân bay Cam Ranh|rr|200
Cơ hội|chance
Cố đô Huế|p|350|8|35,175,500,1100,1300,1500|200
Phí dịch vụ|tax|100
Vịnh Hạ Long|p|400|8|50,200,600,1400,1700,2000|200`;
export const SQ = DATA.split("\n").map(l => { const a = l.split("|"); return { n: a[0], t: a[1], pr: +a[2] || 0, gr: +a[3] || 0, rent: a[4] ? a[4].split(",").map(Number) : [], hc: +a[5] || 0 }; });

// Cơ hội: di chuyển, may rủi, đảo lộn vị trí
export const CH = [
  ["Chuyến bay giờ chót! Bay thẳng tới Xuất phát, nhận 200", "goto", 0],
  ["Tour khám phá: đi tới một điểm du lịch ngẫu nhiên", "randgoto"],
  ["Xe buýt du lịch: tiến thêm 1–6 ô ngẫu nhiên", "adv"],
  ["Ngắm bình minh ở Vịnh Hạ Long (qua Xuất phát nhận 200)", "goto", 39],
  ["Nghỉ dưỡng ở Phú Quốc", "goto", 27],
  ["Săn mây ở Đà Lạt", "goto", 29],
  ["Tiến tới sân bay gần nhất (trả gấp đôi nếu có chủ)", "nearRR"],
  ["Tiến tới dịch vụ du lịch gần nhất", "nearU"],
  ["Phiếu ra tù miễn phí", "gojf"],
  ["Lạc đường, lùi 3 ô", "back3"],
  ["Xả rác ở di tích: vào nhà tù", "jail"],
  ["Gặp may! Được đổ thêm một lượt nữa", "again"],
  ["Kẹt xe giờ cao điểm: mất lượt kế tiếp", "skip"],
  ["Có thẻ VIP: miễn tiền thuê lần tới", "shield"],
  ["Săn vé rẻ, tung đồng xu: ngửa +150, sấp −100", "coin", 150, 100],
  ["Mua vé số may mắn: đổ 6 trúng 400, đổ 1–2 mất 30", "lotto"],
  ["Cổ phiếu du lịch tăng giá: +10% tiền mặt", "pct", 10],
  ["Giá dịch vụ tăng đột biến: −10% tiền mặt", "pct", -10],
  ["Hoán đổi vị trí với một người chơi ngẫu nhiên", "swap"],
  ["Quỹ từ thiện: người giàu nhất chuyển 100 cho người nghèo nhất", "robin", 100],
  ["Trúng thưởng: nhận một địa điểm chưa có chủ ngẫu nhiên", "freeprop"],
  ["Bán đặc sản địa phương: nhận 30–200 ngẫu nhiên", "gainr", 30, 200],
  ["Hỏng xe giữa đường: trả 20–150 ngẫu nhiên", "payr", 20, 150],
  ["Làm chủ tịch hội du lịch: đãi mỗi người 40", "eachpay", 40],
  ["Chuyến đi may mắn: nhận 20 × tổng xúc xắc", "mulsum", 20],
  ["Bão tố miền Trung: tất cả người chơi nộp 60", "allpay", 60],
  ["Sửa chữa nhà sau mưa bão: 25/nhà, 100/khách sạn", "repair", 25, 100],
];
// Khí vận: biến cố, vận may, tiền bạc
export const CC = [
  ["Clip viral về Việt Nam, nhận 150", "gain", 150],
  ["Ngân hàng nhầm có lợi, nhận 200", "gain", 200],
  ["Thừa kế một khu vườn, nhận 100", "gain", 100],
  ["Bán cổ phiếu, nhận 50", "gain", 50],
  ["Hoàn thuế, nhận 20", "gain", 20],
  ["Phí bác sĩ, trả 50", "pay", 50],
  ["Viện phí, trả 100", "pay", 100],
  ["Học phí, trả 50", "pay", 50],
  ["Phiếu ra tù miễn phí", "gojf"],
  ["Đi vào khu vực cấm: vào nhà tù", "jail"],
  ["Sinh nhật: mỗi người tặng 20", "eachget", 20],
  ["Đám cưới: mỗi người mừng 50", "eachget", 50],
  ["Trúng quà tặng: nhận 20–300 ngẫu nhiên", "gainr", 20, 300],
  ["Chi phí phát sinh: trả 30–250 ngẫu nhiên", "payr", 30, 250],
  ["Đặt cược đua thuyền: ngửa +250, sấp −120", "coin", 250, 120],
  ["Mua vé số may mắn: đổ 6 trúng 400, đổ 1–2 mất 30", "lotto"],
  ["Khoản đầu tư sinh lời: +15% tiền mặt", "pct", 15],
  ["Thuế đột xuất: −15% tiền mặt", "pct", -15],
  ["Có thẻ VIP: miễn tiền thuê lần tới", "shield"],
  ["Ốm nhẹ, nghỉ một lượt", "skip"],
  ["Gặp may! Được đổ thêm một lượt nữa", "again"],
  ["Trúng thưởng: nhận một địa điểm chưa có chủ ngẫu nhiên", "freeprop"],
  ["Hoán đổi vị trí với một người chơi ngẫu nhiên", "swap"],
  ["Quỹ từ thiện: người giàu nhất chuyển 100 cho người nghèo nhất", "robin", 100],
  ["Lũ lụt: tất cả người chơi nộp 40", "allpay", 40],
  ["Phần thưởng nhà du lịch: nhận 10 × tổng xúc xắc", "mulsum", 10],
  ["Trúng vé du lịch tới một điểm bất kỳ", "randgoto"],
  ["Sửa đường vào khu du lịch: 40/nhà, 115/khách sạn", "repair", 40, 115],
];

const R = () => 1 + Math.floor(Math.random() * 6);
const shuf = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const L = (g, s) => { g.log.push(s); if (g.log.length > 40) g.log.shift(); };

export function newGame() {
  return { rc: 0, started: false, pl: [], cur: 0, phase: "lobby", dice: [0, 0], dbl: 0, again: false, own: {}, hs: {}, log: [], winner: -1, dc: shuf(CH.length), dh: shuf(CC.length), ic: 0, ih: 0 };
}
export function addPlayer(g, tok, n) {
  if (g.started || g.pl.length >= 4) return -1;
  g.pl.push({ n, tok, m: 1500, p: 0, jail: false, jt: 0, g: 0, out: false, skip: false, sh: false });
  return g.pl.length - 1;
}
export function pub(g, on) {
  return { rc: g.rc, started: g.started, cur: g.cur, phase: g.phase, dice: g.dice, own: g.own, hs: g.hs, winner: g.winner, log: g.log.slice(-12),
    pl: g.pl.map((p, k) => ({ n: p.n, m: p.m, p: p.p, jail: p.jail, g: p.g, out: p.out, sh: p.sh, skip: p.skip, on: !!(on && on[k]) })) };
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
function next(g) {
  for (;;) {
    do { g.cur = (g.cur + 1) % g.pl.length; } while (g.pl[g.cur].out);
    const p = g.pl[g.cur];
    if (p.skip) { p.skip = false; L(g, `${p.n}: bị mất lượt`); continue; }
    break;
  }
  g.dbl = 0; g.again = false; g.phase = "roll";
}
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
    } else if (o !== i) { if (p.sh) { p.sh = false; L(g, `${p.n}: miễn tiền thuê ${s.n} (thẻ VIP)`); } else pay(g, i, o, rx ? rx(g, p.p) : rentOf(g, p.p, sum), "thuê " + s.n); }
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
  else if (T === "gainr") { const a = c[2] + Math.floor(Math.random() * (c[3] - c[2] + 1)); p.m += a; L(g, `${p.n}: +${a}`); }
  else if (T === "payr") pay(g, i, -1, c[2] + Math.floor(Math.random() * (c[3] - c[2] + 1)), "chi phí");
  else if (T === "coin") { if (Math.random() < 0.5) { p.m += c[2]; L(g, `${p.n}: ngửa, +${c[2]}`); } else pay(g, i, -1, c[3], "sấp"); }
  else if (T === "lotto") { const d = R(); if (d === 6) { p.m += 400; L(g, `${p.n}: trúng số! +400`); } else if (d <= 2) pay(g, i, -1, 30, "vé trượt"); else L(g, `${p.n}: không trúng`); }
  else if (T === "pct") { const a = Math.floor(p.m * Math.abs(c[2]) / 100); if (c[2] > 0) { p.m += a; L(g, `${p.n}: +${a}`); } else if (a) pay(g, i, -1, a, "biến động"); }
  else if (T === "mulsum") { p.m += c[2] * sum; L(g, `${p.n}: +${c[2] * sum}`); }
  else if (T === "allpay") { for (let j = 0; j < g.pl.length; j++) if (!g.pl[j].out) pay(g, j, -1, c[2], "thiên tai"); }
  else if (T === "again") g.again = true;
  else if (T === "skip") p.skip = true;
  else if (T === "shield") p.sh = true;
  else if (T === "freeprop") { const f = SQ.map((q, k) => ((q.t === "p" || q.t === "rr" || q.t === "util") && g.own[k] === undefined ? k : -1)).filter(k => k >= 0); if (f.length) { const k = f[Math.floor(Math.random() * f.length)]; g.own[k] = i; L(g, `${p.n}: nhận ${SQ[k].n}`); } }
  else if (T === "swap") { const o = g.pl.map((q, j) => j).filter(j => j !== i && !g.pl[j].out && !g.pl[j].jail); if (o.length) { const q = g.pl[o[Math.floor(Math.random() * o.length)]]; [p.p, q.p] = [q.p, p.p]; L(g, `${p.n} ⇄ ${q.n}: đổi vị trí`); } }
  else if (T === "robin") { const al = g.pl.map((q, j) => j).filter(j => !g.pl[j].out); const rich = al.reduce((a, j) => (g.pl[j].m > g.pl[a].m ? j : a), al[0]), poor = al.reduce((a, j) => (g.pl[j].m < g.pl[a].m ? j : a), al[0]); if (rich !== poor) pay(g, rich, poor, c[2], "quỹ từ thiện"); }
  else if (T === "randgoto") { const f = SQ.map((q, k) => (q.t === "p" && k !== p.p ? k : -1)).filter(k => k >= 0); mv(g, i, f[Math.floor(Math.random() * f.length)], true); return land(g, i, sum); }
  else if (T === "adv") { mv(g, i, (p.p + R()) % 40, true); return land(g, i, sum); }
  finish(g);
}

export function act(g, i, m) {
  const p = g.pl[i], t = m.t;
  if (!p || p.out) return "x";
  if (t === "start") { if (i !== 0 || g.started || g.pl.length < 2) return "x"; g.started = true; g.phase = "roll"; g.cur = 0; L(g, `Bắt đầu phiên (${g.pl.length} người)`); return ""; }
  if (!g.started || g.winner >= 0 || g.cur !== i) return "x";
  if (t === "roll" && g.phase === "roll") {
    const a = R(), b = R(), sum = a + b, d = a === b;
    g.dice = [a, b]; g.rc++; L(g, `${p.n}: đổ ${a}+${b}=${sum}`);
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
