// Tin tức cho Sheet3: lấy tiêu đề + liên kết từ RSS các báo (chỉ tiêu đề, không chép nội dung),
// cache 10 phút trên edge. Nếu không lấy được nguồn nào thì dùng danh sách dự phòng đổi theo ngày.
const FEEDS = [
  ["Tin mới", "VnExpress", "https://vnexpress.net/rss/tin-moi-nhat.rss"],
  ["Kinh doanh", "VnExpress", "https://vnexpress.net/rss/kinh-doanh.rss"],
  ["Thể thao", "VnExpress", "https://vnexpress.net/rss/the-thao.rss"],
  ["Sức khỏe", "VnExpress", "https://vnexpress.net/rss/suc-khoe.rss"],
  ["Tin mới", "Tuổi Trẻ", "https://tuoitre.vn/rss/tin-moi-nhat.rss"],
  ["Tin mới", "Thanh Niên", "https://thanhnien.vn/rss/home.rss"],
];
const MAX_ITEMS = 60;

function decode(s) {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}
function tag(x, name) { const m = x.match(new RegExp("<" + name + "[^>]*>([\\s\\S]*?)</" + name + ">", "i")); return m ? decode(m[1]) : ""; }

export function parseRss(xml, cat, src) {
  const out = [];
  for (const m of xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)) {
    const t = tag(m[1], "title"), l = tag(m[1], "link"), d = Date.parse(tag(m[1], "pubDate"));
    if (!t || !/^https?:\/\//i.test(l)) continue;
    out.push({ t: t.slice(0, 220), s: src, c: cat, l, ts: Number.isFinite(d) ? d : 0 });
  }
  return out;
}

async function one([cat, src, url]) {
  const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; CaroExcelNews/1.0)", accept: "application/rss+xml,text/xml,*/*" }, signal: AbortSignal.timeout(4500), cf: { cacheTtl: 300 } });
  if (!r.ok) throw new Error(String(r.status));
  return parseRss(await r.text(), cat, src);
}

// Danh sách dự phòng (khi mất mạng): đổi nội dung theo ngày để bảng không đứng yên.
const POOL = ["Giá xăng dầu trong nước điều chỉnh theo chu kỳ mới", "Tỷ giá trung tâm được niêm yết lại đầu phiên", "Chỉ số chứng khoán biến động nhẹ trong phiên giao dịch", "Dự báo thời tiết: nhiều khu vực có mưa rải rác", "Nhiều doanh nghiệp rà soát tồn kho trước kỳ kiểm kê", "Chi phí vận tải biển giữ mức ổn định trong tuần", "Giá vàng trong nước đi ngang so với phiên trước", "Hà Nội và TP.HCM tăng cường kiểm soát chất lượng không khí", "Xuất khẩu nông sản: nhiều mặt hàng tăng trưởng khả quan", "Cập nhật chính sách thuế dành cho hộ kinh doanh", "Lịch thi đấu các giải bóng đá cuối tuần", "Công nghệ: các mẫu điện thoại mới sắp ra mắt", "Giáo dục: lịch tuyển sinh và các mốc thời gian cần lưu ý", "Sức khỏe: lời khuyên phòng bệnh khi thời tiết thay đổi", "Du lịch: nhiều tour giá tốt dịp cuối năm", "Giao thông: khuyến cáo tránh các tuyến đường đang thi công", "Thị trường lao động: nhu cầu tuyển dụng theo ngành", "Bất động sản: nguồn cung mới tập trung ở vùng ven", "Năng lượng tái tạo: nhiều dự án điện mặt trời hoàn thành", "Thương mại điện tử: doanh số tăng mạnh vào khung giờ vàng"];
const CATS = ["Kinh tế", "Thời sự", "Thị trường", "Thời tiết", "Doanh nghiệp", "Logistics", "Tài chính", "Xã hội"];
function fallback(now) {
  const d = new Date(now), day = Math.floor(now / 86400000), out = [];
  for (let i = 0; i < 40; i++) out.push({ t: POOL[(day * 7 + i * 3) % POOL.length] + (i >= POOL.length ? " (" + (i + 1) + ")" : ""), s: "Tổng hợp", c: CATS[(day + i) % CATS.length], l: "", ts: now - i * 11 * 60000 });
  return out;
}

export async function loadNews(now = Date.now()) {
  const res = await Promise.allSettled(FEEDS.map(one));
  const lists = res.filter(r => r.status === "fulfilled").map(r => r.value);
  const seen = new Set(), all = [];
  for (const it of lists.flat().sort((a, b) => b.ts - a.ts)) { if (seen.has(it.l)) continue; seen.add(it.l); all.push(it); }
  if (!all.length) return { live: false, at: now, items: fallback(now) };
  return { live: true, at: now, items: all.slice(0, MAX_ITEMS) };
}

export async function newsResponse(ctx) {
  const cache = typeof caches !== "undefined" ? caches.default : null, key = new Request("https://caro-excel.internal/news-v1");
  if (cache) { const hit = await cache.match(key); if (hit) return hit; }
  const body = JSON.stringify(await loadNews());
  const res = new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, max-age=600" } });
  if (cache) { const c = new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "max-age=600" } }); ctx && ctx.waitUntil ? ctx.waitUntil(cache.put(key, c)) : await cache.put(key, c); }
  return res;
}
