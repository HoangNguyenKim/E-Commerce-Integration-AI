# Kiến trúc hệ thống và trách nhiệm module

## Quyết định kiến trúc

Hệ thống sử dụng Layered Architecture trong backend nguyên khối chia module, kết hợp web client gọi REST API. Layer là cách phân chia trách nhiệm trong mã nguồn; tier là đơn vị triển khai. Hai khái niệm không đồng nhất: controller, service và repository có thể cùng chạy trong một container backend; Nginx, backend và PostgreSQL là các thành phần triển khai riêng.

- Presentation: HTML/CSS/JavaScript, HTTP controller, schema kiểm tra dữ liệu.
- Business Logic: service xác thực, sản phẩm, giỏ hàng, đơn hàng và thanh toán.
- Data Access: repository và mô hình SQLAlchemy truy xuất cơ sở dữ liệu.

Ưu điểm: đơn giản để nhóm 5 người phát triển; quy tắc nghiệp vụ nằm ở service; có thể kiểm thử service và API; cấu hình triển khai gọn. Nhược điểm: backend vẫn là một đơn vị phát hành; gọi vòng giữa các service dễ tạo phụ thuộc chặt; truy vấn đơn giản có thể đi qua nhiều lớp trung gian. Giảm rủi ro bằng phân định trách nhiệm, hợp đồng API và giao dịch rõ ràng; không thêm cache hoặc hàng đợi khi chưa có nhu cầu đo được.

## Năm Module View cần bàn giao

Mỗi người vẽ một Module View thể hiện package/class và phụ thuộc mã nguồn, có bảng trách nhiệm và chú giải mũi tên. Không thay Module View bằng sơ đồ container triển khai.

| Chủ trì | Module | Phụ thuộc chính |
|---|---|---|
| Hoàng | Thanh toán | Đọc đơn hàng, cập nhật kết quả giao dịch mô phỏng |
| Tâm | Đơn hàng | Đọc giỏ, kiểm tra giá và tồn kho, ghi đơn trong giao dịch |
| Huy | Sản phẩm & danh mục | Repository sản phẩm/danh mục, bộ lọc truy vấn |
| Hòa | Giỏ hàng | Sản phẩm, người dùng, repository giỏ hàng |
| Nguyệt | Xác thực & phân quyền | Băm mật khẩu, token/cookie, repository người dùng |

Hoàng tổng hợp thêm Context Diagram và C&C View; Tâm đảm nhiệm Deployment Diagram. Mỗi người bổ sung Sequence Diagram cho ca sử dụng chính của module và cập nhật tên class theo mã thực tế khi hoàn thiện sơ đồ.

## Năm thuộc tính chất lượng

| Thuộc tính | Cơ chế hỗ trợ | Cách kiểm chứng |
|---|---|---|
| Hiệu năng | Phân trang, lọc tại CSDL, tối ưu truy vấn trong repository | Đo thời gian phản hồi và tải đồng thời; không tuyên bố đạt SLA khi chưa đo |
| Bảo mật | Băm mật khẩu, kiểm tra quyền phía server, giới hạn quyền sở hữu đơn/giỏ, truy vấn tham số | Kiểm thử 401/403, quyền sở hữu, dữ liệu không hợp lệ |
| Độ tin cậy | Giao dịch tạo đơn và giảm tồn, chuyển trạng thái hợp lệ, xác nhận thanh toán lặp không tạo hiệu ứng phụ | Test thất bại giữa chừng, hủy lặp, xác nhận lặp; thử PostgreSQL khi deploy |
| Dễ sử dụng | UI tiếng Việt, trạng thái tải/lỗi, quy trình xem hàng–giỏ–đặt hàng | Chạy thử trên desktop/mobile và ghi nhận UAT |
| Khả năng sửa đổi | Tách controller/service/repository và chia module nghiệp vụ | Thay một quy tắc nghiệp vụ rồi chạy kiểm thử hồi quy |

Kiến trúc chỉ hỗ trợ các thuộc tính, không tự bảo đảm hiệu năng, chống mọi tấn công hay sẵn sàng cao. Thanh toán ngân hàng bên ngoài không thể rollback cùng giao dịch SQL; tích hợp thực tế cần xác minh chữ ký, chống xử lý lặp và quy trình đối soát/hoàn tiền. Phiên bản demo không tuyên bố cung cấp thanh toán thật.

## Sơ đồ triển khai dự kiến

```mermaid
flowchart LR
  Browser[Trình duyệt] --> Web[Nginx :8080]
  Web --> API[FastAPI :8000]
  API --> DB[(PostgreSQL)]
  DB --- Volume[Volume dữ liệu]
```

Môi trường Windows chạy trực tiếp có thể dùng SQLite và FastAPI phục vụ frontend cùng nguồn tại cổng 8088. Chỉ công bố Docker đã triển khai thành công sau khi kiểm tra container, healthcheck và luồng giao dịch trên chính môi trường đó.
