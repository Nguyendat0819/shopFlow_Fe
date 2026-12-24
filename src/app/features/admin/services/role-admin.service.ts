import { HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseService } from '@core/http/base.service';
import type { ApiResponse, Page } from '@core/models/api-response.interface';
import { ROLE_API_ENDPOINTS } from '../constants/role-api-endpoints';
import type { RoleCreateRequest } from '../models/role-create-request.model';
import type { RoleDetailResponse } from '../models/role-detail-response.model';
import type { RoleImpactResponse } from '../models/role-impact-response.model';
import type { RoleResponse } from '../models/role-response.model';
import type { RoleSearchRequest } from '../models/role-search-request.model';
import type { RoleUpdateRequest } from '../models/role-update-request.model';

@Injectable({ providedIn: 'root' })
export class RoleAdminService extends BaseService {
  protected override readonly module = 'admin';

  // Tìm kiếm phân trang danh sách vai trò theo hợp đồng GET /api/admin/roles của backend.
  searchRoles(request: RoleSearchRequest): Observable<ApiResponse<Page<RoleResponse>>> {
    const params = this.buildSearchParams(request);
    return this.get<ApiResponse<Page<RoleResponse>>>(
      ROLE_API_ENDPOINTS.SEARCH,
      ROLE_API_ENDPOINTS.ROOT,
      { params },
    );
  }

  // Lấy thông tin chi tiết vai trò đang hoạt động theo mã khớp GET /api/admin/roles/{code}.
  getDetailRole(code: string): Observable<ApiResponse<RoleDetailResponse>> {
    return this.get<ApiResponse<RoleDetailResponse>>(
      ROLE_API_ENDPOINTS.DETAIL(code),
      ROLE_API_ENDPOINTS.ROOT,
    );
  }

  // Kiểm tra số lượng tài khoản bị ảnh hưởng trước khi xóa mềm vai trò khớp GET /api/admin/roles/{code}/impact.
  getRoleDeactivationImpact(code: string): Observable<ApiResponse<RoleImpactResponse>> {
    return this.get<ApiResponse<RoleImpactResponse>>(
      ROLE_API_ENDPOINTS.IMPACT(code),
      ROLE_API_ENDPOINTS.ROOT,
    );
  }

  // Tạo mới vai trò theo hợp đồng POST /api/admin/roles của backend.
  createRole(request: RoleCreateRequest): Observable<ApiResponse<RoleResponse>> {
    return this.post<ApiResponse<RoleResponse>>(
      ROLE_API_ENDPOINTS.CREATE,
      request,
      ROLE_API_ENDPOINTS.ROOT,
    );
  }

  // Cập nhật tên và mô tả vai trò theo hợp đồng PUT /api/admin/roles/{code} của backend.
  updateRole(code: string, request: RoleUpdateRequest): Observable<ApiResponse<RoleResponse>> {
    return this.put<ApiResponse<RoleResponse>>(
      ROLE_API_ENDPOINTS.UPDATE(code),
      request,
      ROLE_API_ENDPOINTS.ROOT,
    );
  }

  // Xóa mềm vai trò đang hoạt động theo hợp đồng DELETE /api/admin/roles/{code} của backend.
  deleteRole(code: string): Observable<ApiResponse<RoleResponse>> {
    return this.delete<ApiResponse<RoleResponse>>(
      ROLE_API_ENDPOINTS.DELETE(code),
      ROLE_API_ENDPOINTS.ROOT,
    );
  }

  // Đóng gói query params khớp RoleSearchRequest/PageDto và tránh lỗi tách dấu phẩy khi GET chỉ có 1 cột sort.
  private buildSearchParams(request: RoleSearchRequest): HttpParams {
    let params = new HttpParams();

    if (request.page !== undefined) {
      params = params.set('page', String(request.page));
    }

    if (request.size !== undefined) {
      params = params.set('size', String(request.size));
    }

    const code = request.code?.trim();
    if (code) {
      params = params.set('code', code);
    }

    const roleName = request.roleName?.trim();
    if (roleName) {
      params = params.set('roleName', roleName);
    }

    const sorts = (request.sorts ?? []).map((item) => item.trim()).filter(Boolean);
    if (sorts.length > 1) {
      // Nhiều tham số `sorts` cùng tên để Spring bind thành List<String> nguyên vẹn từng phần tử "col,dir".
      for (const item of sorts) {
        params = params.append('sorts', item);
      }
      return params;
    }

    if (sorts.length === 1) {
      // Khi chỉ có 1 cột sort trên GET, dùng cặp sort + direction để Spring không tách chuỗi theo dấu phẩy.
      const [column, dir] = sorts[0].split(',', 2).map((part) => part.trim());
      if (column && dir) {
        params = params.set('sort', column).set('direction', dir.toUpperCase());
      }
      return params;
    }

    const sort = request.sort?.trim();
    if (sort && request.direction) {
      params = params.set('sort', sort).set('direction', request.direction);
    }

    return params;
  }
}
