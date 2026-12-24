import type { IconDefinition } from '@ant-design/icons-angular';
import {
  AppstoreOutline,
  AuditOutline,
  BarChartOutline,
  BarsOutline,
  BellOutline,
  CarOutline,
  ContainerOutline,
  CreditCardOutline,
  CustomerServiceOutline,
  DashboardOutline,
  DollarOutline,
  FileTextOutline,
  FolderOutline,
  GiftOutline,
  GlobalOutline,
  HomeOutline,
  InboxOutline,
  KeyOutline,
  LineChartOutline,
  LockOutline,
  MenuOutline,
  MessageOutline,
  PieChartOutline,
  RobotOutline,
  SafetyCertificateOutline,
  SettingOutline,
  ShopOutline,
  ShoppingCartOutline,
  ShoppingOutline,
  StarOutline,
  TagsOutline,
  TeamOutline,
  UnorderedListOutline,
  UserOutline,
  WalletOutline,
} from '@ant-design/icons-angular/icons';
import type { SsSelectOption } from '@platform/ui-kit';

export interface MenuIconOption extends SsSelectOption {
  value: string;
  label: string;
  name: string;
}

interface MenuIconItem {
  value: string;
  name: string;
  definition: IconDefinition;
}

const MENU_ICON_CATALOG: readonly MenuIconItem[] = [
  { value: 'home', name: 'Trang chủ', definition: HomeOutline },
  { value: 'dashboard', name: 'Bảng điều khiển', definition: DashboardOutline },
  { value: 'appstore', name: 'Tổng quan / Ứng dụng', definition: AppstoreOutline },
  { value: 'menu', name: 'Menu', definition: MenuOutline },
  { value: 'bars', name: 'Danh mục', definition: BarsOutline },
  { value: 'unordered-list', name: 'Danh sách', definition: UnorderedListOutline },
  { value: 'shop', name: 'Cửa hàng', definition: ShopOutline },
  { value: 'shopping', name: 'Sản phẩm', definition: ShoppingOutline },
  { value: 'shopping-cart', name: 'Giỏ hàng', definition: ShoppingCartOutline },
  { value: 'inbox', name: 'Kho hàng', definition: InboxOutline },
  { value: 'tags', name: 'Nhãn / Phân loại', definition: TagsOutline },
  { value: 'gift', name: 'Khuyến mãi / Voucher', definition: GiftOutline },
  { value: 'file-text', name: 'Đơn hàng / Tài liệu', definition: FileTextOutline },
  { value: 'container', name: 'Quản lý lô / Kho', definition: ContainerOutline },
  { value: 'car', name: 'Vận chuyển', definition: CarOutline },
  { value: 'credit-card', name: 'Thanh toán', definition: CreditCardOutline },
  { value: 'wallet', name: 'Ví / Tài chính', definition: WalletOutline },
  { value: 'dollar', name: 'Doanh thu', definition: DollarOutline },
  { value: 'team', name: 'Vai trò / Nhóm', definition: TeamOutline },
  { value: 'user', name: 'Tài khoản / Hồ sơ', definition: UserOutline },
  { value: 'safety-certificate', name: 'Phân quyền / Bảo mật', definition: SafetyCertificateOutline },
  { value: 'lock', name: 'Quyền hạn', definition: LockOutline },
  { value: 'key', name: 'Khóa truy cập', definition: KeyOutline },
  { value: 'bar-chart', name: 'Thống kê cột', definition: BarChartOutline },
  { value: 'line-chart', name: 'Biểu đồ xu hướng', definition: LineChartOutline },
  { value: 'pie-chart', name: 'Biểu đồ tỷ lệ', definition: PieChartOutline },
  { value: 'message', name: 'Tin nhắn / Hội thoại', definition: MessageOutline },
  { value: 'bell', name: 'Thông báo', definition: BellOutline },
  { value: 'robot', name: 'Trợ lý AI', definition: RobotOutline },
  { value: 'customer-service', name: 'Hỗ trợ khách hàng', definition: CustomerServiceOutline },
  { value: 'setting', name: 'Cài đặt hệ thống', definition: SettingOutline },
  { value: 'audit', name: 'Kiểm duyệt / Nhật ký', definition: AuditOutline },
  { value: 'folder', name: 'Thư mục', definition: FolderOutline },
  { value: 'star', name: 'Đánh giá / Nổi bật', definition: StarOutline },
  { value: 'global', name: 'Hệ thống / Website', definition: GlobalOutline },
];

// Danh sách icon Ant Design cần đăng ký trong app.config.ts để render được trên sidebar, bảng và bộ chọn menu.
export const MENU_ICON_DEFINITIONS: IconDefinition[] = MENU_ICON_CATALOG.map(
  (item) => item.definition,
);

// Danh sách lựa chọn cho ss-select; label gồm cả tên tiếng Việt và mã icon để tìm kiếm theo cả hai cách.
export const MENU_ICON_OPTIONS: MenuIconOption[] = MENU_ICON_CATALOG.map((item) => ({
  value: item.value,
  name: item.name,
  label: `${item.name} (${item.value})`,
}));

const REGISTERED_MENU_ICON_SET = new Set(MENU_ICON_CATALOG.map((item) => item.value));

export function isRegisteredMenuIcon(icon: string | null | undefined): icon is string {
  return typeof icon === 'string' && REGISTERED_MENU_ICON_SET.has(icon.trim());
}
