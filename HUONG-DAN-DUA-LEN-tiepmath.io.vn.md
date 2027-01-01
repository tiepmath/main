# Đưa Tiệp Math lên tiepmath.io.vn (có tài khoản học sinh)

Tổng thời gian khoảng 30 phút, không mất phí (trừ tiền tên miền thầy đã mua).

## Bước 1 · Tạo kho dữ liệu Firebase (10 phút)
1. Vào https://console.firebase.google.com, đăng nhập Gmail, bấm **Create a project** (Tạo dự án), đặt tên `tiepmath`. Có thể tắt Google Analytics.
2. Menu trái **Build → Authentication → Get started** → thẻ **Sign-in method** → chọn **Email/Password** → bật **Enable** (chỉ dòng đầu) → **Save**.
3. Menu trái **Build → Firestore Database → Create database** → chọn vị trí `asia-southeast1 (Singapore)` → chọn **Start in production mode** → **Create**.
4. Trong Firestore, mở thẻ **Rules**, xóa hết nội dung có sẵn, dán toàn bộ file `firestore.rules` trong thư mục này → **Publish**.
5. Bấm bánh răng ⚙ cạnh *Project Overview* → **Project settings** → kéo xuống *Your apps* → bấm biểu tượng web `</>` → đặt tên `tiepmath-web` → **Register app** (không cần tích Hosting).
6. Firebase hiện đoạn mã có `const firebaseConfig = { apiKey: "...", ... }`. Mở file `firebase-config.js` bằng Notepad, chép từng giá trị vào đúng chỗ (hoặc xóa hết rồi dán nguyên đoạn mã Firebase đưa, kể cả các dòng `import` — web vẫn tự đọc được), lưu lại.
   Kiểm tra: sau khi tải lên, mở `https://<địa-chỉ-web>/firebase-config.js` phải thấy apiKey của thầy.
7. Vẫn trong **Authentication → Settings → Authorized domains** → **Add domain** → thêm `tiepmath.io.vn` và `www.tiepmath.io.vn`.

## Bước 2 · Đưa web lên mạng bằng Netlify (5 phút)
1. Vào https://app.netlify.com/drop, đăng kí (bằng Gmail cũng được).
2. Kéo **cả thư mục `tiep-math`** (thư mục chứa file index.html) thả vào khung. Đợi tải lên xong, Netlify cho một địa chỉ dạng `ten-ngau-nhien.netlify.app` — mở thử xem web chạy chưa.
3. Lần sau sửa web: vào trang dự án trên Netlify → **Deploys** → kéo thả thư mục mới vào ô *Drag and drop*.

## Bước 3 · Gắn tên miền tiepmath.io.vn (10 phút, chờ DNS tối đa 24 giờ)
1. Trong dự án Netlify: **Domain management → Add a domain** → gõ `tiepmath.io.vn` → **Verify** → **Add domain**. Chọn dùng DNS bên ngoài (không chuyển sang Netlify DNS).
2. Đăng nhập trang quản lý tên miền nơi thầy mua `tiepmath.io.vn`, vào phần **Quản lý DNS / Bản ghi DNS**, xóa các bản ghi A, CNAME cũ của `@` và `www` (nếu có), rồi thêm:
   - Bản ghi **A**, tên/host `@`, giá trị `75.2.60.5`
   - Bản ghi **CNAME**, tên/host `www`, giá trị `ten-ngau-nhien.netlify.app` (địa chỉ Netlify ở Bước 2)
3. Quay lại Netlify, khi tên miền hiện xanh, vào **HTTPS → Verify DNS configuration → Provision certificate** để có ổ khóa https.

## Bước 4 · Tạo tài khoản quản trị của thầy (ngay sau khi web chạy)
1. Mở https://tiepmath.io.vn → nút **Đăng nhập** → **Tạo tài khoản** với tên đăng nhập **thaytiepadmin**.
2. Tài khoản này tự có quyền thầy: thấy *Hộp thư học sinh*, *Quản lý tài khoản*, được đẩy câu hỏi lên kho chung.
3. Hãy tạo ngay để không ai lấy mất tên `thaytiepadmin`. Muốn dùng tên khác thì sửa ở cả `firebase-config.js` (dòng admin) và `firestore.rules` (dòng `thaytiepadmin@hs.tiepmath.io.vn`).

## Ghi chú
- Học sinh chỉ cần vào tiepmath.io.vn, bấm **Đăng nhập → Tạo tài khoản**: tên đăng nhập, mật khẩu, nhập lại mật khẩu, hai câu hỏi phụ. Không cần email, không cần claude.ai.
- Quên mật khẩu: trả lời đúng hai câu hỏi phụ là đặt được mật khẩu mới. Nhắc học sinh chọn câu trả lời người khác khó đoán.
- Xóa tài khoản trong trang Quản lý chỉ xóa dữ liệu, tên và điểm; nếu muốn xóa hẳn tài khoản đăng nhập thì vào Firebase → Authentication → Users.
- Ảnh xem trước khi gửi link đã trỏ tới https://tiepmath.io.vn/og-image.jpg. Nếu Zalo/Facebook vẫn hiện ảnh cũ, dán link vào https://developers.facebook.com/tools/debug/ và bấm *Scrape Again*.
- Gói miễn phí Firebase (Spark) đủ cho vài trăm học sinh dùng hằng ngày; có thể xem mức dùng ở Firebase → Usage and billing.
