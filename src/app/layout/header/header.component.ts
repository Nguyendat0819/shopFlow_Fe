import { Component, EventEmitter, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiKitModule } from '@shared';
import { UiKitModule } from '@shared';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, UiKitModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  @Output() readonly menuToggle = new EventEmitter<void>();
}
