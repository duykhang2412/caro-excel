// Hán ngữ mở rộng: lý thuyết, dịch hai chiều, gõ pinyin ra chữ Hán, trò chơi
(function () {
  var E = SS.esc;
  // Mỗi mục: tiêu đề, rồi các dòng
  var LT = [
    ["Phát âm & thanh điệu", "Âm tiết = thanh mẫu + vận mẫu + thanh điệu.", "Bật hơi: p t k q ch c. Không bật hơi: b d g j zh z.", "zh ch sh r: cong lưỡi. z c s: lưỡi thẳng. j q x: mặt lưỡi, chỉ đi với i và ü.", "ü sau j q x y viết là u (ju, qu, xu, yu).", "4 thanh: ā cao đều, á đi lên, ǎ xuống thấp rồi lên, à xuống mạnh; thanh nhẹ đọc ngắn.", "Hai thanh 3 liền nhau: âm trước đọc thanh 2 (nǐ hǎo → ní hǎo).", "不 đọc bú trước thanh 4 (bú shì).", "一 đọc yí trước thanh 4, yì trước thanh 1, 2, 3; đọc yī khi đếm số.", "Đặt dấu: ưu tiên a, rồi o/e; iu và ui đặt ở chữ sau."],
    ["Nét chữ & bộ thủ", "Thứ tự: ngang trước sổ sau; phẩy trước mác; trên trước dưới; trái trước phải; ngoài trước trong; vào nhà rồi đóng cửa (国); giữa trước hai bên (小).", "亻 người · 口 miệng · 女 nữ · 氵 nước · 忄/心 tim · 扌 tay · 讠 lời nói · 饣 ăn uống · 木 cây · 火/灬 lửa · 钅 kim loại · 艹 cỏ · 辶 di chuyển · 宀 mái nhà · 日 mặt trời · 月 trăng, cơ thể.", "Nhiều chữ gồm bộ chỉ nghĩa và phần chỉ âm: 妈 = 女 (nghĩa) + 马 mǎ (âm)."],
    ["Trật tự câu", "Chủ ngữ + thời gian + nơi chốn + động từ + tân ngữ: 我明天在家看书。", "Định ngữ đứng trước danh từ: 我的书, 很好的人. Quan hệ thân thuộc có thể bỏ 的: 我妈妈.", "Tính từ làm vị ngữ không dùng 是: 她很高。", "Thời lượng đứng sau động từ: 我学了两年汉语。"],
    ["Câu hỏi & phủ định", "吗: hỏi có/không. 呢: hỏi lại, 'còn…?'. 吧: phỏng đoán hoặc đề nghị.", "Hỏi chính phản: 你去不去? 有没有?", "Từ để hỏi đứng đúng chỗ của câu trả lời: 你叫什么名字? Không thêm 吗.", "谁 ai · 什么 gì · 哪儿 ở đâu · 几 mấy (số nhỏ) · 多少 bao nhiêu · 怎么 thế nào · 为什么 tại sao.", "不: hiện tại, tương lai, thói quen. 没: chưa/không xảy ra trong quá khứ, và phủ định 有 (没有, không nói 不有)."],
    ["了 · 着 · 过", "了 sau động từ: hành động hoàn thành (我买了一本书). 了 cuối câu: tình hình thay đổi (下雨了).", "着: trạng thái đang duy trì (门开着).", "过: đã từng trải qua (我去过中国). Phủ định: 没…过.", "Đang làm: 在 / 正在 + động từ (他在睡觉)."],
    ["的 · 得 · 地", "的 + danh từ: 漂亮的衣服.", "động từ + 得 + bổ ngữ mức độ: 他说得很好.", "trạng ngữ + 地 + động từ: 高兴地说."],
    ["把 · 被 · so sánh", "把: S + 把 + O + V + thành phần khác: 我把作业做完了. Tân ngữ phải xác định, động từ không đứng trơ.", "被: O + 被 + (người làm) + V + kết quả: 我的钱被偷了.", "A 比 B + tính từ: 他比我高. Không dùng 很; dùng 一点儿 / 得多 sau tính từ.", "A 没有 B (那么) + tính từ: A không bằng B. A 跟 B 一样: giống nhau."],
    ["Bổ ngữ", "Kết quả: 看见, 听懂, 做完, 找到.", "Xu hướng: 进来, 出去, 拿回来.", "Khả năng: 听得懂 / 听不懂."],
    ["Động từ năng nguyện", "会: biết (qua học), sẽ. 能: có khả năng, điều kiện cho phép. 可以: được phép.", "要: muốn, cần, sắp. 想: muốn, định. 应该: nên. 得 (děi): phải."],
    ["Lượng từ", "个 chung · 本 sách · 张 vật phẳng · 只 con vật nhỏ · 条 vật dài · 件 áo, việc · 辆 xe · 位 người (kính trọng) · 杯 cốc · 瓶 chai.", "Số hai trước lượng từ dùng 两: 两个人."],
    ["Số, ngày giờ", "万 = 10.000; 亿 = 100.000.000.", "Thứ tự từ lớn đến nhỏ: 2026年12月22日星期二上午九点.", "点 giờ · 分 phút · 半 rưỡi · 一刻 15 phút."],
    ["Cặp liên từ", "因为…所以 vì…nên · 虽然…但是 tuy…nhưng · 如果…就 nếu…thì · 只要…就 chỉ cần…là · 只有…才 chỉ có…mới · 不但…而且 không những…mà còn · 一…就 vừa…đã · 越…越 càng…càng."],
    ["Mẹo học", "Âm Hán Việt giúp nhớ nghĩa: 大学 đại học, 国家 quốc gia, 注意 chú ý. Cẩn thận từ lệch nghĩa: 方便 là thuận tiện.", "Học từ trong cả câu, học kèm lượng từ.", "Ôn cách quãng: sau 1, 3, 7, 14 ngày.", "Nghe rồi nhại theo, thu âm để so thanh điệu."]
  ];
  // Kho câu: chữ Hán (cách theo từ) | pinyin (cùng số từ) | tiếng Việt (các cách dịch cách nhau bằng /)
  var CAU = ("他 是 我的 老师|tā shì wǒde lǎoshī|anh ấy là giáo viên của tôi/ông ấy là thầy giáo của tôi\n你 叫 什么 名字|nǐ jiào shénme míngzi|bạn tên là gì\n我 是 越南人|wǒ shì yuènánrén|tôi là người việt nam\n我 喜欢 喝 茶|wǒ xǐhuan hē chá|tôi thích uống trà\n今天 天气 很 好|jīntiān tiānqì hěn hǎo|hôm nay thời tiết rất đẹp/hôm nay thời tiết rất tốt\n你 去 哪儿|nǐ qù nǎr|bạn đi đâu\n我 有 两个 哥哥|wǒ yǒu liǎngge gēge|tôi có hai anh trai\n这本书 多少 钱|zhèběnshū duōshao qián|quyển sách này bao nhiêu tiền/cuốn sách này giá bao nhiêu\n我 不 会 说 汉语|wǒ bú huì shuō hànyǔ|tôi không biết nói tiếng trung\n她 在 医院 工作|tā zài yīyuàn gōngzuò|cô ấy làm việc ở bệnh viện/chị ấy làm việc ở bệnh viện\n现在 几点|xiànzài jǐdiǎn|bây giờ là mấy giờ\n我 昨天 没 去 学校|wǒ zuótiān méi qù xuéxiào|hôm qua tôi không đi đến trường/hôm qua tôi không đến trường\n我们 一起 吃饭 吧|wǒmen yìqǐ chīfàn ba|chúng ta cùng ăn cơm nhé/chúng ta cùng nhau ăn cơm đi\n他 比 我 高|tā bǐ wǒ gāo|anh ấy cao hơn tôi\n我 去过 北京|wǒ qùguo běijīng|tôi đã từng đến bắc kinh/tôi từng đi bắc kinh\n请 再 说 一遍|qǐng zài shuō yíbiàn|xin nói lại một lần/làm ơn nói lại lần nữa\n妈妈 正在 做饭|māma zhèngzài zuòfàn|mẹ đang nấu cơm\n因为 下雨 所以 我 没 去|yīnwèi xiàyǔ suǒyǐ wǒ méi qù|vì trời mưa nên tôi không đi\n我 把 作业 做完了|wǒ bǎ zuòyè zuòwánle|tôi đã làm xong bài tập/tôi làm bài tập xong rồi\n认识 你 很 高兴|rènshi nǐ hěn gāoxìng|rất vui được quen biết bạn/rất vui được gặp bạn").split("\n").map(function (l) { var p = l.split("|"); return { w: p[0].split(" "), zh: p[0].replace(/ /g, ""), py: p[1], vi: p[2].split("/") }; });
  var LUONG = [["书", "本"], ["人", "个"], ["猫", "只"], ["衣服", "件"], ["桌子", "张"], ["汽车", "辆"], ["河", "条"], ["水（一瓶）", "瓶"], ["茶（一杯）", "杯"], ["老师（kính trọng）", "位"]];
  var bare = function (s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, ""); };
  var zhN = function (s) { return String(s).replace(/[^\u4e00-\u9fff0-9]/g, ""); };
  var viN = function (s) { return String(s).normalize("NFC").toLowerCase().replace(/[.,!?;:"'“”。？！]/g, "").replace(/\s+/g, " ").trim(); };
  function rnd(n) { return Math.random() * n | 0; }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Từ điển gõ: khoá pinyin không dấu -> các chữ/từ
  var IME = null;
  function ime() {
    if (IME) return IME; IME = {};
    var add = function (h, p) { var k = bare(p), a = IME[k] || (IME[k] = []); if (k && a.indexOf(h) < 0) a.push(h); };
    CAU.forEach(function (c) { c.py.split(" ").forEach(function (p, i) { add(c.w[i], p); }); });
    ((window.HANYU_DATA || {}).vocab || []).forEach(function (v) { add(v[0], v[1]); });
    return IME;
  }
  function cands(s) { // đoạn pinyin dài nhất ở đầu có trong từ điển
    var d = ime(); for (var n = s.length; n; n--) if (d[s.slice(0, n)]) return { n: n, a: d[s.slice(0, n)].slice(0, 9) };
    return null;
  }
  var st = { dir: "vz", i: 0, msg: "", game: "xep", q: null, score: 0, total: 0 }, root;
  function B(x, label, on) { return "<button data-x='" + x + "'" + (on ? " class='on'" : "") + ">" + label + "</button>"; }
  function theory() { return "<input id='xf' placeholder='Tìm trong lý thuyết…'>" + LT.map(function (s) { return "<details><summary><b>" + s[0] + "</b></summary><ul>" + s.slice(1).map(function (l) { return "<li>" + E(l) + "</li>"; }).join("") + "</ul></details>"; }).join(""); }
  function trans() {
    var c = CAU[st.i], vz = st.dir === "vz";
    return B("d:vz", "Việt → Trung", vz) + B("d:zv", "Trung → Việt", !vz) + "<p>Câu " + (st.i + 1) + "/" + CAU.length + "</p><p style='font-size:24px'>" + E(vz ? c.vi[0] : c.zh) + "</p><input id='xin' autocomplete='off' style='width:90%;font-size:18px' placeholder='" + (vz ? "Gõ pinyin, bấm cách hoặc 1–9 để chọn chữ" : "Gõ tiếng Việt") + "'><div id='xc'></div>" + B("chk", "Kiểm tra") + B("show", "Xem đáp án") + B("next", "Câu khác") + "<p>" + st.msg + "</p>";
  }
  function ans() { var c = CAU[st.i]; return "<b>" + c.zh + "</b><br>" + c.py + "<br>" + E(c.vi.join(" / ")); }
  function newQ() {
    if (st.game === "xep") { var c = CAU[rnd(CAU.length)]; st.q = { c: c, left: mix(c.w), got: [] }; }
    else if (st.game === "luong") { var p = LUONG[rnd(LUONG.length)]; st.q = { p: p, o: mix([p[1]].concat(mix(LUONG.map(function (x) { return x[1]; }).filter(function (x) { return x !== p[1] && x !== "个"; })).slice(0, 3))) }; }
    else { var s = mix(CAU).slice(0, 4); st.q = { c: s[0], o: mix(s) }; }
    st.msg = "";
  }
  function games() {
    if (!st.q) newQ(); var q = st.q, h = B("g:xep", "Xếp câu", st.game === "xep") + B("g:luong", "Chọn lượng từ", st.game === "luong") + B("g:nghe", "Nghe hiểu", st.game === "nghe") + "<p>Điểm " + st.score + "/" + st.total + "</p>";
    if (st.game === "xep") h += "<p>" + E(q.c.vi[0]) + "</p><p style='font-size:24px;min-height:32px'>" + q.got.join("") + "</p>" + q.left.map(function (x, i) { return B("w:" + i, x); }).join("") + B("undo", "Làm lại");
    else if (st.game === "luong") h += "<p style='font-size:24px'>一 ___ " + q.p[0] + "</p>" + q.o.map(function (x) { return B("a:" + x, x); }).join("");
    else h += B("hear", "🔊 Nghe câu") + "<p>Câu vừa nghe nghĩa là gì?</p>" + q.o.map(function (x, i) { return B("n:" + i, E(x.vi[0])); }).join("<br>");
    return h + "<p>" + st.msg + "</p>" + B("new", "Câu tiếp");
  }
  var cur;
  function draw() { root.innerHTML = { ly: theory, dich: trans, tro: games }[cur](); }
  function score(ok, say) { if (st.q.done) return; st.q.done = true; st.total++; if (ok) st.score++; st.msg = (ok ? "✓ Đúng. " : "✗ Sai. ") + say; }
  function pick(i) { var el = root.querySelector("#xin"), m = /[a-zü]+/i.exec(el.value), c = m && cands(bare(m[0])); if (!c || !c.a[i]) return false; el.value = el.value.slice(0, m.index) + c.a[i] + el.value.slice(m.index + c.n); hint(); el.focus(); return true; }
  function hint() { var el = root.querySelector("#xin"), box = root.querySelector("#xc"); if (!el || st.dir !== "vz") return; var m = /[a-zü]+/i.exec(el.value), c = m && cands(bare(m[0])); box.innerHTML = c ? c.a.map(function (h, i) { return B("p:" + i, (i + 1) + ". " + h); }).join("") : ""; }
  function click(e) {
    var b = e.target.closest("button[data-x]"); if (!b) return; var x = b.getAttribute("data-x").split(":"), k = x[0], v = x[1], el = root.querySelector("#xin"), c = CAU[st.i];
    if (k === "p") return pick(+v);
    if (k === "chk") { var t = el.value, ok = st.dir === "vz" ? zhN(t) === zhN(c.zh) : c.vi.some(function (s) { return viN(s) === viN(t); }); root.querySelector("#xc").innerHTML = ok ? "✓ Chính xác!<br>" + ans() : (st.dir === "vz" ? "✗ Chưa khớp, sửa lại hoặc xem đáp án." : "Chưa khớp mẫu. Nếu cùng nghĩa thì vẫn đúng:<br>" + ans()); return; }
    if (k === "show") { root.querySelector("#xc").innerHTML = ans(); return; }
    if (k === "hear") { var u = new SpeechSynthesisUtterance(st.q.c.zh); u.lang = "zh-CN"; u.rate = .8; speechSynthesis.cancel(); speechSynthesis.speak(u); return; }
    if (k === "d") { st.dir = v; st.msg = ""; }
    else if (k === "next") st.i = (st.i + 1) % CAU.length;
    else if (k === "g") { st.game = v; newQ(); }
    else if (k === "new") newQ();
    else if (k === "undo") { st.q.left = st.q.left.concat(st.q.got); st.q.got = []; }
    else if (k === "w") { st.q.got.push(st.q.left.splice(+v, 1)[0]); if (!st.q.left.length) score(st.q.got.join("") === st.q.c.zh, st.q.c.zh + " (" + st.q.c.py + ")"); }
    else if (k === "a") score(v === st.q.p[1], "一" + st.q.p[1] + st.q.p[0]);
    else if (k === "n") score(st.q.o[+v] === st.q.c, st.q.c.zh + " (" + st.q.c.py + ")");
    draw();
  }
  window.HZX = {
    tabs: { ly: "Lý thuyết", dich: "Luyện dịch", tro: "Trò chơi mới" },
    mount: function (el, tab) {
      root = el; cur = tab; draw(); el.onclick = click;
      el.oninput = function (e) {
        if (e.target.id === "xin") hint();
        if (e.target.id === "xf") { var f = bare(e.target.value), zh = e.target.value.trim().toLowerCase(); [].forEach.call(el.querySelectorAll("details"), function (d) { var t = d.textContent; var hit = !zh || t.toLowerCase().indexOf(zh) >= 0 || (f && bare(t).indexOf(f) >= 0); d.hidden = !hit; d.open = !!zh && hit; }); }
      };
      el.onkeydown = function (e) {
        if (e.target.id !== "xin" || e.isComposing) return;
        if (st.dir === "vz" && (e.key === " " && pick(0) || /^[1-9]$/.test(e.key) && pick(+e.key - 1))) e.preventDefault();
        else if (e.key === "Enter") el.querySelector("[data-x=chk]").click();
      };
    }
  };
})();
