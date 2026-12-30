/* FastKit — đặt giao diện sáng/tối TRƯỚC khi vẽ trang để không bị nháy màu.
   File ngoài (không inline) để giữ CSP script-src 'self'. */
(function () {
  var d = document.documentElement;
  var theme = null;
  try {
    var saved = JSON.parse(localStorage.getItem('fk:theme') || 'null');
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch {
    /* localStorage bị chặn: bỏ qua */
  }
  // Mặc định luôn SÁNG; chỉ tối khi người dùng tự bấm nút chuyển (lưu ở localStorage).
  d.setAttribute('data-theme', theme || 'light');
  d.classList.add('js');
})();
