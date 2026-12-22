// Ghi kết quả ván online vào bảng xếp hạng chung (Accounts /result). Chỉ tính tài khoản đã đăng ký; lỗi ghi điểm không làm hỏng ván chơi.
// rows: [{ u: tên tài khoản, r: "w" (thắng) | "l" (thua) | "d" (hòa) }]. Ván mà các bên là cùng một tài khoản thì không tính.
export async function report(env, g, rows) {
  const list = rows.filter((x) => x && x.u);
  if (list.length < 2 || new Set(list.map((x) => x.u)).size < 2) return;
  try { await env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main")).fetch("https://accounts/result", { method: "POST", body: JSON.stringify({ g, rows: list }) }); } catch {}
}
