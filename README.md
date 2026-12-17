# Ngoáy Tai Chú Tư

Game web lấy ráy tai ASMR, hình 3D dựng bằng Three.js 0.170 (tải từ cdn.jsdelivr.net). Bối cảnh tiệm ngoáy tai vỉa hè ban đêm; tên, giao diện, loại ráy và khách đều là của riêng game.

- Ống tai: ống cong dựng từ đường CatmullRom, thành ống có nhiễu, vân da và mạch máu vẽ bằng canvas; đèn soi gắn theo kính; màng nhĩ ở cuối; lông tơ ở miệng tai.
- 5 dụng cụ: Dầu (làm mềm), Móc tre (cạo cho lỏng, vỡ vụn), Nhíp (gắp và kéo, ráy dãn ra theo tay), Ống hút (hút vụn, ráy ướt), Lông gà (giảm nhột).
- Kéo nhíp: vòng quanh dụng cụ đầy dần; xanh là sẽ ra nguyên miếng, cam là sát nút, đỏ là sẽ đứt. Kéo nhanh thì đứt sớm.
- Dụng cụ với tới 2,7 đơn vị; xa hơn phải kéo thanh độ sâu.
- Nhột lên 100 thì khách giật mình; 3 lần là khách bỏ về.
- Điểm: Sạch % (khối lượng đã lấy ra), Nguyên miếng % (khối lượng ra nguyên miếng trên tổng ráy), Dài nhất (mm, 1 đơn vị = 3,5 mm). Có ảnh trước/sau và chữ để chép.
- Sổ ráy: 7 loại (Vảy bánh tráng, Mật ong rừng, Kẹo kéo, Hạt tiêu, Cục than, Chà bông, Sáp ong vàng). Lưu trên máy (localStorage `ngoaytai.v1`).
- Âm thanh tổng hợp bằng Web Audio (lách tách, nhóp nhép, hút, tách).

## Tệp
- `logic.js`: loại ráy, khách theo số thứ tự, luật bong/đứt, chấm điểm, chữ chia sẻ.
- `head.html`: giao diện, CSS. `game.js`: phần 3D và điều khiển.
- `sh build.sh` tạo `index.html` một tệp. `node test.mjs` kiểm tra luật.

## SEO và ảnh xem trước khi chia sẻ link

- Thẻ mô tả, Open Graph, Twitter card, dữ liệu có cấu trúc (JSON-LD) và favicon nằm trong `head.html`.
- Ảnh xem trước là `og-image.png` (1200x630), phải nằm cùng thư mục với `index.html` trên web.
- Mặc định build dùng tên miền https://asmr.vienhuynh.dev cho ảnh, `og:url` và `canonical`. Đổi tên miền bằng `SITE_URL=https://ten-mien sh build.sh`. Facebook và Zalo chỉ đọc ảnh khi đường dẫn là đầy đủ.
