# ShopFlow features

Mỗi thư mục bên dưới là một vùng nghiệp vụ của giao diện ShopFlow. Feature `storefront` hiện có trang Home và route gốc; các feature còn lại vẫn là khung chờ triển khai.

## Quy ước bên trong feature

- `pages/`: màn hình gắn với route, điều phối component và trạng thái trang.
- `components/`: thành phần giao diện chỉ phục vụ feature đó.
- `models/`: kiểu dữ liệu TypeScript theo hợp đồng API và trạng thái giao diện của feature.
- `services/`: gọi API REST và xử lý dữ liệu thuộc feature; dùng `core` làm lớp HTTP chung.
- Khi feature có trang, thêm file route của feature rồi đăng ký bằng lazy loading trong `app.routes.ts`.

Chỉ đưa code vào `shared` khi từ hai feature trở lên thực sự dùng chung. Không truy cập cơ sở dữ liệu từ frontend và không để một feature đọc trực tiếp cấu trúc nội bộ của feature khác.

Xem [tài liệu cấu trúc dự án](../../../docs/PROJECT_STRUCTURE.md) để biết phạm vi từng feature và luồng triển khai đề xuất.
