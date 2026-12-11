/* ==========================================================
   CẤU HÌNH FIREBASE CHO TIỆP MATH (tiepmath.io.vn)
   Dán các giá trị Firebase đưa cho thầy vào giữa dấu "".
   Để trống apiKey thì web vẫn chạy, nhưng không có tài khoản,
   hộp thư hỏi bài và bảng xếp hạng chung.
   ========================================================== */
window.TIEP_FB = {
  apiKey: "AIzaSyBkauQCu6Z7-U8c1VwJvGiVPygTUKFkKJY",
  authDomain: "quan-ly-hoc-sinh-3ec04.firebaseapp.com",
  projectId: "quan-ly-hoc-sinh-3ec04",
  storageBucket: "quan-ly-hoc-sinh-3ec04.firebasestorage.app",
  messagingSenderId: "478220017570",
  appId: "1:478220017570:web:b2dfb5422c92c4c8de1cfb",

  /* Tên đăng nhập của thầy: tài khoản này là quản trị viên.
     Phải trùng với tên trong file firestore.rules. */
  admin: "thaytiep",
  emailDomain: "hs.tiepmath.io.vn"
};
