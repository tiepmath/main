import re, json, os, subprocess, hashlib, base64, sys

SRC = '.'
FIG = './fig'

FILES = [
 ('De_Duong_tron_Toan9.tex', 9, 'Đường tròn', 'Ôn tập Đường tròn – Học kì I', 'co-ban'),
 ('De_Duong_tron_de2_Toan9.tex', 9, 'Đường tròn', 'Ôn tập Đường tròn – Học kì I (Đề số 2)', 'co-ban'),
 ('De_on_tap_CKI_Toan10.tex', 10, 'Ôn tập cuối học kì I', 'Đề ôn tập cuối HK I', 'de-thi'),
 ('De_on_tap_HK1_Toan10_Vinh1_ma201.tex', 10, 'Ôn tập cuối học kì I', 'Bộ đề ôn tập học kì 1 Toán 10 (Vinh 1) – Mã đề 201', 'de-thi'),
 ('De_on_tap_HK1_Toan10_Vinh1_ma202.tex', 10, 'Ôn tập cuối học kì I', 'Bộ đề ôn tập học kì 1 Toán 10 (Vinh 1) – Mã đề 202', 'de-thi'),
 ('De_on_tap_HK1_Toan10_Vinh1_ma203.tex', 10, 'Ôn tập cuối học kì I', 'Bộ đề ôn tập học kì 1 Toán 10 (Vinh 1) – Mã đề 203', 'de-thi'),
 ('De_on_tap_HK1_Toan10_Vinh1_ma204.tex', 10, 'Ôn tập cuối học kì I', 'Bộ đề ôn tập học kì 1 Toán 10 (Vinh 1) – Mã đề 204', 'de-thi'),
 ('De_on_tap_HK1_Toan10_Vinh2_ma101.tex', 10, 'Ôn tập cuối học kì I', 'Bộ đề ôn tập học kì 1 Toán 10 (Vinh 2) – Mã đề 101', 'de-thi'),
 ('De_on_tap_HK1_Toan10_Vinh2_ma102.tex', 10, 'Ôn tập cuối học kì I', 'Bộ đề ôn tập học kì 1 Toán 10 (Vinh 2) – Mã đề 102', 'de-thi'),
 ('De_on_tap_HK1_Toan10_Vinh2_ma103.tex', 10, 'Ôn tập cuối học kì I', 'Bộ đề ôn tập học kì 1 Toán 10 (Vinh 2) – Mã đề 103', 'de-thi'),
 ('De_on_tap_HK1_Toan10_Vinh2_ma104.tex', 10, 'Ôn tập cuối học kì I', 'Bộ đề ôn tập học kì 1 Toán 10 (Vinh 2) – Mã đề 104', 'de-thi'),
 ('Loi_giai_tu_luan_vecto_Toan10.tex', 10, 'Vectơ và tọa độ trong mặt phẳng', 'Tự luận Vectơ & Tọa độ – có lời giải', 'loi-giai'),
 ('Trac_nghiem_menh_de_Toan10.tex', 10, 'Mệnh đề và tập hợp', 'Trắc nghiệm Mệnh đề', 'co-ban'),
 ('Trac_nghiem_tap_hop_Toan10.tex', 10, 'Mệnh đề và tập hợp', 'Trắc nghiệm Tập hợp và các phép toán', 'co-ban'),
 ('Trac_nghiem_vecto_Toan10.tex', 10, 'Vectơ', 'Trắc nghiệm Vectơ – luyện tập cơ bản', 'co-ban'),
 ('Trac_nghiem_do_phan_tan_Toan10.tex', 10, 'Số đặc trưng đo độ phân tán', 'Trắc nghiệm độ phân tán – đa dạng', 'co-ban'),
 ('Trac_nghiem_do_phan_tan_co_ban_Toan10.tex', 10, 'Số đặc trưng đo độ phân tán', 'Trắc nghiệm độ phân tán – cơ bản', 'co-ban'),
 ('Trac_nghiem_cap_so_cong_Toan11.tex', 11, 'Cấp số cộng', 'Trắc nghiệm Cấp số cộng', 'co-ban'),
 ('Trac_nghiem_cap_so_nhan_Toan11.tex', 11, 'Cấp số nhân', 'Trắc nghiệm Cấp số nhân', 'co-ban'),
 ('De_GK1_HTK_2025_2026_Toan11.tex', 11, 'Ôn tập giữa học kì I', 'Đề kiểm tra giữa học kì I Toán 11 – THPT Huỳnh Thúc Kháng (2025–2026)', 'de-thi'),
 ('De_thi_thu_GK1_LVT_2026_2027_Toan11.tex', 11, 'Ôn tập giữa học kì I', 'Đề thi thử giữa kì I Toán 11 – ma trận THPT Lê Viết Thuật', 'de-thi'),
 ('De_thi_thu_GK1_HTK_2026_2027_Toan11_de1.tex', 11, 'Ôn tập giữa học kì I', 'Đề thi thử giữa kì I Toán 11 – ma trận THPT Huỳnh Thúc Kháng – Đề số 1', 'de-thi'),
 ('De_thi_thu_GK1_HTK_2026_2027_Toan11_de2.tex', 11, 'Ôn tập giữa học kì I', 'Đề thi thử giữa kì I Toán 11 – ma trận THPT Huỳnh Thúc Kháng – Đề số 2', 'de-thi'),
 ('De_thi_thu_GK1_HTK_2026_2027_Toan11_de3.tex', 11, 'Ôn tập giữa học kì I', 'Đề thi thử giữa kì I Toán 11 – ma trận THPT Huỳnh Thúc Kháng – Đề số 3', 'de-thi'),
 ('De_thi_thu_GK1_HTK_2026_2027_Toan11_de4.tex', 11, 'Ôn tập giữa học kì I', 'Đề thi thử giữa kì I Toán 11 – ma trận THPT Huỳnh Thúc Kháng – Đề số 4', 'de-thi'),
 ('De_on_tap_GK1_Toan11_de1.tex', 11, 'Ôn tập giữa học kì I', 'Đề ôn tập giữa kì I Toán 11 – Đề số 1', 'de-thi'),
 ('De_on_tap_GK1_Toan11_de2.tex', 11, 'Ôn tập giữa học kì I', 'Đề ôn tập giữa kì I Toán 11 – Đề số 2', 'de-thi'),
 ('De_on_tap_GK1_Toan11_de3.tex', 11, 'Ôn tập giữa học kì I', 'Đề ôn tập giữa kì I Toán 11 – Đề số 3', 'de-thi'),
 ('De_thi_thu_CKI_HTK_2026_2027_Toan11_de1.tex', 11, 'Ôn tập cuối học kì I', 'Đề thi thử cuối kì I Toán 11 – ma trận THPT Huỳnh Thúc Kháng – Đề số 1', 'de-thi'),
 ('De_thi_thu_CKI_HTK_2026_2027_Toan11_de2.tex', 11, 'Ôn tập cuối học kì I', 'Đề thi thử cuối kì I Toán 11 – ma trận THPT Huỳnh Thúc Kháng – Đề số 2', 'de-thi'),
 ('De_thi_thu_CKI_HTK_2026_2027_Toan11_de3.tex', 11, 'Ôn tập cuối học kì I', 'Đề thi thử cuối kì I Toán 11 – ma trận THPT Huỳnh Thúc Kháng – Đề số 3', 'de-thi'),
 ('De_on_tap_HK1_Toan11_de1.tex', 11, 'Ôn tập cuối học kì I', 'Đề ôn tập học kì 1 Toán 11 – Đề số 1', 'de-thi'),
 ('De_on_tap_HK1_Toan11_de2.tex', 11, 'Ôn tập cuối học kì I', 'Đề ôn tập học kì 1 Toán 11 – Đề số 2', 'de-thi'),
 ('De_on_tap_HK1_Toan11_de3.tex', 11, 'Ôn tập cuối học kì I', 'Đề ôn tập học kì 1 Toán 11 – Đề số 3', 'de-thi'),
 ('De_on_tap_HK1_Toan11_de4.tex', 11, 'Ôn tập cuối học kì I', 'Đề ôn tập học kì 1 Toán 11 – Đề số 4', 'de-thi'),
 ('De_on_tap_HK1_Toan11_de5.tex', 11, 'Ôn tập cuối học kì I', 'Đề ôn tập học kì 1 Toán 11 – Đề số 5', 'de-thi'),
 ('De_on_tap_HK1_Toan11_de6.tex', 11, 'Ôn tập cuối học kì I', 'Đề ôn tập học kì 1 Toán 11 – Đề số 6', 'de-thi'),
 ('De_on_tap_HK1_Toan11_de7.tex', 11, 'Ôn tập cuối học kì I', 'Đề ôn tập học kì 1 Toán 11 – Đề số 7', 'de-thi'),
 ('De_on_tap_HK1_Toan11_de8.tex', 11, 'Ôn tập cuối học kì I', 'Đề ôn tập học kì 1 Toán 11 – Đề số 8', 'de-thi'),
 ('Trac_nghiem_goc_luong_giac_Toan11.tex', 11, 'Giá trị lượng giác của góc lượng giác', 'Trắc nghiệm Góc lượng giác và giá trị lượng giác', 'co-ban'),
 ('Trac_nghiem_cong_thuc_luong_giac_Toan11.tex', 11, 'Công thức lượng giác', 'Trắc nghiệm Công thức lượng giác', 'co-ban'),
 ('Trac_nghiem_ham_so_luong_giac_Toan11.tex', 11, 'Hàm số lượng giác', 'Trắc nghiệm Hàm số lượng giác', 'co-ban'),
 ('Trac_nghiem_gioi_han_day_so_Toan11.tex', 11, 'Giới hạn dãy số', 'Trắc nghiệm Giới hạn dãy số', 'co-ban'),
 ('Trac_nghiem_gioi_han_day_so_nang_cao_Toan11.tex', 11, 'Giới hạn dãy số', 'Giới hạn dãy số – nâng cao', 'nang-cao'),
 ('Trac_nghiem_mau_so_lieu_ghep_nhom_Toan11.tex', 11, 'Mẫu số liệu ghép nhóm', 'Mẫu số liệu ghép nhóm – Bài 1 & 2', 'co-ban'),
 ('Trac_nghiem_so_dac_trung_ghep_nhom_de2_Toan11.tex', 11, 'Mẫu số liệu ghép nhóm', 'Số đặc trưng mẫu ghép nhóm – Đề 2', 'co-ban'),
 ('On_tap_vecto_toa_do_khong_gian_Toan12.tex', 12, 'Vectơ và tọa độ trong không gian', 'Ôn tập Vectơ & Tọa độ không gian', 'co-ban'),
 ('On_tap_vecto_khong_gian_nang_cao_Toan12.tex', 12, 'Vectơ và tọa độ trong không gian', 'Vectơ & Tọa độ không gian – nâng cao', 'nang-cao'),
 ('De_GK1_HTK_2025_2026_Toan10.tex', 10, 'Đề kiểm tra giữa học kì I', 'Đề kiểm tra giữa học kì I – THPT Huỳnh Thúc Kháng (2025 – 2026)', 'de-thi'),
 ('De_GK1_HTK_2024_2025_Toan10.tex', 10, 'Đề kiểm tra giữa học kì I', 'Đề kiểm tra giữa học kì I – THPT Huỳnh Thúc Kháng (2024 – 2025)', 'de-thi'),
 ('Chuyen_de_GK1_menh_de_Toan10.tex', 10, 'Mệnh đề', 'Chuyên đề ôn tập giữa kì I – Mệnh đề', 'co-ban'),
 ('Chuyen_de_GK1_tap_hop_Toan10.tex', 10, 'Tập hợp', 'Chuyên đề ôn tập giữa kì I – Tập hợp', 'co-ban'),
 ('Chuyen_de_GK1_tap_hop_mo_rong_Toan10.tex', 10, 'Tập hợp', 'Tập hợp – luyện tập trắc nghiệm mở rộng', 'co-ban'),
 ('Chuyen_de_GK1_bpt_bac_nhat_hai_an_Toan10.tex', 10, 'Bất phương trình bậc nhất hai ẩn', 'Chuyên đề ôn tập giữa kì I – Bất phương trình bậc nhất hai ẩn', 'co-ban'),
 ('Ung_dung_tich_phan_VDC_Toan12.tex', 12, 'Ứng dụng tích phân', 'Ứng dụng tích phân tính diện tích, thể tích – Vận dụng cao', 'nang-cao'),
 ('Chuyen_de_Tinh_don_dieu_cuc_tri_Toan12.tex', 12, 'Tính đơn điệu và cực trị của hàm số', 'Chuyên đề: Tính đơn điệu và cực trị của hàm số', 'co-ban'),
 ('Chuyen_de_GTLN_GTNN_Toan12.tex', 12, 'Giá trị lớn nhất và giá trị nhỏ nhất của hàm số', 'Chuyên đề: Giá trị lớn nhất – giá trị nhỏ nhất của hàm số', 'co-ban'),
 ('Chuyen_de_Tiem_can_Toan12.tex', 12, 'Đường tiệm cận của đồ thị hàm số', 'Chuyên đề: Đường tiệm cận của đồ thị hàm số', 'co-ban'),
 ('Chuyen_de_Khao_sat_do_thi_Toan12.tex', 12, 'Khảo sát sự biến thiên và vẽ đồ thị hàm số', 'Chuyên đề: Khảo sát sự biến thiên và vẽ đồ thị hàm số', 'co-ban'),
 ('Chuyen_de_Nguyen_ham_Toan12.tex', 12, 'Nguyên hàm', 'Chuyên đề: Nguyên hàm', 'co-ban'),
 ('Chuyen_de_Nguyen_ham_thuc_te_Toan12.tex', 12, 'Nguyên hàm – bài toán thực tế', 'Nguyên hàm – bài toán thực tế (chuyển động, tăng trưởng, kinh tế)', 'co-ban'),
 ('De_HK1_Chuyen_DHV_2025_2026_Toan12.tex', 12, 'Đề kiểm tra học kì I', 'Đề kiểm tra học kì I – THPT Chuyên Đại học Vinh (2025 – 2026)', 'de-thi'),
 ('De_GK1_HTK_2024_2025_Toan12.tex', 12, 'Đề kiểm tra giữa học kì I', 'Đề kiểm tra giữa học kì I – THPT Huỳnh Thúc Kháng (2024 – 2025)', 'de-thi'),
 ('De_KSCL_HK1_Toan12_de1.tex', 12, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 12 – Đề số 1', 'de-thi'),
 ('De_KSCL_HK1_Toan12_de2.tex', 12, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 12 – Đề số 2', 'de-thi'),
 ('De_KSCL_HK1_Toan12_de3.tex', 12, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 12 – Đề số 3', 'de-thi'),
 ('De_KSCL_HK1_Toan12_de4.tex', 12, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 12 – Đề số 4', 'de-thi'),
 ('De_KSCL_HK1_Toan12_de5.tex', 12, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 12 – Đề số 5', 'de-thi'),
 ('De_KSCL_HK1_Toan12_de6.tex', 12, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 12 – Đề số 6', 'de-thi'),
 ('De_KSCL_HK1_Toan12_de7.tex', 12, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 12 – Đề số 7', 'de-thi'),
 ('De_KSCL_HK1_Toan12_de8.tex', 12, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 12 – Đề số 8', 'de-thi'),
 ('De_thi_thu_CKI_HTK_2026_2027_de1_Toan10.tex', 10, 'Ôn tập cuối học kì I', 'Đề thi thử học kì 1 Toán 10 – Đề số 1', 'de-thi'),
 ('De_thi_thu_CKI_HTK_2026_2027_de2_Toan10.tex', 10, 'Ôn tập cuối học kì I', 'Đề thi thử học kì 1 Toán 10 – Đề số 2', 'de-thi'),
 ('De_thi_thu_CKI_HTK_2026_2027_de3_Toan10.tex', 10, 'Ôn tập cuối học kì I', 'Đề thi thử học kì 1 Toán 10 – Đề số 3', 'de-thi'),
 ('De_thi_thu_CKI_HTK_2026_2027_de4_Toan10.tex', 10, 'Ôn tập cuối học kì I', 'Đề thi thử học kì 1 Toán 10 – Đề số 4', 'de-thi'),
 ('De_thi_thu_CKI_HTK_2026_2027_de5_Toan10.tex', 10, 'Ôn tập cuối học kì I', 'Đề thi thử học kì 1 Toán 10 – Đề số 5', 'de-thi'),
 ('Bai_tap_tu_luan_Toan9_B01.tex', 9, 'Khái niệm phương trình và hệ hai phương trình bậc nhất hai ẩn', 'Bài tập tự luận: Khái niệm phương trình và hệ hai phương trình bậc nhất hai ẩn', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B02.tex', 9, 'Giải hệ hai phương trình bậc nhất hai ẩn', 'Bài tập tự luận: Giải hệ hai phương trình bậc nhất hai ẩn', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B03.tex', 9, 'Giải bài toán bằng cách lập hệ phương trình', 'Bài tập tự luận: Giải bài toán bằng cách lập hệ phương trình', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B04.tex', 9, 'Phương trình quy về phương trình bậc nhất một ẩn', 'Bài tập tự luận: Phương trình quy về phương trình bậc nhất một ẩn', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B05.tex', 9, 'Bất đẳng thức và tính chất', 'Bài tập tự luận: Bất đẳng thức và tính chất', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B06.tex', 9, 'Bất phương trình bậc nhất một ẩn', 'Bài tập tự luận: Bất phương trình bậc nhất một ẩn', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B07.tex', 9, 'Căn bậc hai và căn thức bậc hai', 'Bài tập tự luận: Căn bậc hai và căn thức bậc hai', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B08.tex', 9, 'Khai căn bậc hai với phép nhân và phép chia', 'Bài tập tự luận: Khai căn bậc hai với phép nhân và phép chia', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B09.tex', 9, 'Biến đổi đơn giản và rút gọn biểu thức chứa căn thức bậc hai', 'Bài tập tự luận: Biến đổi đơn giản và rút gọn biểu thức chứa căn thức bậc hai', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B10.tex', 9, 'Căn bậc ba và căn thức bậc ba', 'Bài tập tự luận: Căn bậc ba và căn thức bậc ba', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B11.tex', 9, 'Tỉ số lượng giác của góc nhọn', 'Bài tập tự luận: Tỉ số lượng giác của góc nhọn', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B12.tex', 9, 'Một số hệ thức giữa cạnh, góc trong tam giác vuông và ứng dụng', 'Bài tập tự luận: Một số hệ thức giữa cạnh, góc trong tam giác vuông và ứng dụng', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B20.tex', 9, 'Định lí Viète và ứng dụng', 'Bài tập tự luận: Định lí Viète và ứng dụng', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B21.tex', 9, 'Giải bài toán bằng cách lập phương trình', 'Bài tập tự luận: Giải bài toán bằng cách lập phương trình', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B29.tex', 9, 'Tứ giác nội tiếp', 'Bài tập tự luận: Tứ giác nội tiếp', 'co-ban'),
 ('Bai_tap_tu_luan_Toan9_B31.tex', 9, 'Hình trụ và hình nón', 'Bài tập tự luận: Hình trụ và hình nón', 'co-ban'),
 ('De_on_tap_HK1_Toan9_de1.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 1', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de2.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 2', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de3.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 3', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de4.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 4', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de5.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 5', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de6.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 6', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de7.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 7', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de8.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 8', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de9.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 9', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de10.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 10', 'de-thi'),
 ('De_on_tap_HK1_Toan9_de11.tex', 9, 'Ôn tập học kì I', 'Đề ôn tập học kì 1 Toán 9 – Đề số 11', 'de-thi'),
 ('De_thi_thu_vao10_dangthaimai.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Đặng Thai Mai – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_hht.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Hà Huy Tập – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_hloc.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Hưng Lộc (lần 1) – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_hungloc_2.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Hưng Lộc (lần 2) – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_hungloc_3.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Hưng Lộc (lần 3) – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_leloi.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Lê Lợi (lần 1) – năm học 2026–2027', 'de-thi'),
 ('De_thi_thu_vao10_leloi_3.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Lê Lợi (lần 3) – năm học 2026–2027', 'de-thi'),
 ('De_thi_thu_vao10_nghiphong.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Nghi Phong (lần 2) – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_nghiphong_2.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Nghi Phong (lần 3) – năm học 2026–2027', 'de-thi'),
 ('De_thi_thu_vao10_nghiphu.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Nghi Phú – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_thaihoa.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – Phường Thái Hòa (lần 2) – năm học 2026–2027', 'de-thi'),
 ('De_thi_thu_vao10_thaihoa_3.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – Phường Thái Hòa (lần 3) – năm học 2026–2027', 'de-thi'),
 ('De_thi_thu_vao10_thanhvinh.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – Phường Thành Vinh (lần 2) – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_thsp.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Thực hành Sư phạm – ĐH Vinh (lần 1) – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_trungdo.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Trung Đô – năm học 2026–2027', 'de-thi'),
 ('De_thi_thu_vao10_truongthi.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Trường Thi – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_truongvinh.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – Phường Trường Vinh – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_vinhhung.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – Phường Vinh Hưng (lần 2) – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_hungdung.tex', 9, 'Thi thử vào lớp 10', 'Đề thi khảo sát chất lượng lớp 9 môn Toán – THCS Hưng Dũng – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_yenthanh.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – Yên Thành (khảo sát cuối năm) – năm học 2025–2026', 'de-thi'),
 ('De_thi_thu_vao10_benthuy.tex', 9, 'Thi thử vào lớp 10', 'Đề thi thử vào lớp 10 môn Toán – THCS Bến Thủy – năm học 2025–2026', 'de-thi'),
 ('De_GK1_LVT_2025_2026_Toan12.tex', 12, 'Đề kiểm tra giữa học kì I', 'Đề kiểm tra giữa học kì I – THPT Lê Viết Thuật (2025 – 2026)', 'de-thi'),
 ('Tong_hop_thi_thu_2026_Toan12_B01.tex', 12, 'Tính đơn điệu và cực trị của hàm số', 'Tổng hợp đề thi thử 2026: Tính đơn điệu và cực trị của hàm số', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B02.tex', 12, 'Giá trị lớn nhất và giá trị nhỏ nhất của hàm số', 'Tổng hợp đề thi thử 2026: Giá trị lớn nhất và giá trị nhỏ nhất của hàm số', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B03.tex', 12, 'Đường tiệm cận của đồ thị hàm số', 'Tổng hợp đề thi thử 2026: Đường tiệm cận của đồ thị hàm số', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B04.tex', 12, 'Khảo sát sự biến thiên và vẽ đồ thị của hàm số', 'Tổng hợp đề thi thử 2026: Khảo sát sự biến thiên và vẽ đồ thị của hàm số', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B05.tex', 12, 'Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn', 'Tổng hợp đề thi thử 2026: Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B06.tex', 12, 'Vectơ trong không gian', 'Tổng hợp đề thi thử 2026: Vectơ trong không gian', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B07.tex', 12, 'Hệ trục tọa độ trong không gian', 'Tổng hợp đề thi thử 2026: Hệ trục tọa độ trong không gian', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B08.tex', 12, 'Biểu thức tọa độ của các phép toán vectơ', 'Tổng hợp đề thi thử 2026: Biểu thức tọa độ của các phép toán vectơ', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B09.tex', 12, 'Khoảng biến thiên và khoảng tứ phân vị', 'Tổng hợp đề thi thử 2026: Khoảng biến thiên và khoảng tứ phân vị', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B10.tex', 12, 'Phương sai và độ lệch chuẩn', 'Tổng hợp đề thi thử 2026: Phương sai và độ lệch chuẩn', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B11.tex', 12, 'Nguyên hàm', 'Tổng hợp đề thi thử 2026: Nguyên hàm', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B12.tex', 12, 'Tích phân', 'Tổng hợp đề thi thử 2026: Tích phân', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B13.tex', 12, 'Ứng dụng hình học của tích phân', 'Tổng hợp đề thi thử 2026: Ứng dụng hình học của tích phân', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B14.tex', 12, 'Phương trình mặt phẳng', 'Tổng hợp đề thi thử 2026: Phương trình mặt phẳng', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B15.tex', 12, 'Phương trình đường thẳng trong không gian', 'Tổng hợp đề thi thử 2026: Phương trình đường thẳng trong không gian', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B17.tex', 12, 'Phương trình mặt cầu', 'Tổng hợp đề thi thử 2026: Phương trình mặt cầu', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B18.tex', 12, 'Xác suất có điều kiện', 'Tổng hợp đề thi thử 2026: Xác suất có điều kiện', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B19.tex', 12, 'Công thức xác suất toàn phần và công thức Bayes', 'Tổng hợp đề thi thử 2026: Công thức xác suất toàn phần và công thức Bayes', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B20.tex', 12, 'Hàm số lượng giác và phương trình lượng giác', 'Tổng hợp đề thi thử 2026: Hàm số lượng giác và phương trình lượng giác', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B21.tex', 12, 'Cấp số cộng và cấp số nhân', 'Tổng hợp đề thi thử 2026: Cấp số cộng và cấp số nhân', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B22.tex', 12, 'Hàm số mũ và hàm số lôgarit', 'Tổng hợp đề thi thử 2026: Hàm số mũ và hàm số lôgarit', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B23.tex', 12, 'Quan hệ vuông góc, góc và khoảng cách trong không gian', 'Tổng hợp đề thi thử 2026: Quan hệ vuông góc, góc và khoảng cách trong không gian', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B24.tex', 12, 'Thể tích khối đa diện', 'Tổng hợp đề thi thử 2026: Thể tích khối đa diện', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B25.tex', 12, 'Tổ hợp và xác suất cổ điển', 'Tổng hợp đề thi thử 2026: Tổ hợp và xác suất cổ điển', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B26.tex', 12, 'Đạo hàm và tiếp tuyến', 'Tổng hợp đề thi thử 2026: Đạo hàm và tiếp tuyến', 'co-ban'),
 ('Tong_hop_thi_thu_2026_Toan12_B27.tex', 12, 'Số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm', 'Tổng hợp đề thi thử 2026: Số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm', 'co-ban'),
]

CKI_TOPIC = {
 'tn': ['Mệnh đề', 'Giá trị lượng giác', 'Vectơ', 'Vectơ', 'Vectơ', 'Tọa độ vectơ', 'Tích vô hướng', 'Tích vô hướng',
        'Số gần đúng và sai số', 'Số gần đúng và sai số', 'Số đặc trưng đo xu thế trung tâm', 'Số đặc trưng đo độ phân tán'],
 'ds': ['Hệ bất phương trình bậc nhất hai ẩn', 'Vectơ', 'Tọa độ vectơ', 'Số đặc trưng đo độ phân tán'],
 'tln': ['Tập hợp', 'Hệ bất phương trình bậc nhất hai ẩn', 'Hệ thức lượng trong tam giác', 'Vectơ', 'Tọa độ vectơ', 'Số đặc trưng đo độ phân tán'],
}
NB_MD = {1,2,3,4,6,7,9,10,11,13,16,17,19,22,26}
NB_TH = {1,2,3,5,9,10,11,12,13,14,15,20,21,22,26,31,35,36}
LEVOV = {'Trac_nghiem_menh_de_Toan10.tex': lambda n: 'NB' if n in NB_MD else 'TH',
         'Trac_nghiem_tap_hop_Toan10.tex': lambda n: 'NB' if n in NB_TH else ('VD' if n in (30, 39, 40) else 'TH')}
NB_VT = {1,2,3,4,5,9,10,11,12,13,18,19,20,25,26,28,33,35}
LEVOV['Trac_nghiem_vecto_Toan10.tex'] = lambda n: 'NB' if n in NB_VT else ('VD' if n in (8, 32, 40) else 'TH')
CKI_LEVEL = {'tn': ['NB','NB','NB','TH','TH','NB','NB','TH','NB','NB','NB','TH'], 'ds': ['TH']*4, 'tln': ['TH','VD','VD','VD','VD','VD']}

# ---------------- TikZ -> SVG ----------------
PRE = r'''\documentclass[border=4pt]{standalone}
\usepackage{fontspec}\usepackage{amsmath,amssymb}\usepackage{tikz}\usetikzlibrary{calc,patterns,arrows,arrows.meta,angles,quotes}\usepackage{pgfplots}\pgfplotsset{compat=1.18}\usepackage{tkz-tab}
\definecolor{myviolet}{RGB}{90,0,110}\definecolor{lightgraybg}{RGB}{240,240,240}
\tikzset{diem/.style={circle,fill,inner sep=1.2pt}}
\usetikzlibrary{decorations.markings,decorations.pathmorphing}
\tikzset{soi xich/.style={decoration={markings,mark=between positions 0 and 1 step 5.5pt with {\draw[thick, gray!55!black, fill=white] (-2.2pt,-1.2pt) rectangle (2.2pt,1.2pt);\draw[very thick, black!80] (1.6pt,0) -- (4.2pt,0);}},postaction={decorate}}}
\graphicspath{{IMGDIR/}}
\newcommand{\goc}[3]{\path ($(#1)!0.18cm!(#2)$) coordinate (g1) ($(#1)!0.18cm!(#3)$) coordinate (g2); \draw (g1) -- ($(g1)+(g2)-(#1)$) -- (g2);}
\begin{document}
'''
PRE = PRE.replace('IMGDIR', os.path.abspath(os.path.join(SRC, 'img')).replace(os.sep, '/'))
figcache = {}
def tikz_svg(code):
    h = hashlib.md5(code.encode()).hexdigest()[:10]
    if h in figcache: return figcache[h]
    d = f'{FIG}/{h}'
    if not os.path.exists(d + '.svg'):
        open(d + '.tex', 'w').write(PRE + code + '\n\\end{document}\n')
        subprocess.run(['xelatex', '-interaction=nonstopmode', '-output-directory', FIG, d + '.tex'], capture_output=True)
        if os.path.exists(d + '.pdf'):
            subprocess.run(['pdftocairo', '-svg', d + '.pdf', d + '.svg'], capture_output=True)
    if os.path.exists(d + '.svg') and os.path.getsize(d + '.svg') > 250000 and os.path.exists(d + '.pdf'):
        # hình có tô gạch (pattern) làm SVG rất nặng -> dùng ảnh PNG nét cao
        if not os.path.exists(d + '.png'):
            subprocess.run(['pdftoppm', '-r', '220', '-png', '-singlefile', d + '.pdf', d], capture_output=True)
            try:
                from PIL import Image
                im = Image.open(d + '.png').convert('RGB').quantize(colors=64)
                im.save(d + '.png', optimize=True)
            except Exception:
                pass
        figcache[h] = 'data:image/png;base64,' + base64.b64encode(open(d + '.png', 'rb').read()).decode()
    elif os.path.exists(d + '.svg'):
        svg = open(d + '.svg').read()
        svg = re.sub(r'<\?xml[^>]*\?>', '', svg).strip()
        # thu gọn SVG: làm tròn toạ độ 2 chữ số, bỏ khoảng trắng; mã hoá %-URL (nhẹ hơn base64, nén gzip tốt hơn)
        svg = re.sub(r'(\d+\.\d{2})\d+', r'\1', svg)
        svg = re.sub(r'>\s+<', '><', svg)
        svg = re.sub(r'\s{2,}', ' ', svg).replace('"', "'")
        from urllib.parse import quote
        uri = 'data:image/svg+xml,' + quote(svg, safe=" /=:;,.-+()'!*~_?&@$[]{}|^`")
        figcache[h] = uri
    else:
        figcache[h] = None
        print('FIG FAIL', h, file=sys.stderr)
    return figcache[h]

# ---------------- ảnh chèn bằng \includegraphics{attach/...} ----------------
ATT = os.path.join(SRC, 'attach')
def attach_uri(path):
    base = os.path.splitext(os.path.basename(path.strip()))[0]
    for ext, mime in (('.svg', 'image/svg+xml'), ('.jpg', 'image/jpeg'), ('.png', 'image/png')):
        f = os.path.join(ATT, base + ext)
        if os.path.exists(f):
            data = open(f, 'rb').read()
            if ext == '.svg': data = re.sub(rb'<\?xml[^>]*\?>', b'', data).strip()
            return f'data:{mime};base64,' + base64.b64encode(data).decode()
    pdf = os.path.join(ATT, base + '.pdf')
    if os.path.exists(pdf):
        subprocess.run(['pdftocairo', '-svg', pdf, os.path.join(ATT, base + '.svg')], capture_output=True)
        if os.path.exists(os.path.join(ATT, base + '.svg')): return attach_uri(path)
    print('IMG MISSING', path, file=sys.stderr)
    return None

# ---------------- LaTeX -> HTML ----------------
def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

def find_braced(s, i):
    # s[i] == '{' ; return index after matching }
    depth = 0
    for j in range(i, len(s)):
        if s[j] == '{': depth += 1
        elif s[j] == '}':
            depth -= 1
            if depth == 0: return j
    return len(s) - 1

def tabular_html(body):
    body = re.sub(r'\\hline', '', body)
    rows = [r.strip() for r in re.split(r'\\\\(?:\[[^\]]*\])?', body) if r.strip()]
    out = []
    for r in rows:
        cells = [(block_html(c.strip()) if '\\begin{tikzpicture}' in c else inline(c.strip())) for c in split_amp(r)]
        out.append('<tr>' + ''.join(f'<td>{c}</td>' for c in cells) + '</tr>')
    return '<div class="tbw"><table class="tb">' + ''.join(out) + '</table></div>'

def split_amp(r):
    parts, depth, cur, inmath = [], 0, '', False
    for ch in r:
        if ch == '$': inmath = not inmath
        if ch == '{': depth += 1
        if ch == '}': depth -= 1
        if ch == '&' and depth == 0 and not inmath:
            parts.append(cur); cur = ''
        else: cur += ch
    parts.append(cur)
    return parts

def text_cmds(s):
    # s already escaped; convert text-mode commands, leave math alone
    out, i = [], 0
    pieces = re.split(r'(\$\$.*?\$\$|\$.*?\$|\\\[.*?\\\])', s, flags=re.S)
    for k, p in enumerate(pieces):
        if k % 2 == 1:
            out.append(p); continue
        p = re.sub(r'\\textbf\{([^{}]*)\}', r'<b>\1</b>', p)
        p = re.sub(r'\\textit\{([^{}]*)\}', r'<i>\1</i>', p)
        p = re.sub(r'\\emph\{([^{}]*)\}', r'<i>\1</i>', p)
        p = p.replace('\\ldots{}', '…').replace('\\ldots', '…').replace('\\dots', '…')
        p = p.replace('---', '—').replace('--', '–').replace('\\%', '%').replace('~', '&nbsp;')
        p = re.sub(r'\\(noindent|hfill|centering|par|medskip|smallskip|bigskip|newpage)\b', ' ', p)
        p = p.replace('\\\\', '<br>').replace("``", '“').replace("''", '”')
        p = re.sub(r'\\(small|large|Large|normalsize|bfseries|itshape)\b', '', p)
        p = p.replace('{', '').replace('}', '')
        out.append(p)
    return ''.join(out)

def inline(s):
    return text_cmds(esc(s))

def block_html(s):
    """convert a block of latex (stem) to html"""
    s = s.strip()
    out = []
    pos = 0
    pat = re.compile(r'\\begin\{(center|tikzpicture|tabular|enumerate)\}|\\includegraphics(?:\[[^\]]*\])?\{([^}]*)\}')
    while True:
        m = pat.search(s, pos)
        if not m:
            out.append(inline(s[pos:])); break
        out.append(inline(s[pos:m.start()]))
        if m.group(2) is not None:
            uri = attach_uri(m.group(2))
            out.append(f'<figure class="fg"><img alt="Hình vẽ" src="{uri}"></figure>' if uri else '<div class="fgx">[Hình ảnh]</div>')
            pos = m.end(); continue
        env = m.group(1)
        # find matching end (handle nesting of same env)
        depth, j = 0, m.start()
        rx = re.compile(r'\\(begin|end)\{' + env + r'\}')
        for mm in rx.finditer(s, m.start()):
            depth += 1 if mm.group(1) == 'begin' else -1
            if depth == 0:
                end = mm.end(); inner = s[m.end():mm.start()]; break
        else:
            end = len(s); inner = s[m.end():]
        if env == 'center':
            out.append('<div class="ctr">' + block_html(inner) + '</div>')
        elif env == 'tikzpicture':
            code = s[m.start():end]
            uri = tikz_svg(code)
            out.append(f'<figure class="fg"><img alt="Hình vẽ" src="{uri}"></figure>' if uri else '<div class="fgx">[Hình vẽ TikZ]</div>')
        elif env == 'tabular':
            inner2 = re.sub(r'^\{[^}]*\}', '', inner.strip(), count=1)
            out.append(tabular_html(inner2))
        elif env == 'enumerate':
            mc = re.match(r'^\[cols=(\d)\]', inner.strip())
            inner2 = re.sub(r'^\[[^\]]*\]', '', inner.strip(), count=1)
            items = [x for x in re.split(r'\\item\b', inner2)][1:]
            out.append(f'<ol class="sub{" c"+mc.group(1) if mc else ""}">' + ''.join('<li>' + block_html(x) + '</li>' for x in items) + '</ol>')
        pos = end
    h = ''.join(out)
    h = re.sub(r'(\s*\n\s*){2,}', '<br>', h)
    return h.strip()

# ---------------- structure parsing ----------------
def split_items(body):
    """split enumerate body into top-level items (raw text)"""
    items, depth, cur, started = [], 0, [], False
    tok = re.compile(r'\\begin\{enumerate\}|\\end\{enumerate\}|\\item\b')
    pos = 0
    for m in tok.finditer(body):
        t = m.group(0)
        if t == '\\begin{enumerate}': depth += 1
        elif t == '\\end{enumerate}': depth -= 1
        elif depth == 0:
            if started: items.append(body[pos:m.start()])
            started = True; pos = m.end()
    if started: items.append(body[pos:])
    return items

def strip_comments(s):
    return re.sub(r'(?<!\\)%.*', '', s)

def parse_item(raw, sec):
    q = {}
    ds_ans = re.findall(r'\\yitem\{.*?\}\s*%\s*(Đ|S)\b', raw)
    km = re.search(r'%\s*ĐA:\s*([A-D])', raw)
    if km: q['_key'] = km.group(1)
    clean = strip_comments(raw)
    gsol = None
    if '\\textbf{Lời giải.}' in clean and ('\\begin{tn}' in clean or '\\begin{dsaibang}' in clean or '\\dapan' in clean):
        clean, gsol = clean.split('\\textbf{Lời giải.}', 1)
        gsol = gsol.strip()
    if '\\begin{tn}' in clean:
        m = re.search(r'\\begin\{tn\}(\((\d)\))?(.*?)\\end\{tn\}', clean, re.S)
        stem = clean[:m.start()]
        cols = int(m.group(2)) if m.group(2) else 4
        opts = [o.strip() for o in re.split(r'\\task\b', m.group(3))[1:]]
        q.update(type='tn', stem_tex=stem.strip(), opts_tex=opts, cols=cols)
    elif '\\begin{dsaibang}' in clean:
        m = re.search(r'\\begin\{dsaibang\}(.*?)\\end\{dsaibang\}', clean, re.S)
        stem = clean[:m.start()]
        st = []
        body = m.group(1); i = 0
        while True:
            k = body.find('\\yitem{', i)
            if k < 0: break
            e = find_braced(body, k + 6)
            st.append(body[k + 7:e].strip()); i = e + 1
        q.update(type='ds', stem_tex=stem.strip(), opts_tex=st, ans=ds_ans if len(ds_ans) == len(st) else None)
    elif '\\dapan' in clean:
        m = re.search(r'\\dapan(\{([^}]*)\})?', clean)
        q.update(type='tln', stem_tex=clean[:m.start()].strip(), ans=(m.group(2) if m.group(1) else None))
    else:
        sol = None
        if '\\textbf{Lời giải.}' in clean:
            a, b = clean.split('\\textbf{Lời giải.}', 1)
            clean, sol = a, b
        q.update(type='tl', stem_tex=clean.strip(), sol_tex=sol.strip() if sol else None)
    if gsol: q['sol_tex'] = gsol
    return q

def header_type(line):
    L = line
    if 'PHẦN IV' in L or ('PHẦN' in L and re.search(r'tự luận', L, re.I)): return 'tl'
    if 'PHẦN III' in L: return 'tln'
    if 'PHẦN II' in L and ('đúng sai' in L): return 'ds'
    if 'PHẦN II' in L and 'TỰ LUẬN' in L: return 'tl'
    if 'PHẦN I.' in L or 'PHẦN I ' in L: return 'tn'
    if 'PHẦN A' in L or 'PHẦN B' in L: return 'tl'
    return None

def subtopic_from(line):
    m = re.match(r'\s*%\s*[-=]{4,}\s*(.+?)\s*[-=]{4,}\s*$', line)
    if m and re.search(r'[A-Za-zÀ-ỹ]', m.group(1)):
        t = m.group(1).strip()
        t = t[0] + t[1:].lower() if t.isupper() else t
        return t.replace('trên r', 'trên ℝ').replace('với mọi, tồn tại', '“với mọi”, “tồn tại”')
    m = re.search(r'\\section\*\{(.+?)\}', line)
    if m:
        t = re.sub(r'\s*--.*', '', m.group(1)); return t[0] + t[1:].lower()
    m = re.search(r'\{\\large\\bfseries (BÀI \d\..*?)\}', line)
    if m:
        t = m.group(1); return t[:6] + t[6:].lower()
    return None

def parse_keys(lines):
    """parse answer key comment lines -> list of tn groups, list of tln answers"""
    groups, tln = [], []
    cur = None; in3 = False
    for L in lines:
        t = L.lstrip('%').strip()
        if re.search(r'PHẦN III|Phần III', t): in3 = True
        if re.search(r'PHẦN II\b|Phần II\b', t) and not re.search(r'III', t): in3 = False
        pairs = re.findall(r'\b(\d+)([A-D])\b', t)
        if pairs:
            for n, a in pairs:
                if int(n) == 1 or cur is None:
                    cur = {}; groups.append(cur)
                cur[int(n)] = a
            continue
        if in3:
            body = re.sub(r'^(PHẦN III|Phần III)\s*:?', '', t).strip()
            if '|' in body or re.match(r'^\d+\)', body):
                for part in body.split('|'):
                    part = re.sub(r'^\s*\d+\)\s*', '', part).strip()
                    if part: tln.append(part)
    return groups, tln

def level_guess(q, kind, idx, n):
    s = q['stem_tex']
    if q['type'] == 'ds': return 'TH'
    if q['type'] == 'tln': return 'VD' if kind == 'nang-cao' else 'TH'
    if q['type'] == 'tl': return 'VD' if kind != 'co-ban' else 'TH'
    has_num = re.search(r'\d', re.sub(r'\$[^$]*\$', lambda m: m.group(0) if re.search(r'\d', m.group(0)) else '', s))
    if kind == 'nang-cao':
        return 'TH' if idx < n * 0.35 else 'VD'
    if not has_num or re.search(r'được gọi là|là\s*$|khẳng định nào|công thức|Phát biểu', s, re.I) and len(s) < 260:
        return 'NB'
    return 'TH'

def kw_topic(topic, stem):
    if topic.startswith('Vectơ và tọa độ trong không gian'):
        if 'Oxyz' in stem or 'tọa độ' in stem.lower(): return 'Tọa độ trong không gian'
        return 'Vectơ trong không gian'
    return None

def build():
    exams, questions = [], []
    for fname, grade, topic, title, kind in FILES:
        text = open(os.path.join(SRC, fname), encoding='utf-8').read()
        lines = text.split('\n')
        # split exams (CKI 5 đề)
        chunks = []
        if 'ĐỀ SỐ' in text:
            idxs = [i for i, L in enumerate(lines) if re.search(r'ĐỀ SỐ \d', L) and L.strip().startswith('%') is False]
            idxs = [i for i in idxs]
            starts = []
            for i in idxs:
                # include preceding comment banner
                j = i
                while j > 0 and (lines[j-1].strip().startswith('%') or lines[j-1].strip() == '' or lines[j-1].strip().startswith('\\begin{center}') or lines[j-1].strip().startswith('\\newpage')):
                    j -= 1
                starts.append(i)
            starts = sorted(set(starts))
            bounds = starts + [len(lines)]
            for k in range(len(starts)):
                s0 = starts[k]
                # back up to banner start
                b = s0
                while b > 0 and not lines[b-1].strip().startswith('\\newpage') and b > (bounds[k-1] if k else 0):
                    if lines[b-1].strip().startswith('%#####') and lines[b-2].strip().startswith('%') if b >= 2 else False:
                        pass
                    b -= 1
                chunks.append((k + 1, '\n'.join(lines[b:bounds[k+1]])))
        else:
            chunks = [(0, text)]
        for num, chunk in chunks:
            eid = re.sub(r'[^a-z0-9]+', '-', fname.lower().replace('.tex', '')).strip('-') + (f'-de{num}' if num else '')
            etitle = title + (f' – Đề số {num}' if num else '')
            clines = chunk.split('\n')
            # answer key lines
            key_lines = []
            ki = None
            for i, L in enumerate(clines):
                if re.search(r'ĐÁP ÁN', L) and L.strip().startswith('%'):
                    ki = i
                if ki is not None and L.strip().startswith('%'):
                    key_lines.append(L)
                elif ki is not None and L.strip() and not L.strip().startswith('%'):
                    ki = None
            tn_groups, tln_keys = parse_keys(key_lines)
            # walk sections
            sec = 'tn'; sub = None; sections = []
            i = 0; tn_count = 0; tln_idx = 0
            while i < len(clines):
                L = clines[i]
                ht = header_type(L) if ('\\textbf' in L or '\\section' in L) else None
                if ht: sec = ht
                st = subtopic_from(L)
                if st and 'ĐÁP ÁN' not in st and 'TRẮC NGHIỆM' not in st.upper()[:12]: sub = st
                if L.strip().startswith('\\begin{enumerate}'):
                    depth = 0; j = i; buf = []
                    while j < len(clines):
                        depth += clines[j].count('\\begin{enumerate}') - clines[j].count('\\end{enumerate}')
                        buf.append(clines[j])
                        if depth == 0: break
                        j += 1
                    raw = '\n'.join(buf)
                    raw = raw[raw.index('\n') + 1: raw.rindex('\\end{enumerate}')]
                    # subtopic markers inside: track per item
                    items = split_items(raw)
                    qs = []
                    tn_key = tn_groups[tn_count] if sec == 'tn' and tn_count < len(tn_groups) else {}
                    # locate markers before each item
                    markers = [(m.start(), subtopic_from(m.group(0))) for m in re.finditer(r'^\s*%\s*[-=]{4,}.*$', raw, re.M)]
                    item_pos = [m.start() for m in re.finditer(r'(?m)^\s*\\item\b', raw)]
                    # top-level item positions: filter by split order (approx: use first len(items))
                    top_pos = []
                    depth = 0
                    for m in re.finditer(r'\\begin\{enumerate\}|\\end\{enumerate\}|\\item\b', raw):
                        t = m.group(0)
                        if t == '\\begin{enumerate}': depth += 1
                        elif t == '\\end{enumerate}': depth -= 1
                        elif depth == 0: top_pos.append(m.start())
                    for n, it in enumerate(items):
                        q = parse_item(it, sec)
                        if sec == 'tl' and q['type'] != 'tl': pass
                        p = top_pos[n] if n < len(top_pos) else 0
                        cur_sub = sub
                        for mp, mt in markers:
                            if mp < p and mt: cur_sub = mt
                        num_q = n + 1
                        qid = f'{eid}-{sec}{num_q}'
                        q['id'] = qid; q['num'] = num_q; q['grade'] = grade
                        q['exam'] = eid
                        if q['type'] == 'tn':
                            a = tn_key.get(num_q) or q.get('_key')
                            q['ans'] = 'ABCD'.index(a) if a else None
                        if q['type'] == 'tln' and q.get('ans') is None and tln_idx < len(tln_keys):
                            q['ans'] = tln_keys[tln_idx]
                        if q['type'] == 'tln': tln_idx += 1
                        # topic
                        if fname.startswith('De_on_tap_CKI'):
                            lst = CKI_TOPIC.get(q['type'])
                            q['topic'] = lst[num_q - 1] if lst and num_q <= len(lst) else topic
                            q['sub'] = q['topic']
                            q['level'] = CKI_LEVEL[q['type']][num_q - 1] if q['type'] in CKI_LEVEL else 'TH'
                        else:
                            q['topic'] = topic
                            q['sub'] = kw_topic(topic, q['stem_tex']) or cur_sub or topic
                            if fname.startswith('De_Duong_tron') and q['type'] == 'tn':
                                _c1, _c2 = (5, 12) if 'de2' in fname else (6, 13)
                                q['sub'] = 'Mở đầu về đường tròn' if num_q <= _c1 else ('Vị trí tương đối của đường thẳng và đường tròn' if num_q <= _c2 else 'Độ dài cung, diện tích hình quạt, hình vành khuyên')
                            if fname.startswith('De_Duong_tron') and q['type'] == 'tl':
                                q['sub'] = ['Mở đầu về đường tròn','Mở đầu về đường tròn','Mở đầu về đường tròn','Vị trí tương đối của đường thẳng và đường tròn','Vị trí tương đối của đường thẳng và đường tròn','Vị trí tương đối của đường thẳng và đường tròn','Độ dài cung, diện tích hình quạt, hình vành khuyên','Độ dài cung, diện tích hình quạt, hình vành khuyên','Độ dài cung, diện tích hình quạt, hình vành khuyên','Vị trí tương đối của đường thẳng và đường tròn'][num_q-1]
                            q['level'] = LEVOV[fname](num_q) if fname in LEVOV else level_guess(q, kind, n, len(items))
                        if fname.startswith(('Trac_nghiem_mau', 'Trac_nghiem_so_dac_trung')):
                            if q['sub'].startswith('BÀI 1'): q['sub'] = 'Làm quen với mẫu số liệu ghép nhóm'
                            elif q['sub'].startswith('BÀI 2') or q['sub'] in ('=', topic):
                                lo = q['stem_tex'].lower()
                                q['sub'] = ('Phương sai, độ lệch chuẩn' if ('phương sai' in lo or 'độ lệch chuẩn' in lo) else 'Mốt' if 'mốt' in lo else 'Tứ phân vị' if ('tứ phân vị' in lo or 'q_' in lo) else 'Trung vị' if 'trung vị' in lo else 'Số trung bình' if 'trung bình' in lo else 'Ý nghĩa, so sánh, biểu đồ')
                        if q['sub'].lower().startswith('phần a'): q['sub'] = 'Tọa độ của vectơ'
                        if q['sub'].lower().startswith('phần b'): q['sub'] = 'Tích vô hướng'
                        # nhãn riêng cho từng câu:  %@ NB | tên dạng
                        tg = re.search(r'%@\s*(NB|TH|VD|VDC)\b\s*(?:\|\s*([^\n]+))?', it)
                        if tg:
                            q['level'] = tg.group(1)
                            if tg.group(2): q['sub'] = tg.group(2).strip()
                        # dependency "ở Câu N"
                        dm = re.search(r'(?:ở|của)\s+Câu\s+(\d+)', q['stem_tex'])
                        q['dep'] = f'{eid}-{sec}{dm.group(1)}' if dm else None
                        qs.append(q)
                    if sec == 'tn': tn_count += 1
                    title_sec = {'tn': 'Trắc nghiệm nhiều phương án', 'ds': 'Trắc nghiệm đúng sai', 'tln': 'Trả lời ngắn', 'tl': 'Tự luận'}[sec]
                    if sub and fname.startswith(('Trac_nghiem_mau', 'Loi_giai')):
                        title_sec = {'BÀI 1': 'Bài 1. Mẫu số liệu ghép nhóm', 'BÀI 2': 'Bài 2. Các số đặc trưng của mẫu số liệu ghép nhóm'}.get(sub[:5], sub[0].upper() + sub[1:])
                        if sub.lower().startswith('phần a'): title_sec = 'Phần A. Tọa độ của vectơ'
                        if sub.lower().startswith('phần b'): title_sec = 'Phần B. Tích vô hướng của hai vectơ'
                    sections.append({'type': sec, 'title': title_sec, 'qs': [q['id'] for q in qs]})
                    questions.extend(qs)
                    i = j
                i += 1
            exams.append({'id': eid, 'title': etitle, 'grade': grade, 'topic': topic, 'kind': kind,
                          'sections': sections, 'tex': chunk.strip() + '\n'})
    # html render
    for q in questions:
        q['stem'] = block_html(q['stem_tex'])
        if q.get('opts_tex') is not None:
            q['opts'] = [block_html(o) for o in q['opts_tex']]
        if q.get('sol_tex'):
            q['sol'] = block_html(q['sol_tex'])
        q.pop('_key', None)
        if q['type'] == 'tln' and q.get('ans'):
            q['ans_html'] = inline('$' + q['ans'] + '$') if re.match(r'^[\d,\.\-]+$', q['ans']) else inline(q['ans'])
    return exams, questions

if __name__ == '__main__':
    exams, questions = build()
    # đề gộp: ghép các phần cùng loại của nhiều đề thành một đề lớn (dùng chung câu hỏi, không tạo câu mới)
    COMPOSITE = [('de-tong-hop-on-tap-hk1-toan9', 'Đề tổng hợp ôn tập học kì 1 Toán 9', [f'de-on-tap-hk1-toan9-de{k}' for k in range(1, 5)])]
    EX = {e['id']: e for e in exams}
    for cid, ctitle, srcs in COMPOSITE:
        src = [EX[s] for s in srcs]
        secs = []
        for t in ('tn', 'ds', 'tln', 'tl'):
            ids = [i for e in src for s in e['sections'] if s['type'] == t for i in s['qs']]
            if ids: secs.append({'type': t, 'title': next(s['title'] for e in src for s in e['sections'] if s['type'] == t), 'qs': ids})
        exams.append({'id': cid, 'title': ctitle, 'grade': src[0]['grade'], 'topic': src[0]['topic'], 'kind': src[0]['kind'],
                      'sections': secs, 'tex': '\n'.join(e['tex'] for e in src)})
    from phanloai import classify
    meta, miss, ngen = classify(exams, questions)
    print('phân loại: tạo', ngen, 'đề theo bài/mức độ; câu chưa gắn bài:', len(miss), miss[:8])
    json.dump({'exams': exams, 'questions': questions, **meta}, open('../data.json', 'w', encoding='utf-8'), ensure_ascii=False)
    from collections import Counter
    print(len(exams), 'exams', len(questions), 'questions')
    print(Counter(q['type'] for q in questions))
    print('no ans', [q['id'] for q in questions if q['type'] in ('tn', 'ds', 'tln') and q.get('ans') in (None, [])][:30])
    print(Counter((q['grade'], q['sub']) for q in questions).most_common(60))
    print(Counter(q['level'] for q in questions))
    print('deps', sum(1 for q in questions if q['dep']))
    for e in exams: print(e['id'], [(s['type'], len(s['qs'])) for s in e['sections']])
