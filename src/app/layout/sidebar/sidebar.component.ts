import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  Directive,
  EventEmitter,
  Injector,
  Input,
  OnInit,
  Output,
  computed,
  effect,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { AuthService } from '@platform/shared';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { filter } from 'rxjs';
import { isRegisteredMenuIcon } from '@core/constants/menu-icons.constant';
import type { MenuTreeNode } from '@core/menu/menu.model';
import { CoreMenuService } from '@core/menu/menu.service';

@Directive({
  selector: '[appSubmenuContext]',
  exportAs: 'appSubmenuContext',
  standalone: true,
})
export class SubmenuContextDirective {
  // Angular forwards SkipSelf from the child's parent-service lookup to the
  // embedded-view injector. An empty layer consumes that flag before delegating
  // to this submenu's node injector, so the immediate parent is not skipped.
  readonly injector = Injector.create({ providers: [], parent: inject(Injector) });
}

// Sidebar: brand, menu đồng bộ từ backend và hồ sơ người dùng.
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    NzAvatarModule,
    NzDropDownModule,
    NzIconModule,
    NzMenuModule,
    SubmenuContextDirective,
  ],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent implements OnInit {
  // Trạng thái thu gọn sidebar (đồng bộ với nz-sider ở layout).
  @Input() collapsed = false;
  @Input() mobile = false;
  // Yêu cầu layout đảo trạng thái thu gọn.
  @Output() readonly toggleCollapsed = new EventEmitter<void>();
  // Để layout xử lý kết thúc phiên và điều hướng thay vì để sidebar nắm logic xác thực.
  @Output() readonly logoutRequested = new EventEmitter<void>();

  protected readonly menuService = inject(CoreMenuService);
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // Cây menu hiển thị đồng bộ trực tiếp từ CoreMenuService (giữ cả nhóm chưa có con hoặc chưa gắn routePath).
  protected readonly visibleMenu = computed(() => this.menuService.menus());

  // Trạng thái xổ/thu của từng nhóm menu cha (key = item.code).
  openMap: Record<string, boolean> = {};
  // code mục lá khớp URL hiện tại, để tô sáng.
  activeCode: string | null = null;

  constructor() {
    // Menu nạp xong sau lần vẽ đầu (F5 thẳng vào một màn) thì phải dò lại mục đang mở theo URL.
    effect(() => {
      this.visibleMenu();
      this.syncWithUrl(this.router.url);
    });
  }

  // Mỗi lần điều hướng xong thì xổ nhóm chứa màn hiện tại và tô sáng mục của nó.
  ngOnInit(): void {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => this.syncWithUrl(event.urlAfterRedirects));
  }

  // Giữ cả nhánh đang mở khi ng-zorro báo lại trạng thái mở của một nhóm cha.
  onOpenChange(code: string, open: boolean): void {
    if (!open) {
      const next = { ...this.openMap };
      for (const openCode of Object.keys(next)) {
        if (openCode === code || this.ancestorsOf(openCode).includes(code)) {
          delete next[openCode];
        }
      }
      this.openMap = next;
      return;
    }

    const next: Record<string, boolean> = {};
    for (const ancestor of this.ancestorsOf(code)) {
      next[ancestor] = true;
    }
    next[code] = true;
    for (const openCode of Object.keys(this.openMap)) {
      if (this.openMap[openCode] && this.ancestorsOf(openCode).includes(code)) {
        next[openCode] = true;
      }
    }
    this.openMap = next;
  }

  // trackBy của cây menu: khóa theo code để nạp lại menu không hủy rồi dựng lại cả cụm mục cùng nz-icon.
  trackByMenuCode(_index: number, item: MenuTreeNode): string {
    return item.code;
  }

  // Chỉ render icon đã đăng ký trong app.config.ts; các mã lạ fallback về icon menu mặc định.
  resolveIcon(icon: string | null | undefined): string {
    return isRegisteredMenuIcon(icon) ? icon.trim() : 'menu';
  }

  // API hồ sơ có thể trả tên ở nhiều trường; username là phương án dự phòng cuối.
  get userName(): string {
    const user = this.authService.currentUser();
    return user?.fullName || user?.name || user?.userName || user?.username || 'Người dùng';
  }

  // Dùng chữ cái đầu để avatar vẫn có nội dung khi hồ sơ thiếu tên hợp lệ.
  get userInitial(): string {
    return this.userName.trim().charAt(0).toLocaleUpperCase() || 'U';
  }

  // Dòng phụ dưới tên ở khối hồ sơ.
  get userRole(): string {
    return this.authService.currentUser()?.email || 'Tài khoản của tôi';
  }

  // Tìm mục lá khớp URL (khớp dài nhất), tô sáng nó và xổ các nhóm cha.
  private syncWithUrl(url: string): void {
    const path = url.split(/[?#]/)[0] || '/';
    const match = findActiveItem(this.visibleMenu(), path);
    this.activeCode = match?.code ?? null;
    if (!match) {
      return;
    }

    const ancestors = this.ancestorsOf(match.code);
    const same =
      ancestors.length === Object.keys(this.openMap).length &&
      ancestors.every((code) => this.openMap[code]);
    if (same) {
      return;
    }

    const next: Record<string, boolean> = {};
    for (const ancestor of ancestors) {
      next[ancestor] = true;
    }
    this.openMap = next;
  }

  // Chuỗi code từ gốc xuống tới (không gồm) code; rỗng nếu nằm ở cấp ngoài cùng.
  private ancestorsOf(code: string): string[] {
    const found: string[] = [];

    const walk = (items: readonly MenuTreeNode[], trail: string[]): boolean => {
      for (const item of items) {
        if (item.code === code) {
          found.push(...trail);
          return true;
        }
        if (item.children.length && walk(item.children, [...trail, item.code])) {
          return true;
        }
      }
      return false;
    };

    walk(this.visibleMenu(), []);
    return found;
  }
}

// Mục lá có path trùng URL hoặc là tiền tố theo đoạn của URL; nhiều mục khớp thì lấy path dài nhất.
function findActiveItem(items: readonly MenuTreeNode[], url: string): MenuTreeNode | null {
  const normalizedUrl = url === '/' ? '/' : url.replace(/\/+$/, '');
  let best: MenuTreeNode | null = null;
  let bestLength = 0;

  const walk = (list: readonly MenuTreeNode[]): void => {
    for (const item of list) {
      if (item.children.length) {
        walk(item.children);
        continue;
      }

      const raw = item.routePath?.trim();
      if (!raw) {
        continue;
      }

      const path = raw === '/' ? '/' : ('/' + raw.replace(/^\/+/, '')).replace(/\/+$/, '');
      const matched =
        path === '/'
          ? normalizedUrl === '/'
          : normalizedUrl === path || normalizedUrl.startsWith(path + '/');
      if (!matched) {
        continue;
      }

      if (!best || path.length > bestLength) {
        best = item;
        bestLength = path.length;
      }
    }
  };

  walk(items);
  return best;
}
