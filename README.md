# RiLearn 1.1

Phiên bản nâng cấp độc lập từ mã nguồn RiLearn gốc. Không cần cài đặt framework, Node.js hay database để sử dụng web.

## Tính năng

- 115 mục từ vựng nguyên bản, 2 Unit và 2 truyện song ngữ: dữ liệu cũ được giữ nguyên.
- Học theo Unit, tìm kiếm, nghĩa và ví dụ song ngữ, phát âm UK/US.
- Kiểm tra trắc nghiệm Anh–Việt / Việt–Anh / hỗn hợp, 10/20/50/100/tất cả câu, 5/10 giây hoặc không giới hạn; tự động chuyển câu ở chế độ có giờ. Khi không giới hạn thời gian, bấm Tiếp theo.
- Flashcard hai chiều, lật thẻ, đánh giá mức độ nhớ, bỏ qua và xáo trộn.
- Ôn tập: từ sai đến hạn ngay, mỗi lượt đúng tăng bậc với lịch 1/3/7/14/30 ngày (mốc nửa đêm địa phương). Đây là thuật toán ôn đơn giản, không phải FSRS.
- Tiến độ mỗi ngày (mục tiêu mặc định 20 từ khác nhau), chuỗi ngày học, thống kê theo Unit và lịch sử tối đa 200 bài kiểm tra gần nhất (hiển thị 20 bài). Chỉ bài hoàn thành vào lịch sử. Từ đã trả lời trong bài bỏ dở vẫn được lưu.
- Sao lưu/khôi phục JSON và xóa tiến độ có xác nhận.
- PWA: manifest, icon và service worker cache các tài nguyên cục bộ.

## Chạy thử trước khi deploy

Giải nén ZIP vào một thư mục mới, tại thư mục có `index.html`.
Mở index.html để xem nhanh. Khuyến nghị chạy HTTP localhost để kiểm tra đầy đủ LocalStorage, PWA và offline:

```bash
python -m http.server 8000
```

Truy cập http://localhost:8000. Không cần chạy npm install.

## Cập nhật Cloudflare

1. Sao lưu repository GitHub hiện tại hoặc tạo nhánh thử nghiệm.
2. Chép toàn bộ file đã giải nén vào thư mục gốc đã chứa index.html trong repository cũ. Giữ các thiết lập deploy Cloudflare riêng nếu repo thực tế có thêm chúng.
3. Kiểm tra index.html, style.css, data/, js/, assets/, manifest.webmanifest, sw.js đều nằm đúng đường dẫn, không bị lồng thêm một thư mục.
4. Commit lên nhánh thử nghiệm và dùng deployment preview hoặc Workers riêng để test. Nếu Cloudflare đã liên kết GitHub, giữ cấu hình triển khai static assets hiện tại; dự án không yêu cầu bước build JavaScript.
5. Khi kiểm tra xong, merge vào nhánh triển khai chính thức. Chưa tự động thay đổi website hoặc tài khoản Cloudflare.
6. Trên iPhone, mở website HTTPS trong Safari, bấm Chia sẻ → Thêm vào màn hình chính. Để dùng offline, mở web online ít nhất một lần và chờ service worker cài xong. Phát âm phụ thuộc vào giọng đọc của hệ điều hành, có thể không hoạt động offline.

Lưu ý: thư mục tests/ chỉ dùng để kiểm thử logic, README.md chỉ là hướng dẫn. Có thể không upload hai phần này lên hosting. Nếu dùng Cloudflare Workers có backend tùy chỉnh hoặc giới hạn asset riêng, giữ nguyên cấu hình đang chạy; mã nguồn này chỉ cần static hosting, không thêm Worker backend.

## Cấu trúc

- index.html: cấu trúc giao diện SPA; không còn JavaScript xử lý dài nhúng trong HTML.
- style.css: CSS cục bộ, responsive; không phụ thuộc Tailwind CDN hoặc Google Fonts.
- data/unit1.js, unit2.js, index.js: dữ liệu gốc.
- js/app.js: tiện ích DOM, điều hướng và khởi tạo.
- js/progress.js: LocalStorage, lịch ôn, thống kê, sao lưu.
- js/flashcard.js: học Flashcard.
- js/quiz.js: thiết lập, câu hỏi, chấm điểm, bộ đếm.
- js/study.js: học và tìm từ vựng.
- js/story.js: truyện, tô sáng từ, phát âm.
- js/audio.js: nhạc nền, hiệu ứng và giọng đọc từ mã nguồn đã có.
- assets/: icon PWA.
- manifest.webmanifest, sw.js: hỗ trợ cài đặt và cache.

## Thêm Unit mới

Tạo data/unit3.js theo mẫu data/unit2.js, với id duy nhất. Thêm script defer ở index.html trước data/index.js. Thêm file mới vào FILES trong sw.js; đổi CACHE (ví dụ rilearn-shell-1.1.1) khi cập nhật code hoặc dữ liệu. Các tab, quiz, Flashcard và thống kê tự nhận Unit mới. Hạn chế đổi nghĩa/id của từ đã học nếu muốn giữ tiến độ: bản này định danh từ bằng Unit + từ tiếng Anh + nghĩa tiếng Việt.

## Dữ liệu và giới hạn

- Không có backend, tài khoản hay đồng bộ giữa iPhone / PC. Tiến độ nằm trong LocalStorage của từng trình duyệt theo tên miền. Dùng Xuất bản sao và Nhập bản sao khi đổi thiết bị/tên miền.
- Nhập sao lưu **thay thế** dữ liệu hiện tại, không hợp nhất. Xóa dữ liệu duyệt web có thể mất tiến độ.
- Độ chính xác thống kê tính trên tối đa 200 bài kiểm tra đã hoàn thành. “Đã nhớ” là từ có ít nhất 2 lượt đánh giá đúng liên tiếp, không phải đo năng lực thực nghiệm.
- Tính năng phát âm sử dụng Web Speech API, phụ thuộc trình duyệt/giọng cài sẵn. Nhạc nền chỉ bật theo tương tác người dùng.
- Code gốc được giữ dưới dạng ZIP riêng, không thay thế file ban đầu.

## Kiểm thử

Chạy `node tests/logic-test.cjs` nếu có Node.js. Kiểm tra logic bằng DOM giả lập: khởi tạo, 115 từ duy nhất, tìm kiếm, truyện, Flashcard, lịch ôn, trắc nghiệm, đáp án không trùng, điểm số, hết giờ, làm lại từ sai, lịch sử và lưu/đọc tiến độ. Đồng thời đã kiểm tra cú pháp JavaScript và đường dẫn tài nguyên HTML/manifest.

Môi trường thực thi thiếu Chromium đầy đủ nên chưa chạy được kiểm thử trực quan trên trình duyệt thật. Trước khi triển khai chính thức, cần thử trên Chrome máy tính và Safari iPhone: giao diện, phát âm, nhạc nền, cài PWA, chế độ offline (sau lần mở online) và tải lại trang để xác nhận tiến độ. 
