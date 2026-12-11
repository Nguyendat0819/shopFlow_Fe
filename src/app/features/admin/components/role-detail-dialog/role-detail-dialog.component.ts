import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  SS_DIALOG_DATA,
  SsInputComponent,
  SsSectionComponent,
  SsTextareaComponent,
  SsViewModeDirective,
} from '@platform/ui-kit';
import type { RoleDetailResponse } from '../../models/role-detail-response.model';

@Component({
  selector: 'app-role-detail-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SsSectionComponent,
    SsViewModeDirective,
    SsInputComponent,
    SsTextareaComponent,
  ],
  templateUrl: './role-detail-dialog.component.html',
  styleUrl: './role-detail-dialog.component.css',
})
export class RoleDetailDialogComponent {
  private readonly role = inject<RoleDetailResponse | null>(SS_DIALOG_DATA, { optional: true });

  // Dùng chung các form control của ui-kit dưới [ssViewMode] khớp RoleDetailResponse.
  readonly form = new FormGroup({
    code: new FormControl(this.role?.code?.trim() ?? '', { nonNullable: true }),
    roleName: new FormControl(this.role?.roleName?.trim() ?? '', { nonNullable: true }),
    description: new FormControl(this.role?.description?.trim() ?? '', { nonNullable: true }),
  });
}
