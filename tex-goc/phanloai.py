# -*- coding: utf-8 -*-
"""Phân loại đề cho Tiệp Math.

Hai cây phân loại:
  * Đề thi (tree 't'):  Lớp -> Kỳ thi -> Trường -> Năm học -> đề
  * Đề phân dạng ('p'): Lớp -> Chương -> Bài (hoặc Ôn tập chương) -> Mức độ -> đề

Chương/bài theo SGK Toán 9, 10, 11, 12 bộ Kết nối tri thức với cuộc sống (GDPT 2018).
Muốn thêm trường, năm học, kỳ thi: sửa các danh sách THI_* bên dưới.
Muốn đặt một đề vào chỗ khác: sửa PLACE (theo id đề).
"""
import re

# ------------------------------------------------------------------ SGK (KNTT)
SGK = {
 9: [
  (1, 'Phương trình và hệ hai phương trình bậc nhất hai ẩn', [(1, 'Khái niệm phương trình và hệ hai phương trình bậc nhất hai ẩn'), (2, 'Giải hệ hai phương trình bậc nhất hai ẩn'), (3, 'Giải bài toán bằng cách lập hệ phương trình')]),
  (2, 'Phương trình và bất phương trình bậc nhất một ẩn', [(4, 'Phương trình quy về phương trình bậc nhất một ẩn'), (5, 'Bất đẳng thức và tính chất'), (6, 'Bất phương trình bậc nhất một ẩn')]),
  (3, 'Căn bậc hai và căn bậc ba', [(7, 'Căn bậc hai và căn thức bậc hai'), (8, 'Khai căn bậc hai với phép nhân và phép chia'), (9, 'Biến đổi đơn giản và rút gọn biểu thức chứa căn thức bậc hai'), (10, 'Căn bậc ba và căn thức bậc ba')]),
  (4, 'Hệ thức lượng trong tam giác vuông', [(11, 'Tỉ số lượng giác của góc nhọn'), (12, 'Một số hệ thức giữa cạnh, góc trong tam giác vuông và ứng dụng')]),
  (5, 'Đường tròn', [(13, 'Mở đầu về đường tròn'), (14, 'Cung và dây của một đường tròn'), (15, 'Độ dài của cung tròn. Diện tích hình quạt tròn và hình vành khuyên'), (16, 'Vị trí tương đối của đường thẳng và đường tròn'), (17, 'Vị trí tương đối của hai đường tròn')]),
  (6, 'Hàm số y = ax² (a ≠ 0). Phương trình bậc hai một ẩn', [(18, 'Hàm số y = ax² (a ≠ 0)'), (19, 'Phương trình bậc hai một ẩn'), (20, 'Định lí Viète và ứng dụng'), (21, 'Giải bài toán bằng cách lập phương trình')]),
  (7, 'Tần số và tần số tương đối', [(22, 'Bảng tần số và biểu đồ tần số'), (23, 'Bảng tần số tương đối và biểu đồ tần số tương đối'), (24, 'Bảng tần số, tần số tương đối ghép nhóm và biểu đồ')]),
  (8, 'Xác suất của biến cố trong một số mô hình xác suất đơn giản', [(25, 'Phép thử ngẫu nhiên và không gian mẫu'), (26, 'Xác suất của biến cố liên quan tới phép thử')]),
  (9, 'Đường tròn ngoại tiếp và đường tròn nội tiếp', [(27, 'Góc nội tiếp'), (28, 'Đường tròn ngoại tiếp và đường tròn nội tiếp của một tam giác'), (29, 'Tứ giác nội tiếp'), (30, 'Đa giác đều')]),
  (10, 'Một số hình khối trong thực tiễn', [(31, 'Hình trụ và hình nón'), (32, 'Hình cầu')]),
 ],
 10: [
  (1, 'Mệnh đề và tập hợp', [(1, 'Mệnh đề'), (2, 'Tập hợp và các phép toán trên tập hợp')]),
  (2, 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn', [(3, 'Bất phương trình bậc nhất hai ẩn'), (4, 'Hệ bất phương trình bậc nhất hai ẩn')]),
  (3, 'Hệ thức lượng trong tam giác', [(5, 'Giá trị lượng giác của một góc từ 0° đến 180°'), (6, 'Hệ thức lượng trong tam giác')]),
  (4, 'Vectơ', [(7, 'Các khái niệm mở đầu'), (8, 'Tổng và hiệu của hai vectơ'), (9, 'Tích của một vectơ với một số'), (10, 'Vectơ trong mặt phẳng tọa độ'), (11, 'Tích vô hướng của hai vectơ')]),
  (5, 'Các số đặc trưng của mẫu số liệu không ghép nhóm', [(12, 'Số gần đúng và sai số'), (13, 'Các số đặc trưng đo xu thế trung tâm'), (14, 'Các số đặc trưng đo độ phân tán')]),
  (6, 'Hàm số, đồ thị và ứng dụng', [(15, 'Hàm số'), (16, 'Hàm số bậc hai'), (17, 'Dấu của tam thức bậc hai'), (18, 'Phương trình quy về phương trình bậc hai')]),
  (7, 'Phương pháp tọa độ trong mặt phẳng', [(19, 'Phương trình đường thẳng'), (20, 'Vị trí tương đối giữa hai đường thẳng. Góc và khoảng cách'), (21, 'Đường tròn trong mặt phẳng tọa độ'), (22, 'Ba đường conic')]),
  (8, 'Đại số tổ hợp', [(23, 'Quy tắc đếm'), (24, 'Hoán vị, chỉnh hợp và tổ hợp'), (25, 'Nhị thức Newton')]),
  (9, 'Tính xác suất theo định nghĩa cổ điển', [(26, 'Biến cố và định nghĩa cổ điển của xác suất'), (27, 'Thực hành tính xác suất theo định nghĩa cổ điển')]),
 ],
 11: [
  (1, 'Hàm số lượng giác và phương trình lượng giác', [(1, 'Giá trị lượng giác của góc lượng giác'), (2, 'Công thức lượng giác'), (3, 'Hàm số lượng giác'), (4, 'Phương trình lượng giác cơ bản')]),
  (2, 'Dãy số. Cấp số cộng và cấp số nhân', [(5, 'Dãy số'), (6, 'Cấp số cộng'), (7, 'Cấp số nhân')]),
  (3, 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm', [(8, 'Mẫu số liệu ghép nhóm'), (9, 'Các số đặc trưng đo xu thế trung tâm')]),
  (4, 'Quan hệ song song trong không gian', [(10, 'Đường thẳng và mặt phẳng trong không gian'), (11, 'Hai đường thẳng song song'), (12, 'Đường thẳng và mặt phẳng song song'), (13, 'Hai mặt phẳng song song'), (14, 'Phép chiếu song song')]),
  (5, 'Giới hạn. Hàm số liên tục', [(15, 'Giới hạn của dãy số'), (16, 'Giới hạn của hàm số'), (17, 'Hàm số liên tục')]),
  (6, 'Hàm số mũ và hàm số lôgarit', [(18, 'Lũy thừa với số mũ thực'), (19, 'Lôgarit'), (20, 'Hàm số mũ và hàm số lôgarit'), (21, 'Phương trình, bất phương trình mũ và lôgarit')]),
  (7, 'Quan hệ vuông góc trong không gian', [(22, 'Hai đường thẳng vuông góc'), (23, 'Đường thẳng vuông góc với mặt phẳng'), (24, 'Phép chiếu vuông góc. Góc giữa đường thẳng và mặt phẳng'), (25, 'Hai mặt phẳng vuông góc'), (26, 'Khoảng cách'), (27, 'Thể tích')]),
  (8, 'Các quy tắc tính xác suất', [(28, 'Biến cố hợp, biến cố giao, biến cố độc lập'), (29, 'Công thức cộng xác suất'), (30, 'Công thức nhân xác suất cho hai biến cố độc lập')]),
  (9, 'Đạo hàm', [(31, 'Định nghĩa và ý nghĩa của đạo hàm'), (32, 'Các quy tắc tính đạo hàm'), (33, 'Đạo hàm cấp hai')]),
 ],
 12: [
  (1, 'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số', [(1, 'Tính đơn điệu và cực trị của hàm số'), (2, 'Giá trị lớn nhất và giá trị nhỏ nhất của hàm số'), (3, 'Đường tiệm cận của đồ thị hàm số'), (4, 'Khảo sát sự biến thiên và vẽ đồ thị của hàm số'), (5, 'Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn')]),
  (2, 'Vectơ và hệ trục tọa độ trong không gian', [(6, 'Vectơ trong không gian'), (7, 'Hệ trục tọa độ trong không gian'), (8, 'Biểu thức tọa độ của các phép toán vectơ')]),
  (3, 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm', [(9, 'Khoảng biến thiên và khoảng tứ phân vị'), (10, 'Phương sai và độ lệch chuẩn')]),
  (4, 'Nguyên hàm và tích phân', [(11, 'Nguyên hàm'), (12, 'Tích phân'), (13, 'Ứng dụng hình học của tích phân')]),
  (5, 'Phương pháp tọa độ trong không gian', [(14, 'Phương trình mặt phẳng'), (15, 'Phương trình đường thẳng trong không gian'), (16, 'Công thức tính góc trong không gian'), (17, 'Phương trình mặt cầu')]),
  (6, 'Xác suất có điều kiện', [(18, 'Xác suất có điều kiện'), (19, 'Công thức xác suất toàn phần và công thức Bayes')]),
  (7, 'Ôn thi tốt nghiệp THPT – kiến thức lớp 11', [(20, 'Hàm số lượng giác và phương trình lượng giác'), (21, 'Cấp số cộng và cấp số nhân'), (22, 'Hàm số mũ và hàm số lôgarit'), (23, 'Quan hệ vuông góc, góc và khoảng cách trong không gian'), (24, 'Thể tích khối đa diện'), (25, 'Tổ hợp và xác suất cổ điển'), (26, 'Đạo hàm và tiếp tuyến'), (27, 'Số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm')]),
 ],
}
LEVELS = [('nb', 'Nhận biết', 'NB'), ('th', 'Thông hiểu', 'TH'), ('vd', 'Vận dụng', 'VD'), ('vdc', 'Vận dụng cao', 'VDC'), ('th-hop', 'Tổng hợp các mức độ', None)]

# ------------------------------------------------------------------ Đề thi
THI_KY = [('giua-ki-1', 'Đề thi giữa học kì 1'), ('hoc-ki-1', 'Đề thi học kì 1'), ('giua-ki-2', 'Đề thi giữa học kì 2'),
          ('hoc-ki-2', 'Đề thi học kì 2'), ('khao-sat', 'Đề khảo sát chất lượng'), ('thi-thu', 'Đề thi thử')]
THI_TRUONG = [('le-viet-thuat', 'THPT Lê Viết Thuật'), ('ha-huy-tap', 'THPT Hà Huy Tập'), ('huynh-thuc-khang', 'THPT Huỳnh Thúc Kháng'),
              ('chuyen-dh-vinh', 'THPT Chuyên Đại học Vinh'), ('chuyen-phan-boi-chau', 'THPT Chuyên Phan Bội Châu'),
              ('nghi-loc-1', 'THPT Nghi Lộc 1'), ('nghi-loc-3', 'THPT Nghi Lộc 3'), ('on-tap-tiep', 'Đề ôn tập')]
VAO10 = [('dang-thai-mai', 'THCS Đặng Thai Mai'), ('ha-huy-tap', 'THCS Hà Huy Tập'), ('hung-loc', 'THCS Hưng Lộc'), ('hung-dung', 'THCS Hưng Dũng'), ('le-loi', 'THCS Lê Lợi'), ('nghi-phong', 'THCS Nghi Phong'), ('nghi-phu', 'THCS Nghi Phú'), ('thai-hoa', 'Phường Thái Hòa'), ('thanh-vinh', 'Phường Thành Vinh'), ('thsp-dh-vinh', 'THCS Thực hành Sư phạm – ĐH Vinh'), ('trung-do', 'THCS Trung Đô'), ('truong-thi', 'THCS Trường Thi'), ('truong-vinh', 'Phường Trường Vinh'), ('vinh-hung', 'Phường Vinh Hưng'), ('yen-thanh', 'Yên Thành'), ('ben-thuy', 'THCS Bến Thủy')]
THI_NAM = ['2024-2025', '2025-2026', '2026-2027', '2027-2028']
# Nhánh "Đề thi thử": Lớp -> Đề thi thử -> Trường -> Giai đoạn -> Năm học
# (k, tên, các khối có giai đoạn này; None = mọi khối)
THI_GD = [('giua-ki-1', 'Giữa học kì 1', None), ('hoc-ki-1', 'Học kì 1', None), ('giua-ki-2', 'Giữa học kì 2', None),
          ('hoc-ki-2', 'Học kì 2', None), ('khao-sat', 'Khảo sát chất lượng', None),
          ('vao-10', 'Thi thử vào lớp 10', [9]), ('thpt-qg', 'Thi thử THPT Quốc gia', [12])]

# ------------------------------------------------------------------ đặt các đề gốc
# 't': [ky, truong, nam]  hoặc với đề thi thử: ['thi-thu', truong, giai_doan, nam]   |   'p': [lop, chuong, 'b<bài>' hoặc 'on' (ôn tập chương)]  (mức độ = Tổng hợp)
HHT = 'Đề được soạn dựa theo ma trận đề thi chính thức của trường THPT Hà Huy Tập.'
PLACE = {  # (đề thi thử HHT: xem dòng bên dưới)
 'de-duong-tron-toan9':                 {'p': [9, 5, 'b13']},
 'de-duong-tron-de2-toan9':             {'p': [9, 5, 'b13']},
 **{f'de-on-tap-cki-toan10-de{k}': {'t': ['thi-thu', 'ha-huy-tap', 'hoc-ki-1', '2026-2027'], 'note': HHT,
                                       'title': f'Đề thi thử học kì 1 Toán 10 – Đề số {k}', 'topic': 'Thi thử học kì 1 · THPT Hà Huy Tập · 2026 – 2027'} for k in range(1, 6)},
 'de-gk1-htk-2025-2026-toan10':         {'t': ['giua-ki-1', 'huynh-thuc-khang', '2025-2026'],
                                         'note': 'Đề kiểm tra chính thức của trường, mã đề 111. Đáp án đã được rà soát lại (câu II.1).'},
 'de-gk1-htk-2024-2025-toan10':         {'t': ['giua-ki-1', 'huynh-thuc-khang', '2024-2025'],
                                         'note': 'Đề kiểm tra chính thức của trường, có lời giải. Đáp án câu 9 đã được rà soát lại.'},
 'chuyen-de-gk1-menh-de-toan10':        {'p': [10, 1, 'b1']},
 'chuyen-de-gk1-tap-hop-toan10':        {'p': [10, 1, 'b2']},
 'chuyen-de-gk1-tap-hop-mo-rong-toan10': {'p': [10, 1, 'b2']},
 'chuyen-de-gk1-bpt-bac-nhat-hai-an-toan10': {'p': [10, 2, 'b3']},
 'ung-dung-tich-phan-vdc-toan12':       {'p': [12, 4, 'b13', 'vdc']},   # 4 phần tử: đặt thẳng vào một mức độ
 'loi-giai-tu-luan-vecto-toan10':       {'p': [10, 4, 'on']},
 'trac-nghiem-menh-de-toan10':          {'p': [10, 1, 'b1']},
 'trac-nghiem-tap-hop-toan10':          {'p': [10, 1, 'b2']},
 'trac-nghiem-vecto-toan10':            {'p': [10, 4, 'on']},
 'trac-nghiem-do-phan-tan-toan10':      {'p': [10, 5, 'b14']},
 'trac-nghiem-do-phan-tan-co-ban-toan10': {'p': [10, 5, 'b14']},
 'trac-nghiem-cap-so-cong-toan11': {'p': [11, 2, 'b6']},
 'trac-nghiem-cap-so-nhan-toan11': {'p': [11, 2, 'b7']},
 'de-gk1-htk-2025-2026-toan11': {'t': ['giua-ki-1', 'huynh-thuc-khang', '2025-2026'], 'note': 'Đề chính thức, mã đề 111.'},
 'de-thi-thu-gk1-lvt-2026-2027-toan11': {'t': ['thi-thu', 'le-viet-thuat', 'giua-ki-1', '2026-2027'], 'note': 'Đề thầy Tiệp biên soạn theo ma trận đề THPT Lê Viết Thuật.'},
 'de-thi-thu-gk1-htk-2026-2027-toan11-de1': {'t': ['thi-thu', 'huynh-thuc-khang', 'giua-ki-1', '2026-2027'], 'note': 'Đề thầy Tiệp biên soạn theo ma trận đề THPT Huỳnh Thúc Kháng.'},
 'de-thi-thu-gk1-htk-2026-2027-toan11-de2': {'t': ['thi-thu', 'huynh-thuc-khang', 'giua-ki-1', '2026-2027'], 'note': 'Đề thầy Tiệp biên soạn theo ma trận đề THPT Huỳnh Thúc Kháng.'},
 'de-thi-thu-gk1-htk-2026-2027-toan11-de3': {'t': ['thi-thu', 'huynh-thuc-khang', 'giua-ki-1', '2026-2027'], 'note': 'Đề thầy Tiệp biên soạn theo ma trận đề THPT Huỳnh Thúc Kháng.'},
 'de-thi-thu-gk1-htk-2026-2027-toan11-de4': {'t': ['thi-thu', 'huynh-thuc-khang', 'giua-ki-1', '2026-2027'], 'note': 'Đề thầy Tiệp biên soạn theo ma trận đề THPT Huỳnh Thúc Kháng.'},
 'de-on-tap-gk1-toan11-de1': {'t': ['thi-thu', 'on-tap-tiep', 'giua-ki-1', '2026-2027'], 'note': 'Đề ôn tập do thầy Tiệp biên soạn.'},
 'de-on-tap-gk1-toan11-de2': {'t': ['thi-thu', 'on-tap-tiep', 'giua-ki-1', '2026-2027'], 'note': 'Đề ôn tập do thầy Tiệp biên soạn.'},
 'de-on-tap-gk1-toan11-de3': {'t': ['thi-thu', 'on-tap-tiep', 'giua-ki-1', '2026-2027'], 'note': 'Đề ôn tập do thầy Tiệp biên soạn.'},
 'de-thi-thu-cki-htk-2026-2027-toan11-de1': {'t': ['thi-thu', 'huynh-thuc-khang', 'hoc-ki-1', '2026-2027']},
 'de-thi-thu-cki-htk-2026-2027-toan11-de2': {'t': ['thi-thu', 'huynh-thuc-khang', 'hoc-ki-1', '2026-2027']},
 'de-thi-thu-cki-htk-2026-2027-toan11-de3': {'t': ['thi-thu', 'huynh-thuc-khang', 'hoc-ki-1', '2026-2027']},
 'trac-nghiem-goc-luong-giac-toan11': {'p': [11, 1, 'b1']},
 'trac-nghiem-cong-thuc-luong-giac-toan11': {'p': [11, 1, 'b2']},
 'trac-nghiem-ham-so-luong-giac-toan11': {'p': [11, 1, 'b3']},
 'trac-nghiem-gioi-han-day-so-toan11':  {'p': [11, 5, 'b15']},
 'trac-nghiem-gioi-han-day-so-nang-cao-toan11': {'p': [11, 5, 'b15']},
 'trac-nghiem-mau-so-lieu-ghep-nhom-toan11': {'p': [11, 3, 'on']},
 'trac-nghiem-so-dac-trung-ghep-nhom-de2-toan11': {'p': [11, 3, 'b9']},
 'on-tap-vecto-toa-do-khong-gian-toan12': {'p': [12, 2, 'b6']},
 'on-tap-vecto-khong-gian-nang-cao-toan12': {'p': [12, 2, 'b6']},
 **{f'de-thi-thu-cki-htk-2026-2027-de{k}-toan10': {'t': ['thi-thu', 'huynh-thuc-khang', 'hoc-ki-1', '2026-2027'],
     'note': 'Đề thi thử cuối học kì I, soạn theo cấu trúc đề kiểm tra của trường THPT Huỳnh Thúc Kháng. Có lời giải chi tiết.',
     'title': f'Đề thi thử học kì 1 Toán 10 – Đề số {k}', 'topic': 'Thi thử học kì 1 · THPT Huỳnh Thúc Kháng · 2026 – 2027'} for k in range(1, 6)},
 'bai-tap-tu-luan-toan9-b01': {'p': [9, 1, 'b1']},
 'bai-tap-tu-luan-toan9-b02': {'p': [9, 1, 'b2']},
 'bai-tap-tu-luan-toan9-b03': {'p': [9, 1, 'b3']},
 'tong-hop-thi-thu-2026-toan12-b01': {'p': [12, 1, 'b1']},
 'tong-hop-thi-thu-2026-toan12-b02': {'p': [12, 1, 'b2']},
 'tong-hop-thi-thu-2026-toan12-b03': {'p': [12, 1, 'b3']},
 'tong-hop-thi-thu-2026-toan12-b04': {'p': [12, 1, 'b4']},
 'tong-hop-thi-thu-2026-toan12-b05': {'p': [12, 1, 'b5']},
 'tong-hop-thi-thu-2026-toan12-b06': {'p': [12, 2, 'b6']},
 'tong-hop-thi-thu-2026-toan12-b07': {'p': [12, 2, 'b7']},
 'tong-hop-thi-thu-2026-toan12-b08': {'p': [12, 2, 'b8']},
 'tong-hop-thi-thu-2026-toan12-b09': {'p': [12, 3, 'b9']},
 'tong-hop-thi-thu-2026-toan12-b10': {'p': [12, 3, 'b10']},
 'tong-hop-thi-thu-2026-toan12-b11': {'p': [12, 4, 'b11']},
 'tong-hop-thi-thu-2026-toan12-b12': {'p': [12, 4, 'b12']},
 'tong-hop-thi-thu-2026-toan12-b13': {'p': [12, 4, 'b13']},
 'tong-hop-thi-thu-2026-toan12-b14': {'p': [12, 5, 'b14']},
 'tong-hop-thi-thu-2026-toan12-b15': {'p': [12, 5, 'b15']},
 'tong-hop-thi-thu-2026-toan12-b17': {'p': [12, 5, 'b17']},
 'tong-hop-thi-thu-2026-toan12-b18': {'p': [12, 6, 'b18']},
 'tong-hop-thi-thu-2026-toan12-b19': {'p': [12, 6, 'b19']},
 'tong-hop-thi-thu-2026-toan12-b20': {'p': [12, 7, 'b20']},
 'tong-hop-thi-thu-2026-toan12-b21': {'p': [12, 7, 'b21']},
 'tong-hop-thi-thu-2026-toan12-b22': {'p': [12, 7, 'b22']},
 'tong-hop-thi-thu-2026-toan12-b23': {'p': [12, 7, 'b23']},
 'tong-hop-thi-thu-2026-toan12-b24': {'p': [12, 7, 'b24']},
 'tong-hop-thi-thu-2026-toan12-b25': {'p': [12, 7, 'b25']},
 'tong-hop-thi-thu-2026-toan12-b26': {'p': [12, 7, 'b26']},
 'tong-hop-thi-thu-2026-toan12-b27': {'p': [12, 7, 'b27']},
 'bai-tap-tu-luan-toan9-b20': {'p': [9, 6, 'b20']},
 'bai-tap-tu-luan-toan9-b21': {'p': [9, 6, 'b21']},
 'bai-tap-tu-luan-toan9-b29': {'p': [9, 9, 'b29']},
 'bai-tap-tu-luan-toan9-b31': {'p': [9, 10, 'b31']},
 'bai-tap-tu-luan-toan9-b04': {'p': [9, 2, 'b4']},
 'bai-tap-tu-luan-toan9-b05': {'p': [9, 2, 'b5']},
 'bai-tap-tu-luan-toan9-b06': {'p': [9, 2, 'b6']},
 'bai-tap-tu-luan-toan9-b07': {'p': [9, 3, 'b7']},
 'bai-tap-tu-luan-toan9-b08': {'p': [9, 3, 'b8']},
 'bai-tap-tu-luan-toan9-b09': {'p': [9, 3, 'b9']},
 'bai-tap-tu-luan-toan9-b10': {'p': [9, 3, 'b10']},
 'bai-tap-tu-luan-toan9-b11': {'p': [9, 4, 'b11']},
 'bai-tap-tu-luan-toan9-b12': {'p': [9, 4, 'b12']},
 'de-on-tap-hk1-toan9-de1': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì I do thầy Tiệp chọn lọc từ ngân hàng bài tập. Trắc nghiệm được chấm điểm; tự luận có lời giải chi tiết để tự đối chiếu.'},
 'de-on-tap-hk1-toan9-de2': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì I do thầy Tiệp chọn lọc từ ngân hàng bài tập. Trắc nghiệm được chấm điểm; tự luận có lời giải chi tiết để tự đối chiếu.'},
 'de-on-tap-hk1-toan9-de3': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì I do thầy Tiệp chọn lọc từ ngân hàng bài tập. Trắc nghiệm được chấm điểm; tự luận có lời giải chi tiết để tự đối chiếu.'},
 'de-on-tap-hk1-toan9-de4': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì I do thầy Tiệp chọn lọc từ ngân hàng bài tập. Trắc nghiệm được chấm điểm; tự luận có lời giải chi tiết để tự đối chiếu.'},
 'de-on-tap-hk1-toan9-de5': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027']},
 'de-on-tap-hk1-toan9-de6': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027']},
 'de-on-tap-hk1-toan9-de7': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027']},
 'de-on-tap-hk1-toan9-de8': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan9-de9': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan9-de10': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan9-de11': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-thi-thu-vao10-dangthaimai': {'t': ['thi-thu', 'vao-10', 'dang-thai-mai']},
 'de-thi-thu-vao10-hht': {'t': ['thi-thu', 'vao-10', 'ha-huy-tap']},
 'de-thi-thu-vao10-hloc': {'t': ['thi-thu', 'vao-10', 'hung-loc']},
 'de-thi-thu-vao10-hungloc-2': {'t': ['thi-thu', 'vao-10', 'hung-loc']},
 'de-thi-thu-vao10-hungloc-3': {'t': ['thi-thu', 'vao-10', 'hung-loc']},
 'de-thi-thu-vao10-leloi': {'t': ['thi-thu', 'vao-10', 'le-loi']},
 'de-thi-thu-vao10-leloi-3': {'t': ['thi-thu', 'vao-10', 'le-loi']},
 'de-thi-thu-vao10-nghiphong': {'t': ['thi-thu', 'vao-10', 'nghi-phong']},
 'de-thi-thu-vao10-nghiphong-2': {'t': ['thi-thu', 'vao-10', 'nghi-phong']},
 'de-thi-thu-vao10-nghiphu': {'t': ['thi-thu', 'vao-10', 'nghi-phu']},
 'de-thi-thu-vao10-thaihoa': {'t': ['thi-thu', 'vao-10', 'thai-hoa']},
 'de-thi-thu-vao10-thaihoa-3': {'t': ['thi-thu', 'vao-10', 'thai-hoa']},
 'de-thi-thu-vao10-thanhvinh': {'t': ['thi-thu', 'vao-10', 'thanh-vinh']},
 'de-thi-thu-vao10-thsp': {'t': ['thi-thu', 'vao-10', 'thsp-dh-vinh']},
 'de-thi-thu-vao10-trungdo': {'t': ['thi-thu', 'vao-10', 'trung-do']},
 'de-thi-thu-vao10-truongthi': {'t': ['thi-thu', 'vao-10', 'truong-thi']},
 'de-thi-thu-vao10-truongvinh': {'t': ['thi-thu', 'vao-10', 'truong-vinh']},
 'de-thi-thu-vao10-vinhhung': {'t': ['thi-thu', 'vao-10', 'vinh-hung']},
 'de-thi-thu-vao10-hungdung': {'t': ['thi-thu', 'vao-10', 'hung-dung']},
 'de-thi-thu-vao10-yenthanh': {'t': ['thi-thu', 'vao-10', 'yen-thanh']},
 'de-thi-thu-vao10-benthuy': {'t': ['thi-thu', 'vao-10', 'ben-thuy']},
 'de-tong-hop-on-tap-hk1-toan9': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề lớn gộp toàn bộ 4 đề ôn tập học kì I (48 câu trắc nghiệm, 36 câu tự luận có lời giải).'},
 'chuyen-de-tinh-don-dieu-cuc-tri-toan12': {'p': [12, 1, 'b1']},
 'chuyen-de-gtln-gtnn-toan12':          {'p': [12, 1, 'b2']},
 'chuyen-de-tiem-can-toan12':           {'p': [12, 1, 'b3']},
 'chuyen-de-khao-sat-do-thi-toan12':    {'p': [12, 1, 'b4']},
 'chuyen-de-nguyen-ham-toan12':         {'p': [12, 4, 'b11']},
 'chuyen-de-nguyen-ham-thuc-te-toan12': {'p': [12, 4, 'b11']},
 'de-hk1-chuyen-dhv-2025-2026-toan12':  {'t': ['hoc-ki-1', 'chuyen-dh-vinh', '2025-2026'],
                                         'note': 'Đề kiểm tra chính thức của trường, mã đề 485.'},
 'de-gk1-htk-2024-2025-toan12':         {'t': ['giua-ki-1', 'huynh-thuc-khang', '2024-2025'],
                                         'note': 'Đề kiểm tra chính thức của trường, mã đề 111. Đáp án do thầy Tiệp soạn.'},
 'de-kscl-hk1-toan12-de1': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có lời giải phần trả lời ngắn.'},
 'de-kscl-hk1-toan12-de2': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có lời giải phần trả lời ngắn.'},
 'de-kscl-hk1-toan12-de3': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn (đề chưa có đáp án).'},
 'de-kscl-hk1-toan12-de4': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn (đề chưa có đáp án).'},
 'de-kscl-hk1-toan12-de5': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn (đề chưa có đáp án).'},
 'de-kscl-hk1-toan12-de6': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-kscl-hk1-toan12-de7': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-kscl-hk1-toan12-de8': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan11-de1': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan11-de2': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan11-de3': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan11-de4': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan11-de5': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan11-de6': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan11-de7': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan11-de8': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan10-vinh1-ma201': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan10-vinh1-ma202': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan10-vinh1-ma203': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan10-vinh1-ma204': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan10-vinh2-ma101': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan10-vinh2-ma102': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan10-vinh2-ma103': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-on-tap-hk1-toan10-vinh2-ma104': {'t': ['thi-thu', 'on-tap-tiep', 'hoc-ki-1', '2026-2027'], 'note': 'Đề ôn tập học kì 1 do thầy Tiệp biên soạn, có đáp án và hướng dẫn giải chi tiết.'},
 'de-gk1-lvt-2025-2026-toan12':         {'t': ['giua-ki-1', 'le-viet-thuat', '2025-2026'],
                                         'note': 'Đề kiểm tra chính thức của trường, mã đề 111.'},
}

# ------------------------------------------------------------------ câu hỏi -> (lớp, bài)
def bai_of(q):
    g, sub, s = q['grade'], q['sub'], q['stem_tex']
    lo = (sub + ' ' + q['topic']).lower()
    if g == 9:
        for _c, _cn, _bs in SGK[9]:
            for _b, _bn in _bs:
                if sub == _bn: return 9, _b
        if 'mở đầu' in lo: return 9, 13
        if 'vị trí tương đối' in lo: return 9, 16
        if 'cung' in lo or 'quạt' in lo: return 9, 15
    if g == 11:
        for _c, _cn, _bs in SGK[11]:
            for _b, _bn in _bs:
                if sub == _bn: return 11, _b
    if g == 10:
        for _c, _cn, _bs in SGK[10]:
            for _b, _bn in _bs:
                if sub == _bn: return 10, _b
        if 'giá trị lượng giác' in lo: return 10, 5
        if 'hệ bất phương trình' in lo: return 10, 4
        if 'bất phương trình' in lo: return 10, 3
        if 'hệ thức lượng' in lo: return 10, 6
        if 'mệnh đề' in sub.lower(): return 10, 1
        if q['topic'] in ('Mệnh đề và tập hợp', 'Tập hợp') or 'tập hợp' in lo or 'khoảng, đoạn' in lo: return 10, 2
        if 'số gần đúng' in lo: return 10, 12
        if 'xu thế trung tâm' in lo: return 10, 13
        if 'độ phân tán' in lo or q['topic'] == 'Số đặc trưng đo độ phân tán': return 10, 14
        if 'tích vô hướng' in lo: return 10, 11
        if 'tọa độ' in lo: return 10, 10
        if 'khái niệm vectơ' in lo: return 10, 7
        if 'tổng và hiệu' in lo: return 10, 8
        if 'tích của vectơ' in lo: return 10, 9
        if sub == 'Vectơ':
            if q['type'] == 'ds': return 10, 9
            t = s + ' ' + ' '.join(q.get('opts_tex') or [])
            # Bài 9: có hệ số k (2MI, -3a, 2/3 AM, gấp đôi); Bài 8: quy tắc ba điểm, hình bình hành, trung điểm IA+IB=0
            if re.search(r'gấp|\d\s*\\vec|\\d?frac|-\s*\d', t): return 10, 9
            if re.search(r'\+|lực|Tổng|tổng|[Đđ]ẳng thức', s): return 10, 8
            return 10, 7
    if g == 11:
        if q['topic'] == 'Giới hạn dãy số': return 11, 15
        if 'phương sai' in lo: return 12, 10          # SGK KNTT: phương sai mẫu ghép nhóm học ở lớp 12
        if 'làm quen' in lo: return 11, 8
        if q['topic'] == 'Mẫu số liệu ghép nhóm': return 11, 9
    if g == 12:
        for _c, _cn, _bs in SGK[12]:
            for _b, _bn in _bs:
                if sub == _bn: return 12, _b
        if 'tối ưu' in lo or 'thực tiễn' in lo: return 12, 5
        if 'tích phân' in lo: return (12, 13) if 'ứng dụng' in lo else (12, 12)
        if 'tiệm cận' in lo: return 12, 3
        if 'lớn nhất' in lo or 'nhỏ nhất' in lo or 'gtln' in lo: return 12, 2
        if 'đơn điệu' in lo or 'cực trị' in lo: return 12, 1
        if 'khảo sát' in lo or 'đồ thị' in lo: return 12, 4
        if 'nguyên hàm' in lo: return 12, 11
        if 'tứ phân vị' in lo or 'khoảng biến thiên' in lo: return 12, 9
        if 'phương sai' in lo or 'độ lệch chuẩn' in lo: return 12, 10
        if sub == 'Vectơ trong không gian': return 12, 6
        if sub == 'Tọa độ trong không gian':
            # Bài 7: tọa độ của điểm/vectơ theo i, j, k, hình chiếu, điểm đối xứng; còn lại là các phép toán (Bài 8)
            if re.search(r'\\vec\s*\{?[ijk]\b|hình chiếu|đối xứng|mặt phẳng tọa độ|\(O[xyz]{2}\)|gốc tọa độ', s) and q.get('level') != 'VD': return 12, 7
            return 12, 8
    return None

def chuong_of(g, b):
    for c, cname, bs in SGK[g]:
        for bn, bname in bs:
            if bn == b: return c, cname, bname
    return None

def classify(exams, questions):
    QI = {q['id']: q for q in questions}
    # 1) đặt đề gốc
    for e in exams:
        p = PLACE.get(e['id'])
        if not p: continue
        if 't' in p:
            e['tree'] = 't'; e['path'] = [e['grade']] + p['t']
        else:
            g, c, b = p['p'][:3]; e['tree'] = 'p'; e['path'] = [g, f'c{c}', b, p['p'][3] if len(p['p']) > 3 else 'th-hop']
        if p.get('note'): e['note'] = p['note']
        if p.get('title'): e['title'] = p['title']
        if p.get('topic'): e['topic'] = p['topic']
    # 2) gắn bài cho từng câu
    miss = []
    for q in questions:
        r = bai_of(q)
        if not r: miss.append(q['id']); continue
        g, b = r; c, cname, bname = chuong_of(g, b)
        q['pd'] = [g, c, b]
    # 3) tách theo bài + mức độ thành các đề luyện
    groups = {}
    for q in questions:
        if 'pd' not in q: continue
        g, c, b = q['pd']
        lv = (q.get('level') or 'TH').lower()
        groups.setdefault((g, c, b, lv), []).append(q['id'])
    gen = []
    LVN = {k: n for k, n, _ in LEVELS}
    placed = {}
    for e in exams:
        if e.get('tree') == 'p': placed.setdefault(tuple(e['path']), []).append({i for sct in e['sections'] for i in sct['qs']})
    for (g, c, b, lv), ids in sorted(groups.items()):
        # bỏ qua nếu ở đúng mục này đã có đề gốc chứa toàn bộ các câu
        if any(set(ids) <= st for st in placed.get((g, f'c{c}', f'b{b}', lv), [])): continue
        # kèm câu gốc nếu câu tham chiếu bảng số liệu của câu khác
        full = []
        for i in ids:
            d = QI[i].get('dep')
            if d and d in QI and d not in full and d not in ids: full.append(d)
            if i not in full: full.append(i)
        _, cname, bname = chuong_of(g, b)
        secs = []
        for t, tt in (('tn', 'Trắc nghiệm nhiều phương án'), ('ds', 'Trắc nghiệm đúng sai'), ('tln', 'Trả lời ngắn'), ('tl', 'Tự luận')):
            qs = [i for i in full if QI[i]['type'] == t]
            if qs: secs.append({'type': t, 'title': tt, 'qs': qs})
        gen.append({'id': f'pd-{g}-b{b}-{lv}', 'title': f'Bài {b}. {bname} – {LVN[lv]}', 'grade': g,
                    'topic': f'Chương {roman(c)}. {cname}', 'kind': 'phan-dang', 'gen': True,
                    'tree': 'p', 'path': [g, f'c{c}', f'b{b}', lv], 'sections': secs})
    exams.extend(gen)
    meta = {
        'sgk': {str(g): [{'c': c, 'name': cn, 'bai': [{'b': b, 'name': bn} for b, bn in bs]} for c, cn, bs in SGK[g]] for g in SGK},
        'levels': [{'k': k, 'name': n} for k, n, _ in LEVELS],
        'ky': [{'k': k, 'name': n} for k, n in THI_KY],
        'truong': [{'k': k, 'name': n} for k, n in THI_TRUONG],
        'nam': THI_NAM,
        'giaidoan': [{'k': k, 'name': n, 'grades': gs} for k, n, gs in THI_GD],
        'vao10': [{'k': k, 'name': n} for k, n in VAO10],
    }
    return meta, miss, len(gen)

def roman(n):
    return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n]
