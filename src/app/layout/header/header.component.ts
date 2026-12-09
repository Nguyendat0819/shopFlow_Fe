import { Component, EventEmitter, Output } from '@angular/core';
import type { SsBreadcrumbItem } from '@platform/ui-kit';
import { UiKitModule } from '@shared';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [UiKitModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  protected readonly breadcrumbItems: SsBreadcrumbItem[] = [{ label: 'Trang chủ' }];

  @Output() readonly menuToggle = new EventEmitter<void>();
}
