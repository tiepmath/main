# Tiệp Math – Website của thầy Tiệp dạy Toán

## Cấu trúc
```
tiep-math/
├── index.html               Khung trang: logo TM, menu 4 mục lớn, footer
├── favicon.svg              Biểu tượng TM trên tab trình duyệt
├── data.json                18 đề, 580 câu hỏi, đáp án, hình vẽ (SVG)
├── assets/
│   ├── style.css            Giao diện và hiệu ứng
│   ├── app.js               Toàn bộ chức năng (xuất PDF: các hàm pdfBox, makePDF)
│   └── mathjax-config.js    Cấu hình hiển thị công thức
└── tex-goc/                 14 file .tex gốc + build.py (tạo lại data.json)
```

## Chạy thử
Mở thư mục trong VS Code → chuột phải index.html → Open with Live Server (Go Live).
Không mở bằng double-click (file://). Cần Internet để tải font, MathJax và
2 thư viện tạo PDF (html2canvas, jsPDF – tự tải khi bấm "Tạo file PDF").

## Xuất PDF (Tạo đề thi → Đề đang soạn → khung "Xuất file PDF")
Kiểu trình bày giống preamble LaTeX của thầy:
- Đầu trang màu tím: biểu tượng quyển sách + tên bài học (chữ mảnh) bên trái, mũ tốt nghiệp + "Toán 10/11/12" bên phải, có đường kẻ tím.
- Chân trang: ô số trang bo góc màu tím bên trái; khung hồng nhạt "GV: họ tên | SĐT" bên phải.
- Mọi chữ trong PDF đều dùng font gốc của LaTeX (thư mục `fonts/`): Latin Modern Roman cho nội dung, Latin Modern Sans cho đầu trang, chân trang, nhãn "Câu n." và "A. B. C. D.".
- Đúng sai là bảng STT | Phát biểu | Đúng | Sai; trả lời ngắn có "KQ:" + 4 ô.
- Câu hỏi không bị cắt đôi giữa hai trang; bảng đáp án (nếu chọn) nằm ở trang cuối.
- Nếu đề có nhiều mã, PDF được tạo cho mã đang xem trong phần xem trước.

## Xuất LaTeX kèm preamble
- Ô "Kèm preamble (XeLaTeX)" (bật sẵn) ở trang xem đề và ở Đề đang soạn.
- Khi bật, file .tex có đủ preamble của thầy và \begin{document}…\end{document}. Header/footer tự điền tên bài học, "Toán N", họ tên và SĐT giáo viên. Biên dịch bằng **XeLaTeX**.
- Preamble chỉ dùng font Latin Modern có sẵn trong TeX Live/MiKTeX (đã thay Arial và Segoe UI Light), chỉ cần thêm gói fontawesome5.
- Bản preamble gốc: `tex-goc/preamble_mau.tex`. Muốn sửa preamble trên web thì sửa hằng `TEXPRE` trong `assets/app.js`.

## Phân loại đề
- **Đề thi các trường** (menu Đề thi, và Thi thử → Thi thử đề các trường): Toán 9/10/11/12 → kỳ thi (giữa kì 1, học kì 1, giữa kì 2, học kì 2, khảo sát chất lượng) → trường → năm học. Riêng **Đề thi thử**: → trường → giai đoạn (giữa kì 1, học kì 1, giữa kì 2, học kì 2, khảo sát chất lượng; lớp 9 thêm "Thi thử vào lớp 10", lớp 12 thêm "Thi thử THPT Quốc gia") → năm học.
- **Đề phân dạng** (menu Đề thi, và Thi thử → Luyện đề phân dạng): Toán 9/10/11/12 → chương → bài (theo SGK Kết nối tri thức) hoặc "Ôn tập chương" → mức độ (nhận biết, thông hiểu, vận dụng, vận dụng cao, tổng hợp).
- Trong file đề có thể ghi mức độ và dạng cho từng câu bằng dòng chú thích `%@ TH | Tên dạng` ngay sau `\item`.
- Mọi thứ nằm trong `tex-goc/phanloai.py`: danh sách chương/bài, trường, năm học, kỳ thi (THI_*), chỗ đặt từng đề gốc (PLACE) và quy tắc gắn câu hỏi vào bài (`bai_of`). Sửa xong chạy lại `python3 build.py` trong `tex-goc/`.
- Các đề "Bài n. … – Nhận biết/Thông hiểu/Vận dụng" được tách tự động từ các file đề gốc theo bài và mức độ của từng câu. Đề gốc nằm ở mức "Tổng hợp các mức độ".

## Làm bài có tự luận
- Đề có phần tự luận: khi làm bài, phần tự luận hiện ở cuối trang để học sinh làm ra giấy, không có ô điền và không chấm.
- Điểm chỉ tính phần trắc nghiệm, đúng sai, trả lời ngắn và hiển thị trên thang tối đa của các phần đó (ví dụ 6,5/7).
- Sau khi nộp bài có nút "Xem lời giải tham khảo" cho phần tự luận (nếu đề có lời giải). Đề chỉ có tự luận vẫn làm được, không chấm điểm.

## Hình ảnh trong đề
- Đề có thể chèn ảnh bằng `\includegraphics{attach/ten-anh.pdf}` (hoặc .jpg/.png). Ảnh đặt trong `tex-goc/attach/`; `build.py` tự chuyển PDF sang SVG.
- Hình TikZ có tô gạch được tự chuyển sang ảnh PNG để trang nhẹ.

## Menu và đường dẫn
- Đề thi: `#de-thi` · `#cau-hoi`
- Thi thử: `#thi-on-tap` · `#thi-phan-dang` · `#lich-su` · `#xep-hang` · `#lam-bai`
- Tạo đề thi: `#ma-tran` · `#soan-de` · `#de-cua-toi` · `#nhap-lieu`
- Tool chấm thi: `#cham-thi` · Giới thiệu: `#gioi-thieu`


## Ảnh xem trước khi gửi link (Open Graph)
- Ảnh: `og-image.jpg` (1200×630). Các thẻ `og:*` và `twitter:*` nằm trong `<head>` của `index.html`.
- Zalo, Facebook, Messenger cần đường dẫn ảnh đầy đủ. Khi đưa web lên tên miền riêng, sửa `content="og-image.jpg"` thành `https://ten-mien-cua-thay/og-image.jpg` (2 chỗ: og:image và twitter:image) và thêm `<meta property="og:url" content="https://ten-mien-cua-thay/">`.
- Sau khi sửa, dán link vào https://developers.facebook.com/tools/debug/ và bấm "Scrape Again" để Facebook/Zalo lấy ảnh mới.

## Tài khoản, hộp thư hỏi bài
Tài khoản, hộp thư và bảng xếp hạng chung dùng cơ sở dữ liệu của claude.ai, nên chỉ hoạt động trên bản Tiệp Math mở qua đường dẫn claude.ai. Bản chạy riêng trên máy vẫn dùng được mọi phần khác.
