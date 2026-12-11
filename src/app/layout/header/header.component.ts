import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { SsBreadcrumbService, type SsBreadcrumbItem } from '@platform/ui-kit';
import { filter } from 'rxjs';
import { UiKitModule } from '@shared';

const HOME_BREADCRUMB: SsBreadcrumbItem = { label: 'Trang chủ', path: '/' };

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [UiKitModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  private readonly router = inject(Router);
  private readonly breadcrumbService = inject(SsBreadcrumbService);

  private readonly routeItems = signal<SsBreadcrumbItem[]>(this.resolveRouteBreadcrumbs());

  // Kết hợp breadcrumb suy từ route hiện tại với ghi đè (nếu màn hình con gọi SsBreadcrumbService).
  protected readonly breadcrumbItems = computed<SsBreadcrumbItem[]>(() => {
    const base = this.routeItems();
    const override = this.breadcrumbService.override();
    if (!override || !override.items.length) {
      return base;
    }

    if (override.mode === 'all') {
      return override.items;
    }

    return [...base.slice(0, Math.max(base.length - 1, 0)), ...override.items];
  });

  // Tiêu đề rút gọn hiển thị trên thanh header di động luôn khớp cấp cuối của breadcrumb.
  protected readonly pageTitle = computed<string>(() => {
    const items = this.breadcrumbItems();
    return items[items.length - 1]?.label || HOME_BREADCRUMB.label;
  });

  @Output() readonly menuToggle = new EventEmitter<void>();

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.breadcrumbService.reset();
        this.routeItems.set(this.resolveRouteBreadcrumbs());
      });
  }

  // Duyệt cây ActivatedRouteSnapshot hiện tại để gom nhãn `data.breadcrumb` từ gốc tới trang đích.
  private resolveRouteBreadcrumbs(): SsBreadcrumbItem[] {
    const items: SsBreadcrumbItem[] = [];
    let current: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    const segments: string[] = [];

    while (current) {
      for (const segment of current.url) {
        if (segment.path) {
          segments.push(segment.path);
        }
      }

      const rawLabel = current.data?.['breadcrumb'];
      const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
      if (label) {
        const path = segments.length ? `/${segments.join('/')}` : '/';
        const last = items[items.length - 1];
        if (!last || last.label !== label) {
          items.push({ label, path: current.component ? path : undefined });
        }
      }

      current = current.firstChild;
    }

    if (!items.length) {
      return [{ label: HOME_BREADCRUMB.label }];
    }

    if (items[0].label !== HOME_BREADCRUMB.label) {
      return [HOME_BREADCRUMB, ...items];
    }

    return items;
  }
}
