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

## Menu và đường dẫn
- Đề thi: `#de-thi` · `#cau-hoi`
- Thi thử: `#thi-on-tap` · `#thi-phan-dang` · `#lich-su` · `#xep-hang` · `#lam-bai`
- Tạo đề thi: `#ma-tran` · `#soan-de` · `#de-cua-toi` · `#nhap-lieu`
- Tool chấm thi: `#cham-thi` · Giới thiệu: `#gioi-thieu`
