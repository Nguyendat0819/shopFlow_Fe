# Cấu trúc dự án ShopFlow Frontend

## 1. Mục đích

Tài liệu này mô tả khung Angular cho đồ án bán hàng ShopFlow. Cấu trúc dựa trên cách tổ chức theo feature của dự án mẫu `managementEmployeeFe`, đồng thời điều chỉnh tên và phạm vi theo nghiệp vụ mua bán của ShopFlow.

Các thư mục feature là cách chia mã nguồn frontend theo nghiệp vụ. Chúng không đại diện cho các microservice backend. Frontend gọi backend qua REST API; việc lưu trữ và giao tiếp giữa các thành phần backend thuộc trách nhiệm backend.

## 2. Cây thư mục

```text
shopFlow_fe/
├── docs/
│   └── PROJECT_STRUCTURE.md
├── public/                         # Ảnh, biểu tượng và tài nguyên tĩnh
├── src/
│   ├── app/
│   │   ├── core/                   # Cấu hình và dịch vụ dùng toàn ứng dụng
│   │   ├── layout/                 # Khung trang, header, sidebar
│   │   ├── shared/                 # UI dùng lại, pipe và tích hợp UI kit
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── storefront/
│   │   │   ├── cart/
│   │   │   ├── checkout/
│   │   │   ├── payments/
│   │   │   ├── orders/
│   │   │   ├── account/
│   │   │   ├── seller/
│   │   │   ├── admin/
│   │   │   ├── messaging/
│   │   │   ├── assistant/
│   │   │   └── analytics/
│   │   ├── app.config.ts
│   │   ├── app.routes.ts
│   │   └── app.component.ts
│   ├── environments/               # Cấu hình API theo môi trường
│   └── styles.css                  # Style toàn cục và design tokens
├── angular.json
├── package.json
└── tsconfig.json
```

Mỗi feature hiện có bốn thư mục nền:

```text
feature-name/
├── pages/       # Trang theo route
├── components/  # Thành phần chỉ dùng trong feature
├── models/      # Kiểu dữ liệu và hợp đồng API của feature
└── services/    # Gọi REST API và xử lý dữ liệu của feature
```

Các thư mục hiện là chỗ đặt mã trong các bước tiếp theo. Chưa tạo component nghiệp vụ hoặc nối route cho tới khi bắt đầu triển khai từng feature.

## 3. Phạm vi feature

| Feature | Trách nhiệm chính |
| --- | --- |
| `auth` | Đăng ký, đăng nhập, đăng xuất và khôi phục mật khẩu. |
| `storefront` | Trang chủ cửa hàng, danh mục, tìm kiếm, danh sách và chi tiết sản phẩm. |
| `cart` | Danh sách sản phẩm đã chọn, số lượng và tổng tiền tạm tính. |
| `checkout` | Chọn địa chỉ giao hàng, xác nhận đơn và khởi tạo thanh toán. |
| `payments` | Hiển thị hướng dẫn và trạng thái chuyển khoản ngân hàng mô phỏng; không xử lý tiền thật. |
| `orders` | Khách hàng xem lịch sử, chi tiết và trạng thái đơn hàng. |
| `account` | Hồ sơ cá nhân, địa chỉ nhận hàng và thông tin bảo mật tài khoản. |
| `seller` | Khu vực người bán quản lý sản phẩm, tồn kho và đơn hàng của cửa hàng. |
| `admin` | Khu vực quản trị tài khoản, vai trò/quyền, danh mục, sản phẩm và cấu hình bán hàng. |
| `messaging` | Hộp thư và hội thoại giữa khách hàng với người bán. |
| `assistant` | Giao diện chatbot hỗ trợ tìm hiểu sản phẩm và giải đáp câu hỏi thường gặp. |
| `analytics` | Dashboard và báo cáo nhận dữ liệu phân tích từ backend Python. |

## 4. Ranh giới giữa các lớp

- `core` chứa năng lực dùng toàn ứng dụng như API client, interceptor, guard, cấu hình và tiện ích nền tảng. Không đặt logic riêng của sản phẩm, đơn hàng hay thanh toán tại đây.
- `layout` chứa khung hiển thị chung. Không gọi API nghiệp vụ trực tiếp từ header hoặc sidebar.
- `shared` chứa thành phần giao diện, pipe và tiện ích chỉ khi nhiều feature cùng cần dùng. Thành phần chỉ có một nơi sử dụng nên ở chính feature đó.
- Mỗi feature sở hữu trang, component, model, service và route riêng. Giao tiếp với backend qua REST API bằng API client chung.
- Component trình bày không tự gọi HTTP. Page gọi service của feature; service dùng API client trong `core`.
- Không trả hoặc dùng entity cơ sở dữ liệu làm model giao diện. Model frontend bám theo DTO/response của API.
- Cấu hình URL backend theo môi trường trong `src/environments`; không hardcode địa chỉ API trong feature.

## 5. Quy ước route và quyền

Khi bắt đầu viết một feature có màn hình, tạo file route riêng như `auth.routes.ts` hoặc `orders.routes.ts` và nạp bằng lazy loading trong `app.routes.ts`. Màn hình cần đăng nhập hoặc quyền cụ thể được bảo vệ bằng guard và permission do lớp xác thực cung cấp. Không tự kiểm tra vai trò bằng các chuỗi rải rác trong component.

Route và menu có thể được chia theo nhóm người dùng: khách mua, người bán và quản trị. Quyền truy cập phải được xác thực ở backend; ẩn menu ở frontend chỉ là điều khiển trải nghiệm, không thay thế kiểm tra quyền API.

## 6. Luồng nghiệp vụ tổng quát

```text
storefront → cart → checkout → payments → orders
                   account ────────┘

seller ↔ messaging ↔ customer
assistant → REST API chatbot
analytics → REST API backend Python
```

Với thanh toán chuyển khoản mô phỏng, frontend gửi yêu cầu tạo thanh toán tới backend, hiển thị thông tin giao dịch giả lập, sau đó đọc trạng thái từ API. Frontend không tự xác nhận đơn đã trả tiền chỉ dựa trên thao tác người dùng.

## 7. Thứ tự triển khai đề xuất

1. `auth` và `account`: đăng nhập, đăng ký, token và thông tin người dùng.
2. `storefront` và `cart`: duyệt sản phẩm, tìm kiếm và quản lý giỏ hàng.
3. `checkout`, `payments` và `orders`: hoàn tất luồng mua hàng với thanh toán mô phỏng.
4. `seller` và `admin`: quản lý sản phẩm, tồn kho, đơn hàng và quyền.
5. `messaging` và `assistant`: hội thoại người mua/người bán và chatbot.
6. `analytics`: kết nối API Python và hoàn thiện dashboard.

Feature `storefront` hiện triển khai trang Home tại route gốc, sử dụng layout chung và được bảo vệ bởi `authGuard`. Các feature, API nghiệp vụ và giao diện còn lại sẽ được làm dần theo thứ tự trên.
