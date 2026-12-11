import type { SortDirection } from '@core/models/page-request.model';

export interface RoleSearchRequest {
  // Chỉ số trang 0-based (khớp PageDto.page ở backend).
  page?: number;
  // Số bản ghi mỗi trang (khớp PageDto.size, tối đa 200).
  size?: number;
  // Lọc chính xác theo mã vai trò (tối đa 50 ký tự).
  code?: string;
  // Lọc gần đúng không phân biệt hoa thường theo tên vai trò (tối đa 100 ký tự).
  roleName?: string;
  // Cột sắp xếp đơn (khớp PageDto.sort).
  sort?: string;
  // Hướng sắp xếp đơn: ASC | DESC (khớp PageDto.direction).
  direction?: SortDirection;
  // Danh sách sắp xếp đa cột dạng "col,asc" | "col,desc" (khớp PageDto.sorts).
  sorts?: string[];
}
