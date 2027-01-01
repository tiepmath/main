# Hướng dẫn thầy tự quản lý và chỉnh sửa Tiệp Math

## 0. Công cụ nên cài (miễn phí)
- **VS Code** (code.visualstudio.com) để mở và sửa file. Dùng Ctrl+Shift+F để tìm một dòng chữ trong cả thư mục.
- Thêm tiện ích **Live Server** trong VS Code để xem thử trên máy: chuột phải `index.html` → *Open with Live Server*.
- Quy trình chung: **sửa trên máy → xem thử bằng Live Server → kéo thả cả thư mục `tiep-math` lên Netlify (Deploys → Drag and drop)**.
- Luôn giữ file `firebase-config.js` đã điền của thầy. Khi lấy bản mới từ Claude, chép file này đè vào trước khi tải lên.

---

## 1. Việc quản trị hằng ngày (làm ngay trên web, không cần sửa file)
Đăng nhập bằng tài khoản quản trị (`thaytiepadmin`):

| Việc | Vào đâu |
|---|---|
| Đọc và trả lời câu hỏi học sinh (gửi kèm ảnh được) | Menu **Hỏi đáp** → chọn học sinh ở cột trái → gõ trả lời → **Gửi** |
| Biết có câu hỏi mới | **Chuông** trên thanh công cụ có số đỏ |
| Xem danh sách học sinh, số đề đã làm, điểm trung bình; khóa, mở khóa, xóa tài khoản; tải danh sách .csv | Nút tài khoản (góc phải) → **Quản lý tài khoản** (hoặc gõ `tiepmath.io.vn/#quan-ly`) |
| Bảng xếp hạng | Menu **Thi thử → Bảng xếp hạng**. **Tự động**: mỗi khi học sinh đã đăng nhập nộp bài thi thử, điểm cao nhất của em đó với đề ấy được lưu và bảng tự cập nhật. Không cần làm gì. |
| Chấm phiếu trả lời bằng ảnh | Menu **Tool chấm thi** → tab *4. Chấm bằng ảnh* |
| Trộn đề thành nhiều mã | Menu **Tạo đề thi → Trộn đề từ file** |

Muốn đổi tài khoản quản trị sang tên khác: sửa tên ở `firebase-config.js` (dòng `admin:`) **và** ở Firebase → Firestore → Rules (dòng `thaytiepadmin@hs.tiepmath.io.vn`) → Publish, rồi tải web lên lại.

---

## 2. Thêm đề mới — cách nhanh, ngay trên web (khuyên dùng)
1. Đăng nhập `thaytiepadmin` → **Tạo đề thi → Nhập câu hỏi**.
2. Chọn **Khối**, gõ **Chủ đề**, dán mã LaTeX đề vào ô (đúng cấu trúc thầy vẫn dùng: `enumerate` → `\item`; trắc nghiệm `tn` → `\task`; đúng sai `dsaibang` → `\yitem` kèm `% Đ` / `% S`; trả lời ngắn có `\dapan{...}`; đáp án trắc nghiệm ghi ở dòng `% 1A 2B 3C …`).
3. Tích **Lưu thành một đề trong ngân hàng đề** → chọn **Loại đề** (chính thức / thi thử), **Kỳ thi**, **Trường** (chưa có thì chọn *+ Trường khác…* và gõ tên), **Năm học**. Dòng chữ bên dưới cho biết đề sẽ nằm ở mục nào.
4. Bấm **Đọc và xem trước** → kiểm tra, sửa đáp án/mức độ từng câu → gõ **Tên đề** → **Lưu vào ngân hàng**.
5. Đề hiện ngay cho mọi học sinh, không cần tải web lên lại.

Giới hạn: hình vẽ **TikZ** không vẽ được trên web (chỉ hiện mã). Đề có nhiều hình thì dùng cách ở mục 3, hoặc gửi file cho Claude.

---

## 3. Thêm đề có hình TikZ — cách đầy đủ, chạy trên máy
Cần cài: **Python 3** (python.org), **TeX Live** hoặc **MiKTeX** (có `xelatex`), và **Poppler** (có `pdftocairo`, `pdftoppm`; trên Windows tải "poppler for windows" và thêm thư mục `bin` vào PATH).

1. Chép file `.tex` mới vào thư mục `tex-goc/`. Đặt tên không dấu, ví dụ `De_GK1_Nguyen_Du_2026_2027_Toan11.tex`.
2. Mở `tex-goc/build.py`, tìm danh sách `FILES = [` và thêm một dòng:
   ```python
   ('De_GK1_Nguyen_Du_2026_2027_Toan11.tex', 11, 'Ôn tập giữa học kì I', 'Đề giữa kì 1 Toán 11 – THPT Nguyễn Du', 'de-thi'),
   ```
   Thứ tự: tên file, khối, chủ đề, **tiêu đề hiện trên web**, loại (`de-thi`, `co-ban`, `nang-cao`, `loi-giai`).
3. Mở `tex-goc/phanloai.py`:
   - Trường mới: thêm vào `THI_TRUONG`, ví dụ `('nguyen-du', 'THPT Nguyễn Du'),`
   - Năm học mới: thêm vào `THI_NAM`.
   - Đặt đề vào đúng **đường dẫn** trong `PLACE` (mã đề = tên file viết thường, `_` đổi thành `-`, bỏ `.tex`):
     ```python
     'de-gk1-nguyen-du-2026-2027-toan11': {'t': ['giua-ki-1', 'nguyen-du', '2026-2027'], 'note': 'Đề chính thức, mã đề 101.'},
     ```
     - Đề chính thức: `'t': [kỳ thi, trường, năm học]`
     - Đề thi thử: `'t': ['thi-thu', trường, giai đoạn, năm học]`, ví dụ `['thi-thu','huynh-thuc-khang','hoc-ki-1','2026-2027']`
     - Đề phân dạng theo bài SGK: `'p': [khối, số chương, 'b' + số bài]`, ví dụ `{'p': [12, 1, 'b3']}`
   - Mã kỳ thi: `giua-ki-1`, `hoc-ki-1`, `giua-ki-2`, `hoc-ki-2`, `khao-sat`, `vao-10` (lớp 9), `thpt-qg` (lớp 12).
4. Mở cửa sổ lệnh tại `tex-goc/` (trong VS Code: Terminal → New Terminal, gõ `cd tex-goc`) rồi chạy:
   ```
   python build.py
   ```
   Chạy xong, file `data.json` ở thư mục ngoài được tạo lại. Dòng "câu chưa gắn bài: 0" là tốt.
5. Xem thử bằng Live Server → tải cả thư mục lên Netlify.

Ảnh chèn trong hình TikZ (`\includegraphics{camera.pdf}`…) đặt trong thư mục `tex-goc/img/` (dùng .pdf hoặc .png; file .eps cần đổi sang .pdf trước).

Trong file `.tex` có thể ghi riêng mức độ và dạng cho từng câu bằng dòng `%@ VD | Tên dạng` ngay sau `\item` (NB, TH, VD, VDC), và đáp án trắc nghiệm bằng `% ĐA: B`.

---

## 4. Sửa chữ trên giao diện
Mở thư mục bằng VS Code, bấm **Ctrl+Shift+F**, gõ đúng đoạn chữ đang thấy trên web để tìm nó nằm ở đâu, sửa, lưu, rồi tải lên lại.

| Muốn sửa | Nằm ở file |
|---|---|
| Chữ trên **thanh menu** và các **ô thả xuống** (Đề thi, Thi thử, Tạo đề thi, Khóa học, Tool chấm thi, Hỏi đáp, Giới thiệu… và dòng mô tả nhỏ bên dưới mỗi mục) | `index.html` (phần `<header>`, ngay đầu file) |
| **Chân trang** (Zalo, dòng giới thiệu cuối trang) | `index.html` (phần `<footer>`) |
| Chữ ở **trang chủ** (ví dụ "Chào mừng bạn đến với website của thầy Tiệp dạy Toán"), các gợi ý tìm kiếm, trang Giới thiệu, nội dung các trang khác | `assets/app.js` (tìm theo đoạn chữ; trang chủ nằm trong hàm `vHome`, Giới thiệu trong `aboutHTML`) |
| **Màu sắc, cỡ chữ, khoảng cách** | `assets/style.css` |
| **Tên đề, tên trường, tên kỳ thi, năm học** | `tex-goc/build.py` và `tex-goc/phanloai.py` rồi chạy lại `build.py` (mục 3) — **không** sửa trực tiếp `data.json` |
| **Ảnh khi gửi link** (logo TM lớn) | thay file `og-image.jpg` (giữ cỡ 1200×630); chữ đi kèm sửa ở các dòng `og:title`, `og:description` trong `index.html` |
| **Câu hỏi phụ** khi tạo tài khoản | `assets/app.js`, tìm `const SECQ=` |

Lưu ý khi sửa `assets/app.js`:
- Chỉ sửa **chữ tiếng Việt** nằm giữa các dấu nháy hoặc giữa các thẻ `<…>`; không xóa dấu `` ` `` `'` `"` `{` `}` `(` `)` `;` xung quanh.
- Sửa xong, mở bằng Live Server: nếu trang trắng hoặc không chạy là lỡ xóa nhầm kí tự — bấm Ctrl+Z để hoàn tác.
- Nên chép một bản dự phòng cả thư mục trước mỗi lần sửa lớn.

---

## 5. Khi nào nên nhờ Claude
- Đề có định dạng LaTeX khác (ví dụ `ex`/`choice`), nhiều hình, cần giải đáp án.
- Thêm tính năng mới, đổi bố cục trang.
- Web báo lỗi mà Ctrl+Z không sửa được — gửi kèm ảnh chụp màn hình.
