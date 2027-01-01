/* ==========================================================
   CẤU HÌNH FIREBASE CHO TIỆP MATH (tiepmath.io.vn)
   Dán các giá trị Firebase đưa cho thầy vào giữa dấu "".
   Để trống apiKey thì web vẫn chạy, nhưng không có tài khoản,
   hộp thư hỏi bài và bảng xếp hạng chung.
   ========================================================== */
window.TIEP_FB = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",

  /* Tên đăng nhập của thầy: tài khoản này là quản trị viên.
     Phải trùng với tên trong file firestore.rules. */
  admin: "thaytiepadmin",
  emailDomain: "hs.tiepmath.io.vn"
};
