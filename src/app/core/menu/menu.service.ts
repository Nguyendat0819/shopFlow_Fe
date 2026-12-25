import { HttpParams } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { BaseService } from '@core/http/base.service';
import type { ApiResponse, Page } from '@core/models/api-response.interface';
import type { MenuTreeNode } from './menu.model';

interface ActiveMenuItemDto {
  code: string;
  parentCode: string | null;
  menuName: string;
  routePath: string | null;
  icon: string | null;
  sortOrder: number;
  menuStatus: 'ACTIVE' | 'DISABLED';
}

const MENU_SYNC_ROOT = 'api/admin/menus';
const MENU_SYNC_PAGE_SIZE = 100;

// Danh sách dự phòng khi chưa có dữ liệu menu trong hệ thống hoặc người dùng không có quyền đọc danh mục quản trị.
const FALLBACK_MENUS: readonly MenuTreeNode[] = [
  {
    code: 'HOME',
    parentCode: null,
    menuName: 'Trang chủ',
    routePath: '/',
    icon: 'home',
    sortOrder: 0,
    children: [],
  },
  {
    code: 'ADMIN_ROLES',
    parentCode: null,
    menuName: 'Vai trò',
    routePath: '/admin/roles',
    icon: 'team',
    sortOrder: 1,
    children: [],
  },
  {
    code: 'ADMIN_MENUS',
    parentCode: null,
    menuName: 'Menu',
    routePath: '/admin/menus',
    icon: 'menu',
    sortOrder: 2,
    children: [],
  },
];

@Injectable({ providedIn: 'root' })
export class CoreMenuService extends BaseService {
  protected override readonly module = 'admin';

  private readonly menusState = signal<readonly MenuTreeNode[]>(FALLBACK_MENUS);
  private readonly loadFailedState = signal(false);
  readonly menus = this.menusState.asReadonly();
  readonly loadFailed = this.loadFailedState.asReadonly();

  // Tải danh sách menu ACTIVE từ backend và dựng cây điều hướng đồng bộ cho sidebar.
  refresh(): void {
    this.loadFailedState.set(false);
    const params = new HttpParams()
      .set('page', '0')
      .set('size', String(MENU_SYNC_PAGE_SIZE))
      .set('menuStatus', 'ACTIVE')
      .set('sort', 'sortOrder')
      .set('direction', 'ASC');

    this.get<ApiResponse<Page<ActiveMenuItemDto>>>('', MENU_SYNC_ROOT, {
      params,
      quietStatuses: [401, 403],
    })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        if (!response) {
          this.loadFailedState.set(true);
          this.menusState.set(FALLBACK_MENUS);
          return;
        }

        const items = response.data?.content;
        if (!items || !items.length) {
          this.menusState.set(FALLBACK_MENUS);
          return;
        }

        const tree = this.buildMenuTree(items);
        this.menusState.set(tree.length ? tree : FALLBACK_MENUS);
      });
  }

  // Khôi phục menu mặc định khi đăng xuất để không giữ cây menu của phiên trước.
  reset(): void {
    this.loadFailedState.set(false);
    this.menusState.set(FALLBACK_MENUS);
  }

  // Dựng cây menu tối đa 3 cấp, chỉ giữ các node có toàn bộ tổ tiên đang ACTIVE và sắp theo sortOrder tăng dần.
  private buildMenuTree(items: readonly ActiveMenuItemDto[]): MenuTreeNode[] {
    const nodeMap = new Map<string, MenuTreeNode>();

    for (const item of items) {
      if (item.menuStatus !== 'ACTIVE') {
        continue;
      }
      const code = item.code?.trim();
      if (!code) {
        continue;
      }
      nodeMap.set(code, {
        code,
        parentCode: item.parentCode?.trim() || null,
        menuName: item.menuName?.trim() || code,
        routePath: this.normalizeRoutePath(item.routePath),
        icon: item.icon?.trim() || null,
        sortOrder: Number.isFinite(item.sortOrder) ? item.sortOrder : 0,
        children: [],
      });
    }

    const roots: MenuTreeNode[] = [];
    for (const node of nodeMap.values()) {
      if (!node.parentCode) {
        roots.push(node);
        continue;
      }

      // Bỏ qua menu con nếu cha đã bị vô hiệu hóa hoặc bị xóa mềm (không có trong tập ACTIVE).
      const parent = nodeMap.get(node.parentCode);
      if (parent && parent.code !== node.code) {
        parent.children.push(node);
      }
    }

    const sortNodes = (list: MenuTreeNode[]): void => {
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.menuName.localeCompare(b.menuName, 'vi'));
      for (const node of list) {
        if (node.children.length) {
          sortNodes(node.children);
        }
      }
    };

    sortNodes(roots);
    return roots;
  }

  // Đảm bảo đường dẫn luôn bắt đầu bằng '/' để routerLink điều hướng tuyệt đối khi đang ở route con.
  private normalizeRoutePath(path: string | null | undefined): string | null {
    const trimmed = path?.trim();
    if (!trimmed) {
      return null;
    }
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
}
