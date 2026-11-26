# Vy Food — Hệ thống bán hàng trực tuyến

Dự án môn Kiến trúc phần mềm, phát triển từ https://github.com/HoangNguyenKim/E-Commerce.git. Các phần giao diện, hình ảnh và tài nguyên kế thừa cần được ghi nguồn khi nộp báo cáo. Phần mở rộng sử dụng FastAPI, SQLAlchemy và kiến trúc phân lớp.

## Chạy trên Windows

1. Cài Python 3.11 trở lên.
2. Chạy `setup_env.bat` để tạo `.venv` và cài thư viện.
3. Chạy `start_all.bat`.
4. Mở http://127.0.0.1:8088; quản trị tại http://127.0.0.1:8088/admin.html; tài liệu API tại http://127.0.0.1:8088/docs.

Không mở trực tiếp HTML bằng `file://`: giao diện cần truy cập API cùng máy chủ.

Tài khoản dành riêng cho môi trường demo:

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị | admin@vyfood.vn | Admin@123456 |
| Khách hàng | khach@vyfood.vn | Khach@123456 |

Chế độ thanh toán `demo` chỉ mô phỏng xác nhận giao dịch; không thực hiện chuyển tiền hoặc kết nối ngân hàng. COD là thanh toán khi nhận hàng.

## Docker Compose

Sao chép `.env.example` thành `.env`, đặt mật khẩu và khóa ký riêng, sau đó chạy:

```bash
docker compose up -d --build
docker compose ps
docker compose logs backend
```

Truy cập http://localhost:8080. PostgreSQL lưu dữ liệu trong volume `database_data`. `docker compose down` dừng hệ thống; thêm `-v` sẽ xóa volume dữ liệu nên chỉ dùng khi chủ động muốn xóa toàn bộ dữ liệu demo.

Cấu hình Docker và ứng dụng cần được kiểm chứng bằng log/test thực tế trước khi khẳng định triển khai thành công. Không coi sự tồn tại của file Compose là bằng chứng đã deploy.

## Kiến trúc

Xem `docs/KIEN_TRUC.md`. Hợp đồng API tại `docs/backend-contract.json` mô tả endpoint, request, response và các trạng thái đơn hàng thống nhất giữa frontend và backend.

## Kiểm thử

Từ thư mục `backend`, chạy Python trong virtualenv của dự án:

```bash
../.venv/Scripts/python.exe -m pytest tests -v
```

Kết quả kiểm thử thực tế sẽ được ghi riêng sau khi chạy; tài liệu này không mặc định khẳng định các kiểm thử đã đạt.

## Phân công

- Hoàng: kiến trúc tổng thể và module thanh toán.
- Tâm: đơn hàng và cấu hình triển khai.
- Huy: sản phẩm, danh mục, tìm kiếm và cơ sở dữ liệu.
- Hòa: giỏ hàng và tổng hợp kiểm thử.
- Nguyệt: xác thực, phân quyền và giao diện quản trị.

Các file Word phân công trong thư mục gốc được giữ lại. Mã được tạo trong phiên hỗ trợ cần được từng thành viên đọc, kiểm thử và phát triển thực tế; không gán tác giả hoặc tạo lịch sử commit giả cho thành viên. Chưa tự động commit hoặc đẩy mã lên GitHub.
