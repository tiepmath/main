# Tiệp Math – Website của thầy Tiệp dạy Toán

## Cấu trúc
```
tiep-math/
├── index.html               Khung trang: logo TM, menu 4 mục lớn, footer
├── favicon.svg              Biểu tượng TM trên tab trình duyệt
├── data.json                17 đề, 540 câu hỏi, đáp án, hình vẽ (SVG)
├── assets/
│   ├── style.css            Giao diện và hiệu ứng
│   ├── app.js               Toàn bộ chức năng (phần Giới thiệu: hàm aboutHTML)
│   └── mathjax-config.js    Cấu hình hiển thị công thức
└── tex-goc/                 13 file .tex gốc + build.py (tạo lại data.json)
```

## Chạy thử
Mở thư mục trong VS Code → chuột phải index.html → Open with Live Server (Go Live).
Không mở bằng double-click (file://). Cần Internet để tải font và MathJax.
Nếu tab vẫn hiện biểu tượng cũ: tải lại trang bằng Ctrl + F5 (trình duyệt lưu favicon cũ).

## Menu và đường dẫn
- Đề thi: `#de-thi` · `#cau-hoi`
- Thi thử: `#thi-on-tap` · `#thi-phan-dang` · `#lich-su` · `#xep-hang` · `#lam-bai`
- Tạo đề thi: `#ma-tran` · `#soan-de` · `#de-cua-toi` · `#nhap-lieu`
- Tool chấm thi: `#cham-thi` · Giới thiệu: `#gioi-thieu`

## Bảng xếp hạng
Bảng xếp hạng chung giữa nhiều người chỉ hoạt động trên trang claude.ai (có kho dữ liệu).
Trên Live Server / GitHub Pages, trang hiện kết quả của chính người dùng. Muốn có
bảng xếp hạng thật trên GitHub Pages cần nối Firebase/Supabase vào `postScore()` và `vRank()`.
