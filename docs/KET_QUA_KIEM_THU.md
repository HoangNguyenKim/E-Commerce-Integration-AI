# Kết quả kiểm chứng bản MVP

## Đã thực thi

- `python -m pytest tests -q` trong backend: **9 passed**, 1 cảnh báo Starlette về việc dùng httpx trong TestClient.
- `node --check` với `js/api.js`, `js/storefront.js`, `js/admin-app.js`: không lỗi cú pháp.
- `docker compose config --quiet`: cấu hình Compose hợp lệ.
- Máy chủ Uvicorn tại `http://127.0.0.1:8088`; `/health` trả `{"status":"ok"}`.
- Trang cửa hàng, trang quản trị và JavaScript trả HTTP 200.
- Smoke test HTTP thực tế: đăng nhập khách, thêm giỏ, tạo đơn demo, xác nhận thanh toán lặp, đăng nhập admin, chuyển pending → confirmed → shipping → completed đều đạt.
- Kiểm thử quyền: cookie số giả mạo không đăng nhập được; khách không vào API admin; tài khoản khác không đọc/hủy đơn của chủ đơn.
- Kiểm thử hủy: hoàn tồn một lần; yêu cầu hủy lặp trả 409.
- Kiểm thử sản phẩm: cập nhật một phần được xác thực dữ liệu; tìm kiếm admin trả đúng kết quả rỗng.

## Dữ liệu demo

- Trích xuất **60 sản phẩm, 6 danh mục** từ `js/initialization.js` vào `backend/catalog.json`.
- Bản DB đã chạy có thêm 60 bản ghi khởi tạo tạm đã ẩn, nhằm giữ các liên kết đơn kiểm thử; API cửa hàng chỉ hiển thị 60 sản phẩm gốc đang bán. CSDL mới khởi tạo từ catalog chỉ nạp 60 món.
- Có các đơn thử nghiệm đã hoàn tất, không phải đơn hoặc thanh toán thật.

## Chưa xác nhận

- **Chưa chạy container**: Docker Desktop Linux Engine chưa khởi động, `docker info` không kết nối được pipe.
- **Chưa kiểm thử thao tác bằng trình duyệt tự động**: profile Brave đang khóa; việc tải gói Playwright bị timeout. HTTP 200 và kiểm tra cú pháp JS không thay thế UAT giao diện.
- Chưa có thanh toán ngân hàng thật, webhook cổng thanh toán, email xác nhận, triển khai cloud, TLS, CI/CD, tải đồng thời hoặc đo coverage.
- Chưa có migration phiên bản (đang tạo schema bằng SQLAlchemy metadata). Khi thay schema cần thêm Alembic thay vì giả định `create_all` nâng cấp được bảng.
- Backend tách controller/service/repository/model; một số CRUD quản trị còn truy cập ORM tại controller. Cần chuyển tiếp các truy vấn đó vào service/repository để tuân thủ hoàn toàn Layered Architecture.

Không đẩy mã lên GitHub hoặc tạo commit thay tên các thành viên. Chỉ công bố những minh chứng thực sự chạy ở trên.
