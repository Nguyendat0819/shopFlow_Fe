import type { SortDirection } from '@core/models/page-request.model';
import type { MenuStatus } from './menu-response.model';

export interface MenuSearchRequest {
  // Chỉ số trang 0-based (khớp PageDto.page ở backend).
  page?: number;
  // Số bản ghi mỗi trang (khớp PageDto.size).
  size?: number;
  // Lọc chính xác theo mã menu (tối đa 50 ký tự).
  code?: string;
  // Lọc gần đúng không phân biệt hoa thường theo tên menu (tối đa 150 ký tự).
  menuName?: string;
  // Lọc theo trạng thái hoạt động của menu.
  menuStatus?: MenuStatus;
  // Cột sắp xếp đơn (khớp PageDto.sort).
  sort?: string;
  // Hướng sắp xếp đơn: ASC | DESC (khớp PageDto.direction).
  direction?: SortDirection;
  // Danh sách sắp xếp đa cột dạng "col,asc" | "col,desc" (khớp PageDto.sorts).
  sorts?: string[];
}
