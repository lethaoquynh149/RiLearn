# RiLearn 2.0 — English Grammar in Use

Bản nâng cấp độc lập từ RiLearn 1.1. Giữ nguyên giao diện màu hồng, HTML/CSS/JavaScript thuần, âm thanh, dữ liệu Unit 1–2, lưu tiến độ, Flashcard và kiểm tra từ vựng.

## Tài khoản và đồng bộ (2.0)

RiLearn giữ giao diện HTML/CSS/JS thuần và Cloudflare hiện tại. Khách học không cần đăng nhập và dùng key LocalStorage cũ; tài khoản đăng nhập có vùng dữ liệu riêng. Cơ sở dữ liệu chỉ lưu tiến độ, không sao chép giáo trình.

**Cấu hình Supabase:**
1. Tạo project (Free nếu phù hợp), bật Data API, áp dụng `supabase/rilearn_progress.sql` đúng một lần. Bảng có RLS với quyền đọc/ghi chỉ dành cho chủ tài khoản.
2. Trong Authentication → URL Configuration, đặt Site URL là `https://rilearn.iamlethaoquynh.workers.dev/` và thêm đúng URL này vào danh sách Redirect URLs. Thêm địa chỉ preview/local nếu thực sự cần kiểm thử.
3. Email/password: giữ xác nhận email và thiết lập SMTP riêng nếu cho phép người ngoài project đăng ký; SMTP mặc định của Supabase chỉ phục vụ thử nghiệm và giới hạn người nhận. Không tắt xác thực email để né giới hạn.
4. Google OAuth (tùy chọn): cấu hình Google Cloud OAuth Client ID/Secret, callback URL do Supabase cung cấp, và bật Google provider trong Authentication. Chỉ bật `google:true` trong `js/supabase-config.js` sau khi provider đã hoạt động. Không commit OAuth Client Secret.
5. Tại `js/supabase-config.js`, điền URL và **publishable key** của project (có thể công khai khi RLS đã kiểm tra). Không dùng secret key/service role. SDK browser được tải bất đồng bộ từ CDN với phiên bản cố định 2.121.0, nên tiếp tục chế độ khách ngay cả khi CDN không truy cập được. Cloudflare không cần build npm.
6. Chạy `node tests/logic-test.cjs` và `node tests/account-test.cjs`. Kiểm tra đăng ký, xác nhận email, đăng nhập/đăng xuất và hai tài khoản khác nhau trên website live.

**Đồng bộ:** bản ghi JSON riêng từng tài khoản được bảo vệ bằng revision compare-and-swap. Thay đổi được lưu cục bộ, ghi sau một khoảng ngắn, thử lại khi online/focus. Mỗi 30 giây khi ứng dụng đang hiển thị, kiểm tra số revision nhẹ và tự tải các thay đổi từ thiết bị khác. Dữ liệu khách chỉ được gộp khi người dùng bấm gộp; vẫn giữ nguồn khách cũ. Xung đột luyện từ/grammar được gộp theo khóa; câu trả lời bị chỉnh cùng lúc ưu tiên bản cục bộ và lưu bản sao xung đột để xuất. Khi chưa đồng bộ, không xóa dữ liệu cục bộ. Không khuyến nghị dùng tài khoản trên thiết bị công cộng. Khách/offline vẫn học được, tải lại khi mất mạng có thể cần SDK trong cache trình duyệt để khôi phục phiên tài khoản.

## Mới trong 1.3

- 7.437 mục từ vựng theo Unit (1.027 mục cũ + 6.410 mục mở rộng). Bộ mở rộng đối chiếu dạng từ/cụm từ với từng Unit của PDF đã cung cấp, dùng nghĩa tiếng Việt tham khảo. Từ lặp ở Unit khác nhau được giữ để học theo ngữ cảnh; nghĩa cụ thể và từ loại của từng mục bổ sung chưa được duyệt thủ công đầy đủ.
- Tìm kiếm Anh–Việt không dấu, chọn một Unit hoặc toàn bộ, lọc tiến độ và bộ từ mở rộng, phân trang 36 mục để giảm số thẻ hiển thị.
- 145 bài ngữ pháp tự biên soạn: tóm tắt tiếng Việt, mẫu cấu trúc, ví dụ song ngữ, nghe ví dụ và một câu luyện nhanh có phản hồi, lưu tiến độ. Liên kết học từ vựng/bài tập cùng Unit.
- Chấm đáp án bằng đối chiếu dạng chuẩn và viết tắt (ví dụ is taking / ’s taking, cannot / can't, she has gone / she's gone). Không chấm gần đúng tùy tiện; chỉ áp dụng với các bài có dữ liệu chấm tự động.
- Giữ nguyên key LocalStorage và tất cả bản ghi cũ, bổ sung trường grammar có kiểm tra khi nhập bản sao. Không cần API key hay backend mới.
- Thay cache PWA sang 1.3. Bản nâng cấp chỉ cần thay/đưa thêm file đã thay đổi; không yêu cầu tải lại các gói bài tập.

## Phạm vi dữ liệu gốc (trước phần mở rộng 1.3)

Nguồn: PDF người dùng cung cấp, *English Grammar in Use*, Fifth Edition, Raymond Murphy. Trang bài tập có số trang sách 3–291; đáp án ở phần Key to Exercises. Nội dung được trích từ bản PDF đã cung cấp. Các bản dịch Việt và bộ từ tiêu biểu được biên soạn cho RiLearn.

| Phạm vi | Từ vựng | Bài tập |
| --- | --- | --- |
| Unit 1–2 | 115 mục nguyên bản | 9 nhóm tương tác |
| Unit 3–4 | 66 mục chi tiết có nghĩa Việt, ví dụ; 2 truyện mới tự biên soạn | 8 nhóm tương tác |
| Unit 5–145 | 846 mục từ tiêu biểu (6/Unit), nghĩa Việt; chưa có ví dụ song ngữ đầy đủ | 549 nhóm bài gốc, nhập đáp án và tự đối chiếu |
| Tổng | 1.027 mục, đủ danh mục 145 Unit | 566 nhóm bài, 141 câu chấm tự động ở Unit 1–4 |

Các từ của Unit 5–145 là bộ khởi đầu dựa trên chủ đề và từ vựng trong giáo trình, không phải danh sách toàn bộ mọi từ trong sách. Một số cụm là dạng từ gốc hoặc cụm được chuẩn hóa. Bổ sung dần ví dụ, từ loại, nghĩa theo ngữ cảnh và chấm từng câu ở các đợt sau.

## Dùng phần bài tập

1. Trang chủ → Bài tập giáo trình → Chọn Unit và số bài.
2. **Unit 1–4:** đọc đề, điền ô trống, chọn đáp án ghép câu hoặc nhập cụm cần sửa. Bấm Kiểm tra câu hoặc Chấm cả bài. Hệ thống chấp nhận nhiều dạng viết chuẩn và các dạng rút gọn thông dụng. Một số biến thể chính xác chưa nằm trong đáp án có thể không được nhận diện; đối chiếu đáp án sách. Nút Nghe câu hoàn chỉnh đọc câu đúng; Dịch tiếng Việt hiển thị bản dịch đã biên soạn. Bản dịch có thể gợi ý đáp án; dùng sau khi tự làm nếu muốn luyện kiểm tra.
3. **Unit 5–145:** xem hình bài gốc (giữ các hình minh họa, chỗ trống và bảng), nhập đáp án theo số câu và chọn Xem đáp án trong sách. Đây là chế độ tự luyện, chưa chấm tự động. Đoạn văn trích xuất cạnh ảnh có thể bị thiếu chỗ trống, khác thứ tự cột hoặc chứa dấu câu thừa; luôn dùng ảnh trang gốc để kiểm tra. Một số bài cần đọc đoạn/hình chính.
4. Các đoạn/câu trích đều có nút nghe và dịch. Với Unit 5–145, dịch dùng khả năng dịch Anh–Việt của trình duyệt nếu có; không tích hợp API dịch trả phí. Nếu tính năng không khả dụng, sẽ xuất hiện liên kết Google Dịch cho đúng đoạn đang chọn. Có thể nhập/dán câu hoàn chỉnh vào ô riêng để nghe hoặc dịch. Trình duyệt có thể cần tải mô hình dịch; Internet cần thiết cho liên kết dịch ngoài. Từng bản dịch tự động chưa được kiểm tra như Unit 1–4.
5. Chọn giọng UK/US. Phát âm phụ thuộc giọng đọc trình duyệt/thiết bị, không phải audio chính thức của sách.
6. Tiến độ bài tập được lưu trong LocalStorage cùng các dữ liệu 1.1. Xuất/nhập bản sao JSON để chuyển máy; nhập sẽ thay thế dữ liệu.

## Triển khai

Đã đóng gói ở thư mục gốc ZIP (index.html ở ngay gốc). Giải nén vào thư mục mới, chạy thử:

```bash
python -m http.server 8000
```

Mở localhost:8000. Không cần npm install, không cần cơ sở dữ liệu, không thêm API key. Bài nguồn được nạp theo Unit, mỗi lần chỉ tải gói 5 Unit tương ứng, gồm ảnh và dữ liệu. PWA cache v1.3; phần nguồn các Unit sau được cache khi truy cập thành công. Không tải toàn bộ 145 Unit offline ngay lập tức. Khi cập nhật mã nguồn, tăng tên CACHE trong sw.js.

**Upload compact:** giải nén, chọn toàn bộ file và thư mục con tại gốc (không upload nguyên file ZIP), giữ cấu trúc thư mục. Có thể upload một lần vì tổng số dưới 100 file. Nếu repo đã có data/exercises và assets/exercises từ bản cũ, bản compact không sử dụng chúng nữa; có thể dọn sau khi triển khai ổn định. Không xóa config riêng của Cloudflare.

Cập nhật repository GitHub hiện tại (nên dùng nhánh thử), giữ nguyên cấu hình Worker static assets của anh, rồi deploy lại Cloudflare. Không cần đưa file PDF nguyên bản lên hosting. Không xóa tiến độ trên trình duyệt nếu giữ nguyên origin và key LocalStorage. Do bản này dùng văn bản, đáp án và hình minh họa trích từ một giáo trình có bản quyền, hãy chỉ dùng nội dung theo quyền sử dụng/giấy phép của anh; không triển khai phần tài liệu sách lên một website công khai nếu chưa được phép phân phối. Có thể giữ website riêng tư hoặc thay tài liệu bằng bài tự biên soạn.

## Cấu trúc

- data/unit1.js, unit2.js: dữ liệu gốc.
- data/unit3.js, unit4.js: bộ chi tiết mới.
- data/unit5-145.js: từ tiêu biểu và nghĩa Việt cho các Unit còn lại.
- data/course.js: mục lục 145 Unit và số lượng nhóm bài.
- data/exercise-packs/pack-XXX-YYY.js: nhóm 5 Unit chứa nội dung, đáp án và ảnh WebP nhúng base64. Chỉ tải gói khi truy cập Unit tương ứng.
- data/curated.js: nhóm bài được biên soạn và chấm từng câu. Mỗi câu có prompt, answers (mảng ô, mỗi ô là mảng đáp án chấp nhận), completed (câu đọc) và vi (bản dịch), number tùy chọn. Có thể thêm nhóm mới bằng ID, ví dụ 5.1, 5.2... mà không sửa giao diện; nhóm có dữ liệu tự động chuyển sang chế độ tương tác.
- 566 ảnh gốc được nhúng nguyên byte vào các gói JS; không cần thư mục assets/exercises/ hay data/exercises/ cũ.
- js/exercises.js: lựa chọn Unit, chấm điểm, nghe, dịch, lưu câu trả lời.
- data/vocab-extra.js: bộ từ mở rộng theo Unit; data/grammar.js: nội dung ngữ pháp và câu hỏi gốc.
- js/grammar.js: giao diện, luyện tập và lưu tiến độ ngữ pháp.
- Các file còn lại giữ cấu trúc cũ.

## Kiểm tra

```bash
node tests/logic-test.cjs
```

Đã kiểm tra cú pháp và logic: 145 Unit, 7.437 mục từ duy nhất theo Unit + từ + nghĩa, 145 bài ngữ pháp, 566 nhóm bài và ảnh/đáp án, 141 câu tương tác, bộ chấm dạng rút gọn, lưu đáp án và kiểm tra Unit đầu/cuối, các chức năng cũ. Kiểm tra trực quan một số ảnh bài tập trích nguồn. Chưa có trình duyệt Chromium thực thi trong môi trường này nên chưa xác nhận giao diện trên Safari iPhone/Chrome thực tế, giọng đọc, khả năng dịch tại chỗ hoặc PWA offline. Nên thử chức năng trên bản preview trước khi deploy.

## Lộ trình biên soạn tiếp

Đã có khung toàn bộ 145 Unit. Đợt tiếp theo có thể chuẩn hóa Unit 5–18, sau đó 19–37, 38–68, 69–91, 92–112, 113–136, 137–145: bổ sung từ chi tiết, ví dụ song ngữ và chấm/dịch cố định từng câu. Bản hiện tại không tự động thực hiện các đợt trong tương lai.

### 2.1: Google and administration

Apply `supabase/rilearn_admin.sql` after the progress migration. The private schema denies direct access; invoker RPC wrappers allow verified administrators to read only aggregate learning statistics. An operator can insert a lowercased, exact email into `rilearn_private.admin_invites` using the Supabase SQL editor. The first verified sign-in with the matching Google identity binds the role to its immutable user UUID. Revoke access by removing that row from `rilearn_private.admin_users` (the consumed invite is not reusable). Do not store the operator's email or OAuth secret in a public repository. The account page displays Google when `google:true` in `js/supabase-config.js`. The live Google provider is enabled; the browser does not need an additional provider-discovery request. Configure a Google Web OAuth client with the Supabase project callback URL, then provide its ID and secret in Supabase Authentication → Sign In / Providers → Google. The client secret stays in the provider configuration.

### 2.2 — permanent vocabulary identity, saved results, automatic sync

- All 7,437 active vocabulary records have a unique fixed ID (`rl-w-000001` etc.) directly on the source record (extra vocabulary: fourth array element). For compatibility, keep each existing `storageKey` / fifth extra-array element forever. It is an immutable alias, not the current spelling/translation. Do not regenerate IDs, reuse retired IDs, or change an existing alias when editing/reordering a word. New IDs use the next unused number and may omit an alias (runtime then uses an ID-based alias). Vocabulary edits, reordering and corrected meanings retain progress; archived but valid legacy keys are preserved during sync/import.
- Remove the bilingual story screen; no stored study data depended on that screen.
- Apply `supabase/rilearn_exercise_reviews.sql` after the original progress migration and before deployment. The new owner-protected column stores per-question score/solution snapshots and manual self-check scores without altering the existing state JSON, user IDs, revision or admin access. Older clients update state/revision only, so they cannot overwrite this column. Old checked answers without a score are reconstructed on their first view using the existing answer key.
- Interactive groups retain each checked answer and score, including partially checked exercises; marking a changed answer invalidates that item's score. Other source groups retain written answers and optional user-entered score; they are explicitly self-graded, not automatically scored.
- Background sync: persist locally immediately, automatic upload after a short debounce (or immediate after grading), maximum edit debounce, automatic retries on transient failures, revision checks while visible, online/focus/pagehide handling, no manual sync button. Browser/OS may suspend closed/background tabs: pending progress is retried when the user returns online. Existing guest/account localStorage keys and CAS revision protocol remain unchanged.


### 2.3 — exercises through Unit 10 and natural reading of names
- Unit 4 retains its original item ordering and scoring. Units 5–10 add 141 automatically graded questions across 22 existing groups (282 interactive questions across 39 groups in total); supplied exercise numbers are preserved, and worked examples remain visible in the original images. Unit 8.3 is personal free writing, with self-check, saved score, and four listenable bilingual sample sentences.
- Each interactive item includes a completed English sentence and edited Vietnamese translation. Alternate correct answers from the supplied key, common contractions, and selected UK/US variants are supported.
- Speech normalization changes known capitalized character labels (e.g. LAURA, JaMES) into normal name casing only at playback. Genuine acronyms such as TV, UK and US are unchanged. Actual voice still depends on browser/OS.
- The upgrade does not modify Supabase, account settings, vocabulary IDs, old exercise question indexes, or exercise group IDs. Earlier source-only answers and manual scores stay under the same group and are shown in a separate expandable archive; restarting interactive exercises does not remove the manual record.
- The original exercise image and answer key remain available. Units 11–145 continue as source/self-check exercises.

### 2.4 — quick English–Vietnamese dictionary in exercises
- Tap any English word in interactive prompts, checked answers/solutions, source text, answer keys, matching options and listening/translation examples; a responsive accessible dialog shows context, meanings grouped by part of speech, base/inflected forms, UK/US speech buttons, available IPA and examples. Text extracted from the original image is separately clickable; a search field supports words only visible in an image.
- All 3,294 normalized written forms found in the 145 current Units resolve locally, including conventional grammatical contractions, proper names and recognized fragments/incorrect spellings. Data packs load by first letter and are cached by the service worker after successful installation. The six dictionary packs total about 540 KB uncompressed. User account records, exercise/vocabulary identities, progress storage and Supabase remain unchanged.
- The compact dictionary subset is adapted from thichhoc-dict (CC BY-SA 4.0, pinned upstream commit 4d6e92e8bcf8e3e762410c2b0a9f98fea8e62e5b). See data/dictionary/ATTRIBUTION.txt and the visible attribution in the dictionary dialog. Upstream translations are machine-generated and not human-reviewed. Original RiLearn supplementary grammar words and examples are separate. IPA is labeled as reference when the source does not distinguish accent; UK/US buttons use browser speech voices, which may vary with device support.
- Separate examples use RiLearn's vocabulary and another exercise group when available; current visible sentence/line always provides context. Additional English definitions, accent-specific phonetics when provided, and examples can be requested from Free Dictionary API, with browser translation when supported or a translation link. An unknown selected word can be queried automatically; only that word is sent, never an exercise sentence, saved answers, or account data. Online enrichment is optional for locally covered words and failure does not remove local results.
- Tests verify clickable text, word forms, local coverage, grammatical words, accents, source text, preserved progress and normal account sync.
