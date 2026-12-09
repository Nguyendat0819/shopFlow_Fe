import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { SharedModule } from '@shared';
import {
  MOBILE_BREAKPOINT_QUERY,
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_WIDTH,
} from './layout.constants';
import { HeaderComponent } from './header/header.component';
import { SidebarComponent } from './sidebar/sidebar.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, SharedModule, RouterOutlet, HeaderComponent, SidebarComponent],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css',
})
export class LayoutComponent implements OnInit, OnDestroy {
  protected readonly sidebarWidth = SIDEBAR_WIDTH;
  protected readonly sidebarCollapsedWidth = SIDEBAR_COLLAPSED_WIDTH;
  collapsed = false;
  isMobile = false;
  mobileOpen = false;

  private mediaQuery?: MediaQueryList;
  private routerSubscription?: Subscription;
  private readonly onMobileChange = (event: MediaQueryListEvent): void => {
    this.applyMobile(event.matches);
  };

  constructor(private readonly router: Router) {}

  // Khởi tạo breakpoint và đóng drawer sau mỗi lần điều hướng hoàn tất.
  ngOnInit(): void {
    // Bước 1: Đọc trạng thái mobile ban đầu và đăng ký thay đổi breakpoint.
    this.mediaQuery = window.matchMedia(MOBILE_BREAKPOINT_QUERY);
    this.applyMobile(this.mediaQuery.matches);
    this.mediaQuery.addEventListener('change', this.onMobileChange);

    // Bước 2: Theo dõi điều hướng để đóng drawer sau khi chọn một mục menu.
    this.routerSubscription = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => (this.mobileOpen = false));
  }

  // Dọn listener và subscription khi layout bị hủy.
  ngOnDestroy(): void {
    // Bước 1: Gỡ listener breakpoint và ngừng theo dõi điều hướng.
    this.mediaQuery?.removeEventListener('change', this.onMobileChange);
    this.routerSubscription?.unsubscribe();
  }

  // Mở hoặc đóng drawer mobile, hoặc thu gọn sidebar desktop.
  toggleSidebar(): void {
    // Bước 1: Chuyển trạng thái drawer khi đang ở màn hình mobile.
    if (this.isMobile) {
      this.mobileOpen = !this.mobileOpen;
    } else {
      // Bước 2: Chuyển trạng thái thu gọn khi đang ở màn hình desktop.
      this.collapsed = !this.collapsed;
    }
  }

  // Đóng drawer khi người dùng bấm vào vùng nền phủ.
  closeMobileSidebar(): void {
    // Bước 1: Đặt drawer về trạng thái đóng.
    this.mobileOpen = false;
  }

  // Chuyển layout theo breakpoint và đóng drawer khi rời chế độ mobile.
  private applyMobile(isMobile: boolean): void {
    // Bước 1: Cập nhật chế độ hiển thị theo breakpoint hiện tại.
    this.isMobile = isMobile;

    // Bước 2: Đảm bảo drawer không còn mở khi chuyển sang desktop.
    if (!isMobile) {
      this.mobileOpen = false;
    }
  }
}
