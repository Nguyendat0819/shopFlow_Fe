import { HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseService } from '@core/http/base.service';
import type { ApiResponse, Page } from '@core/models/api-response.interface';
import { MENU_API_ENDPOINTS } from '../constants/menu-api-endpoints';
import type { MenuCreateRequest } from '../models/menu-create-request.model';
import type { MenuResponse } from '../models/menu-response.model';
import type { MenuSearchRequest } from '../models/menu-search-request.model';

@Injectable({ providedIn: 'root' })
export class MenuAdminService extends BaseService {
  protected override readonly module = 'admin';

  // Tìm kiếm phân trang danh sách menu theo hợp đồng GET /api/admin/menus của backend.
  searchMenus(request: MenuSearchRequest): Observable<ApiResponse<Page<MenuResponse>>> {
    const params = this.buildSearchParams(request);
    return this.get<ApiResponse<Page<MenuResponse>>>(
      MENU_API_ENDPOINTS.SEARCH,
      MENU_API_ENDPOINTS.ROOT,
      { params },
    );
  }

  // Tạo mới menu theo hợp đồng POST /api/admin/menus của backend.
  createMenu(request: MenuCreateRequest): Observable<ApiResponse<MenuResponse>> {
    return this.post<ApiResponse<MenuResponse>>(
      MENU_API_ENDPOINTS.CREATE,
      request,
      MENU_API_ENDPOINTS.ROOT,
    );
  }

  // Đóng gói query params khớp MenuSearchRequest/PageDto và tránh lỗi tách dấu phẩy khi GET chỉ có 1 cột sort.
  private buildSearchParams(request: MenuSearchRequest): HttpParams {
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

    const menuName = request.menuName?.trim();
    if (menuName) {
      params = params.set('menuName', menuName);
    }

    if (request.menuStatus) {
      params = params.set('menuStatus', request.menuStatus);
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
