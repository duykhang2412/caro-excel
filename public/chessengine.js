// TỰ SINH từ src/chess.mjs bằng tools/gen-chess-engine.mjs. KHÔNG sửa tay.
(function () {
// Cờ vua (Sheet8): Durable Object ChessRoom, 2 người. Máy chủ kiểm tra mọi nước đi theo luật thật:
// nhập thành, bắt tốt qua đường, phong cấp, chiếu, chiếu hết, hết nước đi (hòa), thiếu quân (hòa).
// Chưa có: hòa do lặp thế cờ hoặc luật 50 nước.
// Bàn cờ: mảng 64 ký tự, ô 0 = a8 (góc trên trái), ô 63 = h1. Quân trắng viết HOA (PNBRQK), quân đen viết thường.

const N = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const K = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ROOK = [[-1, 0], [1, 0], [0, -1], [0, 1]], BIS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const col = (p) => (p === "." ? "" : p < "a" ? "w" : "b");
const inb = (y, x) => y >= 0 && y < 8 && x >= 0 && x < 8;
const START = "rnbqkbnr" + "pppppppp" + "........".repeat(4) + "PPPPPPPP" + "RNBQKBNR";

function attacked(b, sq, by) { // ô sq có đang bị phe `by` tấn công không
  const r = sq >> 3, c = sq & 7, w = by === "w", pr = r + (w ? 1 : -1);
  for (const dc of [-1, 1]) if (inb(pr, c + dc) && b[pr * 8 + c + dc] === (w ? "P" : "p")) return true;
  for (const [dr, dc] of N) if (inb(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === (w ? "N" : "n")) return true;
  for (const [dr, dc] of K) if (inb(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === (w ? "K" : "k")) return true;
  for (const [dirs, a, q] of [[ROOK, w ? "R" : "r", w ? "Q" : "q"], [BIS, w ? "B" : "b", w ? "Q" : "q"]]) {
    for (const [dr, dc] of dirs) {
      let y = r + dr, x = c + dc;
      while (inb(y, x)) { const p = b[y * 8 + x]; if (p !== ".") { if (p === a || p === q) return true; break; } y += dr; x += dc; }
    }
  }
  return false;
}

function pseudo(st, f) { // nước đi chưa lọc chiếu của quân ở ô f
  const b = st.b, p = b[f], me = col(p), r = f >> 3, c = f & 7, up = p.toLowerCase(), out = [];
  const add = (t, pr) => out.push(pr ? { f, t, p: pr } : { f, t });
  if (up === "p") {
    const d = me === "w" ? -1 : 1, start = me === "w" ? 6 : 1, last = me === "w" ? 0 : 7, r1 = r + d;
    const push = (t) => { if ((t >> 3) === last) for (const q of "qrbn") add(t, q); else add(t); };
    if (r1 >= 0 && r1 < 8) {
      if (b[r1 * 8 + c] === ".") { push(r1 * 8 + c); if (r === start && b[(r + 2 * d) * 8 + c] === ".") add((r + 2 * d) * 8 + c); }
      for (const dc of [-1, 1]) {
        const x = c + dc; if (x < 0 || x > 7) continue;
        const t = r1 * 8 + x;
        if ((b[t] !== "." && col(b[t]) !== me) || t === st.ep) push(t);
      }
    }
  } else if (up === "n" || up === "k") {
    for (const [dr, dc] of up === "n" ? N : K) {
      const y = r + dr, x = c + dc; if (!inb(y, x)) continue;
      const t = y * 8 + x; if (b[t] === "." || col(b[t]) !== me) add(t);
    }
    if (up === "k") {
      const home = me === "w" ? 60 : 4, en = me === "w" ? "b" : "w", rk = me === "w" ? "R" : "r";
      if (f === home) {
        if (st.castle.includes(me === "w" ? "K" : "k") && b[home + 1] === "." && b[home + 2] === "." && b[home + 3] === rk &&
          !attacked(b, home, en) && !attacked(b, home + 1, en) && !attacked(b, home + 2, en)) add(home + 2);
        if (st.castle.includes(me === "w" ? "Q" : "q") && b[home - 1] === "." && b[home - 2] === "." && b[home - 3] === "." && b[home - 4] === rk &&
          !attacked(b, home, en) && !attacked(b, home - 1, en) && !attacked(b, home - 2, en)) add(home - 2);
      }
    }
  } else {
    for (const [dr, dc] of up === "r" ? ROOK : up === "b" ? BIS : ROOK.concat(BIS)) {
      let y = r + dr, x = c + dc;
      while (inb(y, x)) { const t = y * 8 + x; if (b[t] === ".") add(t); else { if (col(b[t]) !== me) add(t); break; } y += dr; x += dc; }
    }
  }
  return out;
}

function apply(st, m) {
  const b = st.b.slice(), p = b[m.f], me = col(p), up = p.toLowerCase(), cap = b[m.t];
  let castle = st.castle, ep = -1;
  b[m.t] = p; b[m.f] = ".";
  if (up === "p") {
    if (m.t === st.ep && cap === ".") b[(m.f >> 3) * 8 + (m.t & 7)] = "."; // bắt tốt qua đường
    if (Math.abs(m.t - m.f) === 16) ep = (m.f + m.t) / 2;
    if (m.p) b[m.t] = me === "w" ? m.p.toUpperCase() : m.p;
  }
  if (up === "k") {
    if (m.t - m.f === 2) { b[m.f + 1] = b[m.f + 3]; b[m.f + 3] = "."; }
    else if (m.f - m.t === 2) { b[m.f - 1] = b[m.f - 4]; b[m.f - 4] = "."; }
    castle = castle.replace(me === "w" ? /[KQ]/g : /[kq]/g, "");
  }
  for (const [sq, ch] of [[63, "K"], [56, "Q"], [7, "k"], [0, "q"]]) if (m.f === sq || m.t === sq) castle = castle.replace(ch, "");
  return { b, turn: me === "w" ? "b" : "w", castle, ep };
}

function legal(st) { // mọi nước đi hợp lệ của bên đang đến lượt
  const me = st.turn, en = me === "w" ? "b" : "w", out = [];
  for (let f = 0; f < 64; f++) {
    const p = st.b[f]; if (p === "." || col(p) !== me) continue;
    for (const m of pseudo(st, f)) {
      const n = apply(st, m);
      if (!attacked(n.b, n.b.indexOf(me === "w" ? "K" : "k"), en)) out.push(m);
    }
  }
  return out;
}
const inCheck = (st) => attacked(st.b, st.b.indexOf(st.turn === "w" ? "K" : "k"), st.turn === "w" ? "b" : "w");
function thin(b) { // thiếu quân để chiếu hết: chỉ còn vua, hoặc vua + 1 tượng/mã
  const rest = b.filter((p) => p !== "." && p.toLowerCase() !== "k");
  return rest.length === 0 || (rest.length === 1 && "bn".includes(rest[0].toLowerCase()));
}


window.CHESSENG = { legal: legal, apply: apply, inCheck: inCheck, thin: thin, START: START };
})();
