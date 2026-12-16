// Kho từ khóa cho trò "Vẽ & đoán chữ".
// Mỗi dòng: [chủ đề, dễ, vừa, khó] – các từ ngăn cách bằng dấu phẩy.
// Từ khóa nên viết KHÔNG kèm loại từ (con/cái/chiếc...) – người đoán gõ có hay không đều được.
const RAW = [
  ["Động vật",
    "mèo,chó,cá,gà,vịt,heo,bò,ngựa,thỏ,voi,rùa,ếch,chim,bướm,ong,kiến,rắn,khỉ,gấu,cua,trâu,dê,cừu,cá vàng,gà con",
    "hươu cao cổ,sư tử,hổ,cá mập,cá heo,bạch tuộc,nhện,cáo,sóc,dơi,cú mèo,chim cánh cụt,công,kangaroo,tắc kè,ốc sên,cá sấu,chuồn chuồn,tôm,ngỗng,hải cẩu,chim bồ câu,bọ rùa,giun đất,heo rừng,thằn lằn,sao biển,khủng long",
    "tê giác,lười,lạc đà,gấu trúc,cá ngựa,thiên nga,ve sầu,cá voi,dê núi,đà điểu,chim gõ kiến,bọ cạp,nhím,rái cá,hà mã,sứa,kỳ lân,rồng,phượng hoàng,cá mực,bọ ngựa,kền kền,tuần lộc,tê tê,cá piranha"],
  ["Đồ ăn & thức uống",
    "bánh mì,cơm,phở,trứng,kem,pizza,táo,chuối,cam,dưa hấu,nho,cà rốt,bánh,sữa,nước,cà phê,xúc xích,kẹo,bắp ngô,khoai tây chiên",
    "bún chả,bánh chưng,bánh bao,hamburger,sushi,mì tôm,xôi,chè,trà sữa,bánh xèo,gỏi cuốn,sầu riêng,thanh long,dứa,dâu tây,bánh sinh nhật,kẹo bông,bánh donut,nem rán,cá kho,lẩu,trứng vịt lộn,bánh trung thu,cà chua,ớt,nấm,bánh quy,sô cô la",
    "bún bò Huế,bánh cuốn,cao lầu,mì Quảng,rau muống,bánh tét,nước mía,đậu hũ,tôm hùm,tiệc buffet,bánh flan,bò lúc lắc,măng cụt,chôm chôm,cơm tấm,bánh canh,bắp cải,mướp đắng,hủ tiếu,bánh tráng nướng"],
  ["Đồ vật",
    "bàn,ghế,giường,cửa,đèn,đồng hồ,kính,nón,giày,áo,quần,dép,ô,bút,sách,túi xách,chìa khóa,kéo,búa,điện thoại,tivi,máy tính,quạt,gương,muỗng,nồi,bóng đèn,bàn chải đánh răng,nhẫn,vương miện",
    "tủ lạnh,máy giặt,lò vi sóng,máy ảnh,tai nghe,chuột máy tính,ổ khóa,la bàn,kính lúp,kính viễn vọng,đàn guitar,micro,xe lăn,cái thang,rìu,cưa,tua vít,cái cân,hộp quà,bình hoa,chảo,nến,diêm,ổ cắm điện,máy hút bụi,bàn là,quạt trần,đèn pin,cuốc,liềm,găng tay,khăn quàng",
    "máy tính tiền,xe cút kít,đồng hồ cát,đèn lồng,mặt nạ,lồng chim,máy chiếu,bản đồ,ống nhòm,đèn dầu,cối xay,sàng gạo,thúng,máy khâu,kính hiển vi,máy bay không người lái,bình cứu hỏa,bẫy chuột,bóng bay,đồng hồ báo thức,pháo hoa"],
  ["Thiên nhiên & thời tiết",
    "mặt trời,mặt trăng,ngôi sao,mây,mưa,cây,hoa,núi,sông,biển,lá,cỏ,đá,lửa,tuyết,cầu vồng,sấm sét,bãi biển,đảo,sa mạc",
    "núi lửa,thác nước,hang động,rừng,cánh đồng lúa,hoa sen,hoa hướng dương,hoa hồng,cây dừa,cây tre,bão,sóng thần,nhật thực,sao băng,dải ngân hà,cực quang,vịnh,ruộng bậc thang,đầm lầy,xương rồng",
    "động đất,hố đen,hệ mặt trời,vòi rồng,sương mù,băng trôi,thủy triều,suối nước nóng,rạn san hô,trái đất,mùa thu,mưa đá,lũ lụt,hạn hán,thiên thạch"],
  ["Nghề nghiệp",
    "bác sĩ,giáo viên,đầu bếp,cảnh sát,lính cứu hỏa,nông dân,ca sĩ,họa sĩ,tài xế,phi công",
    "nha sĩ,thợ cắt tóc,thợ xây,thợ điện,y tá,nhà báo,ảo thuật gia,vận động viên,diễn viên,phi hành gia,thủ môn,người bán hàng,thợ may,lính hải quân,thợ lặn,nhiếp ảnh gia,quan tòa,ngư dân,shipper,streamer",
    "kiến trúc sư,nhà khoa học,thám tử,nhà văn,diễn viên xiếc,nhà thiên văn,kế toán,luật sư,thợ mỏ,người dẫn chương trình,nhà địa chất,thợ gốm,người máy"],
  ["Thể thao & giải trí",
    "bóng đá,bóng rổ,bơi lội,chạy bộ,cờ vua,cầu lông,bóng bàn,đạp xe,nhảy dây,câu cá",
    "quần vợt,võ thuật,golf,lướt sóng,trượt tuyết,leo núi,yoga,bóng chuyền,bắn cung,cưỡi ngựa,đua xe,nhảy dù,trượt ván,bi-a,cờ tướng,bài tây,xúc xắc,đá cầu,kéo co,nhảy bao bố,karaoke,rạp chiếu phim,công viên nước,đu quay,tàu lượn siêu tốc",
    "thể dục dụng cụ,đấu vật,chèo thuyền,bóng bầu dục,khúc côn cầu,đua thuyền rồng,ném lao,nhảy sào,cử tạ,bóng ném,đua ngựa,săn kho báu,trốn tìm,ô ăn quan,đấu kiếm"],
  ["Phương tiện",
    "xe đạp,xe máy,ô tô,máy bay,tàu hỏa,thuyền,xe buýt,xe tải,tàu thủy,trực thăng",
    "tàu ngầm,tên lửa,khinh khí cầu,xe cứu thương,xe cứu hỏa,xe ba gác,xích lô,cano,thuyền buồm,tàu vũ trụ,xe tăng,xe lu,xe cẩu,xe ủi,ván trượt,xe đạp điện,tàu điện,cáp treo",
    "tàu điện ngầm,xe ôm,đĩa bay,hàng không mẫu hạm,tàu cao tốc,xe ngựa,thuyền thúng,ghe chài,xe bán kem,tàu con thoi,phà,thuyền rồng"],
  ["Địa điểm & công trình",
    "nhà,trường học,bệnh viện,chợ,công viên,cầu,tháp,nhà thờ,chùa,siêu thị",
    "tháp Eiffel,Kim tự tháp,tượng Nữ thần Tự do,Vạn Lý Trường Thành,lâu đài,hải đăng,sân bay,sân vận động,ngân hàng,thư viện,bảo tàng,rạp xiếc,nhà hát,nhà ga,trạm xăng,khách sạn,nông trại,nhà sàn",
    "Chùa Một Cột,Cầu Rồng,Văn Miếu,Nhà thờ Đức Bà,Dinh Độc Lập,Tháp Rùa,Cầu Long Biên,tháp nghiêng Pisa,đấu trường Colosseum,Taj Mahal,nhà hát Opera Sydney,chợ Bến Thành,Landmark 81,Cầu Vàng,phố cổ Hội An,Hoàng thành Huế,Vịnh Hạ Long,Angkor Wat"],
  ["Cơ thể & cảm xúc",
    "mắt,mũi,miệng,tai,tay,chân,răng,tóc,lưỡi,bụng,ngón tay,đầu gối,lông mày,râu",
    "trái tim,xương,bộ não,phổi,cơ bắp,dấu vân tay,cười,khóc,giận dữ,buồn ngủ,sợ hãi,ngạc nhiên,ngại ngùng,hắt hơi,ngáp,chóng mặt,đau đầu,nháy mắt,hôn",
    "tiêu hóa,mồ hôi,nổi da gà,cận thị,ợ hơi,nhột,gãi ngứa,say xe,xấu hổ,ghen tị,hồi hộp,cô đơn,kiêu ngạo,thất vọng,tự hào"],
  ["Hành động",
    "ăn,ngủ,chạy,nhảy,đi bộ,hát,múa,khóc,cười,đọc sách,viết,vẽ,tắm,đánh răng,uống nước,gọi điện",
    "nấu ăn,lau nhà,giặt đồ,xếp hàng,leo cây,bơi,chụp ảnh,làm vườn,đẩy xe,leo thang,té ngã,vỗ tay,bắt tay,thổi nến,gói quà,sửa xe,quét rác",
    "đi chợ,thức khuya,học bài,tiết kiệm,chờ đợi,tập thể dục,ngủ gật,trốn học,chen lấn,nói dối,cãi nhau,làm hòa,đuổi bắt,chạy trốn,tìm kiếm,tập trung,nhón chân"],
  ["Công nghệ",
    "wifi,pin,loa,màn hình,camera,bàn phím,email,tin nhắn,robot,vệ tinh",
    "bluetooth,máy in,ổ cứng,USB,router,máy chủ,drone,kính VR,đồng hồ thông minh,mạng xã hội,ứng dụng,mật khẩu,virus,tải xuống,livestream,sạc dự phòng,game",
    "trí tuệ nhân tạo,điện toán đám mây,blockchain,mã QR,nhận diện khuôn mặt,thực tế ảo,bản quyền,lỗi hệ thống,sao lưu,hacker,điện thoại thông minh,máy ảnh lấy liền"],
  ["Văn hóa Việt Nam",
    "Tết,lì xì,bánh chưng,pháo,hoa đào,hoa mai,lồng đèn,trống,quạt giấy,nón lá",
    "múa lân,ông Táo,cây nêu,mâm ngũ quả,đèn kéo quân,tò he,đám cưới,áo dài,rối nước,đua ghe,thả diều,cổng làng,giếng nước,cây đa,đình làng,bát hương,kiệu hoa",
    "ông đồ,cải lương,quan họ,ca trù,đờn ca tài tử,thổ cẩm,cồng chiêng,hát then,đua bò,chợ nổi,tranh Đông Hồ,gốm Bát Tràng,lụa Hà Đông"],
  ["Thành ngữ & tục ngữ",
    "",
    "đầu voi đuôi chuột,ếch ngồi đáy giếng,chuột sa chĩnh gạo,nước chảy đá mòn,cưỡi ngựa xem hoa,vẽ rắn thêm chân,cá lớn nuốt cá bé,mất bò mới lo làm chuồng,rụng như sung,nhanh như chớp,đẹp như tranh,mèo mù vớ cá rán,chó cắn áo rách",
    "đàn gảy tai trâu,nước đổ lá khoai,chó ngáp phải ruồi,mèo khen mèo dài đuôi,thùng rỗng kêu to,cháy nhà ra mặt chuột,rút dây động rừng,treo đầu dê bán thịt chó,lá lành đùm lá rách,ném đá giấu tay,ba chìm bảy nổi,chạy sấp chạy ngửa,mưa như trút nước,nuôi ong tay áo"],
  ["Nhân vật & truyện",
    "ông già Noel,người tuyết,công chúa,hoàng tử,phù thủy,ma,siêu nhân,hải tặc,người ngoài hành tinh,zombie",
    "Doraemon,Superman,Spider-Man,Batman,Pikachu,Thạch Sanh,Tấm Cám,Sơn Tinh Thủy Tinh,Thánh Gióng,Tôn Ngộ Không,Bạch Tuyết,Lọ Lem,Pinocchio,gấu Pooh,Minion,ma cà rồng,người sói,nàng tiên cá",
    "Chí Phèo,chú Cuội,Hai Bà Trưng,Trần Hưng Đạo,Mỵ Châu,Lạc Long Quân,Âu Cơ,ông Bụt,chị Hằng,thần Tài,Ngọc Hoàng,Hậu Nghệ,Hercules"],
  ["Quần áo & phụ kiện",
    "áo thun,mũ,tất,váy,kính râm,cà vạt,thắt lưng,khẩu trang,dép lê,giày thể thao",
    "áo khoác,áo len,quần đùi,bộ vest,đồ bơi,mũ bảo hiểm,balo,ví tiền,vòng cổ,hoa tai,đồng phục,váy cưới,áo mưa",
    "khăn rằn,áo tứ thân,áo bà ba,cà sa,áo giáp,áo phao,mũ cối,quần ống loe,áo cử nhân"],
  ["Trường học & văn phòng",
    "bảng đen,phấn,cục tẩy,thước kẻ,cặp sách,vở,bút chì,lớp học,sân trường,chuông",
    "máy chiếu,quả địa cầu,compa,hồ sơ,máy photocopy,kẹp giấy,bảng trắng,họp,bằng tốt nghiệp,điểm mười,bài kiểm tra",
    "thời khóa biểu,sổ liên lạc,kỳ thi,học bổng,tăng ca,tiền lương,thuyết trình,hợp đồng,deadline,dập ghim"],
  ["Âm nhạc",
    "đàn guitar,kèn,trống,đàn piano,sáo,nốt nhạc,ca sĩ,micro",
    "violin,đàn organ,saxophone,đàn hạc,kèn harmonica,trống cơm,chiêng,mõ,kèn trumpet,loa kéo",
    "đàn bầu,đàn tranh,đàn đáy,sáo trúc,đàn nhị,đàn t'rưng,nhạc trưởng,dàn nhạc giao hưởng,khóa Sol"],
  ["Đồ chơi & vui nhộn",
    "búp bê,gấu bông,xếp hình,diều,bong bóng xà phòng,cầu trượt,xích đu,bập bênh,ván cờ,con quay",
    "rubik,lego,xe điều khiển,súng nước,nhà bóng,mê cung,pháo bông,trò ú òa,đồ chơi lắp ráp,mô hình",
    "ma trận,xếp domino,bẫy thời gian,rạp xiếc,trò đuổi hình bắt chữ,ném vòng,mỏ neo,con lật đật"],
  ["Khái niệm trừu tượng",
    "",
    "thời gian,tình yêu,hòa bình,tự do,giấc mơ,ác mộng,bí mật,may mắn,ý tưởng,hy vọng,sức mạnh,tốc độ",
    "trọng lực,âm thanh,mùi hương,ký ức,tương lai,lịch sử,toàn cầu hóa,ô nhiễm,biến đổi khí hậu,tái chế,lạm phát,tình bạn,công bằng,sáng tạo,nỗi nhớ"],
];

const TIER = [[], [], []];
for (const r of RAW) for (let t = 0; t < 3; t++) {
  for (const w of r[t + 1].split(",")) { const x = w.trim(); if (x) TIER[t].push(x); }
}
for (let t = 0; t < 3; t++) TIER[t] = [...new Set(TIER[t])];

export const WORD_COUNT = TIER.reduce((a, b) => a + b.length, 0);

// Trả về 3 từ khóa để người vẽ chọn: 1 dễ, 1 vừa, 1 khó (không trùng từ đã dùng trong ván này).
export function pickChoices(used) {
  const u = new Set(used || []);
  return [0, 1, 2].map(t => {
    let pool = TIER[t].filter(w => !u.has(w));
    if (!pool.length) pool = TIER[t];
    return { w: pool[Math.floor(Math.random() * pool.length)], d: t };
  });
}
