# Quán cơm: nhận đơn, bếp, giao hàng

Một trang web duy nhất (`index.html`) cho quán cơm nhỏ, chạy trên điện thoại, đồng bộ trực tiếp giữa các máy.

- **Nhận đơn** (`#nhan-don`): dán hoặc chọn ảnh chụp tin nhắn của khách, máy tự đọc chữ trên ảnh (không dùng AI trả phí, đọc ngay trong trình duyệt bằng tesseract.js) để gợi ý tên, số điện thoại, địa chỉ và món. Chị bấm chọn món, thêm ghi chú (ít cơm, không hành…), rồi gửi xuống bếp. Ảnh chụp đi kèm đơn.
- **Bếp** (`#bep`): đơn theo thứ tự, ghi chú in đậm, bấm "Xong". Đơn bị đổi được tô đỏ và ghi rõ đổi gì; nếu bếp đã làm xong món cũ thì có cảnh báo.
- **Giao** (`#giao`): chỉ đơn đã xong, có địa chỉ, số tiền cần thu, nút chỉ đường Google Maps, "Đã giao".
- **Khách quen** (`#khach`): tên, số điện thoại, địa chỉ, món hay gọi, tìm bằng vài chữ.
- **Thực đơn** (`#thuc-don`): thực đơn mẫu, sửa giá, báo hết món.

Định vị: dán link Google Maps hoặc Zalo, hoặc toạ độ "lat,lng".

## Nơi chạy

Bản dùng thử chạy dưới dạng artifact trên claude.ai (dữ liệu lưu bằng `claude.use('db')`, ảnh bằng `claude.use('assets')`). Người dùng cần tài khoản Claude và được chủ trang mời với quyền Editor mới ghi được đơn. Muốn chạy ở web thường thì phải thay lớp dữ liệu (ví dụ Supabase).

## Thư mục

- `index.html`: toàn bộ ứng dụng.
- `ocr/`: tesseract.js 5.1.1, lõi WASM và dữ liệu tiếng Việt (`lang/vie-data.js` là file `.traineddata.gz` mã hoá base64, `worker-wrap.js` trả nó về khi worker tải).
- `tests/`: kiểm thử chạy bằng Node.
  - `flowtest.js`: giả lập ba máy (nhận đơn, bếp, giao) dùng chung một kho dữ liệu, chạy cả vòng đơn hàng. Cần `jsdom`.
  - `ocrtest.js`: đọc ảnh mẫu trong `anh-mau/` bằng tesseract.js và kiểm tra cách đoán tên, số điện thoại, địa chỉ, món. Cần `vie.traineddata(.gz)` trong `tests/lang/`.
  - `mkshot.py`: tạo ảnh tin nhắn mẫu (dữ liệu giả).

```
cd tests && npm install && npm run flow
```

Thực đơn và khách trong bản thử đều là dữ liệu mẫu.
