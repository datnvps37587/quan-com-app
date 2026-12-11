# Quán cơm: nhận đơn, bếp, giao hàng

Một trang web duy nhất (`index.html`) cho quán cơm nhỏ, chạy trên điện thoại, đồng bộ trực tiếp giữa các máy.

- **Nhận đơn** (`#nhan-don`): dán hoặc chọn ảnh chụp tin nhắn của khách, máy tự đọc chữ trên ảnh (không dùng AI trả phí, đọc ngay trong trình duyệt bằng tesseract.js) để gợi ý tên, số điện thoại, địa chỉ và món. Chị bấm chọn món, thêm ghi chú (ít cơm, không hành…), rồi gửi xuống bếp. Ảnh chụp đi kèm đơn.
- **Bếp** (`#bep`): đơn theo thứ tự, ghi chú in đậm, bấm "Xong". Đơn bị đổi được tô đỏ và ghi rõ đổi gì; nếu bếp đã làm xong món cũ thì có cảnh báo.
- **Giao** (`#giao`): chỉ đơn đã xong, có địa chỉ, số tiền cần thu, nút chỉ đường Google Maps, "Đã giao".
- **Khách quen** (`#khach`): tên, số điện thoại, địa chỉ, món hay gọi, tìm bằng vài chữ.
- **Thực đơn** (`#thuc-don`): thực đơn mẫu, sửa giá, báo hết món.

Định vị: dán link Google Maps hoặc Zalo, hoặc toạ độ "lat,lng".

## Nơi chạy

- **GitHub Pages**: `index.html` ở gốc repo. Khi mở ngoài Claude, trang lưu dữ liệu qua API trong `worker/` (Cloudflare Worker `com-trua-may-api`, dữ liệu trong D1 `com-trua-may`). Lần đầu mở, máy đầu tiên đặt **mã quán**; các máy khác nhập mã này để vào. API chỉ giữ bản băm của mã.
- **Claude**: bản artifact vẫn chạy như cũ, dữ liệu lưu bằng `claude.use('db')`.

### Đưa API lên Cloudflare

Cloudflare → Workers & Pages → Create → Import a repository → chọn repo này, Root directory `worker`, tên `com-trua-may-api` → Deploy. Bảng dữ liệu tạo bằng `worker/schema.sql` (đã chạy sẵn trên D1).

Các máy hỏi API 3 giây một lần khi đang mở, 15 giây khi ẩn. Gói miễn phí của Workers cho 100.000 lượt gọi mỗi ngày.

## Thư mục

- `index.html`: toàn bộ ứng dụng.
- `ocr/`: tesseract.js 5.1.1, lõi WASM và dữ liệu tiếng Việt (`lang/vie-data.js` là file `.traineddata.gz` mã hoá base64, `worker-wrap.js` trả nó về khi worker tải).
- `worker/`: API trên Cloudflare Workers + D1.
- `tests/`: kiểm thử chạy bằng Node.
  - `flowtest.js`: giả lập ba máy (nhận đơn, bếp, giao) dùng chung một kho dữ liệu, chạy cả vòng đơn hàng. Cần `jsdom`.
  - `cloudtest.js`: chạy trang ngoài Claude với mã Worker thật, D1 giả bằng node:sqlite.
  - `parsetest.js`: cách đọc dòng tin nhắn thành món, ghi chú, địa chỉ.
  - `ocrtest.js`: đọc ảnh mẫu trong `anh-mau/` bằng tesseract.js và kiểm tra cách đoán tên, số điện thoại, địa chỉ, món. Cần `vie.traineddata(.gz)` trong `tests/lang/`.
  - `mkshot.py`: tạo ảnh tin nhắn mẫu (dữ liệu giả).

```
cd tests && npm install && npm run flow
```

Thực đơn và khách trong bản thử đều là dữ liệu mẫu.
