import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@platform/shared';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';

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
  ],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent {
  protected readonly authService = inject(AuthService);

  @Input() collapsed = false;
  @Input() mobile = false;
  @Output() readonly toggleCollapsed = new EventEmitter<void>();
  // Để layout xử lý kết thúc phiên và điều hướng thay vì để sidebar nắm logic xác thực.
  @Output() readonly logoutRequested = new EventEmitter<void>();

  // API hồ sơ có thể trả tên ở nhiều trường; username là phương án dự phòng cuối.
  get userName(): string {
    const user = this.authService.currentUser();
    return user?.fullName || user?.name || user?.userName || user?.username || 'Người dùng';
  }

  // Dùng chữ cái đầu để avatar vẫn có nội dung khi hồ sơ thiếu tên hợp lệ.
  get userInitial(): string {
    return this.userName.trim().charAt(0).toLocaleUpperCase() || 'U';
  }
}
