import { Component, DestroyRef, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Observable, finalize, map } from 'rxjs';
import { toDisplayDate } from '@platform/shared';
import {
  SsConfirmService,
  SsDataTableComponent,
  SsDialogService,
  SsInputComponent,
  SsLoadingService,
  SsToastService,
  fromSpringPage,
  ssFormatNumber,
  toPageRequest,
  toSortParams,
  type SsDtActionClick,
  type SsDtButton,
  type SsDtColumn,
  type SsDtConfig,
  type SsDtPage,
  type SsDtQuery,
} from '@platform/ui-kit';
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@core/constants/app.constants';
import type { ApiError } from '@core/models/api-error.model';
import { RoleCreateDialogComponent } from '../components/role-create-dialog/role-create-dialog.component';
import { RoleDetailDialogComponent } from '../components/role-detail-dialog/role-detail-dialog.component';
import { RoleEditDialogComponent } from '../components/role-edit-dialog/role-edit-dialog.component';
import type { RoleDetailResponse } from '../models/role-detail-response.model';
import type { RoleResponse } from '../models/role-response.model';
import type { RoleSearchRequest } from '../models/role-search-request.model';
import { RoleAdminService } from '../services/role-admin.service';

const ROLE_PRIMARY_ACTION = {
  CREATE: 'create',
} as const;

const ROLE_ROW_ACTION = {
  VIEW_DETAIL: 'view-detail',
  EDIT: 'edit',
  DELETE: 'delete',
} as const;

const ROLE_ERROR_CODES = {
  NOT_FOUND: 'RL-001',
} as const;

const ROLE_DIALOG_WIDTH = 600;

@Component({
  selector: 'app-role-page',
  standalone: true,
  imports: [FormsModule, SsDataTableComponent, SsInputComponent],
  templateUrl: './role-page.component.html',
  styleUrl: './role-page.component.css',
})
export class RolePageComponent implements OnInit {
  private readonly roleAdminService = inject(RoleAdminService);
  private readonly confirmService = inject(SsConfirmService);
  private readonly dialogService = inject(SsDialogService);
  private readonly loadingService = inject(SsLoadingService);
  private readonly toastService = inject(SsToastService);
  private readonly destroyRef = inject(DestroyRef);

  private loadingDetail = false;
  private loadingImpact = false;
  private deletingRole = false;

  @ViewChild(SsDataTableComponent)
  protected roleTable?: SsDataTableComponent<RoleResponse>;

  @ViewChild('roleFilterTemplate', { static: true })
  private readonly roleFilterTemplate?: TemplateRef<unknown>;

  // Bề rộng thiết kế (mốc 1920px) cho toàn bộ 6 cột: tổng cộng 60 STT + 150 + 190 + 240 + 130 + 150 + 160 + 64 thao tác = 1144px.
  // Không truyền settings.scrollX để ss-data-table.autoScrollX() tự cộng theo cột đang hiện và co theo --font-size-base
  // (~981px ở 1280px <= ~997px vùng khả dụng cả khi có thanh cuộn dọc), đồng thời giãn đều tỷ lệ các cột trên màn rộng.
  readonly columns: SsDtColumn<RoleResponse>[] = [
    {
      key: 'code',
      header: 'Mã vai trò',
      field: 'code',
      type: 'link',
      width: '150px',
      sortable: true,
      filterable: true,
      noWrap: true,
      onClick: (row) => this.openRoleDetail(row),
    },
    {
      key: 'roleName',
      header: 'Tên vai trò',
      field: 'roleName',
      width: '190px',
      sortable: true,
      filterable: true,
    },
    {
      key: 'description',
      header: 'Mô tả',
      field: 'description',
      width: '240px',
      maxLines: 2,
      sortable: false,
      format: (row) => row.description?.trim() || '—',
    },
    {
      key: 'createdBy',
      header: 'Người tạo',
      field: 'createdBy',
      width: '130px',
      sortable: true,
      noWrap: true,
      format: (row) => row.createdBy?.trim() || '—',
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      field: 'createdAt',
      width: '150px',
      align: 'center',
      sortable: true,
      noWrap: true,
      format: (row) => toDisplayDate(row.createdAt, 'dd/MM/yyyy HH:mm'),
    },
    {
      key: 'updatedAt',
      header: 'Ngày cập nhật',
      field: 'updatedAt',
      width: '160px',
      align: 'center',
      sortable: true,
      noWrap: true,
      format: (row) => toDisplayDate(row.updatedAt, 'dd/MM/yyyy HH:mm'),
    },
  ];

  tableSettings: SsDtConfig<RoleResponse> = {};

  // Khởi tạo cấu hình bảng một lần duy nhất sau khi đã có filterTemplate để tránh nạp trùng API.
  ngOnInit(): void {
    this.tableSettings = {
      title: 'Quản lý vai trò',
      description: 'Tra cứu danh sách vai trò và tạo mới vai trò phân quyền trong hệ thống.',
      cardIcon: 'team',
      rowKey: 'code',
      showIndex: true,
      searchable: true,
      searchPlaceholder: 'Tìm theo tên vai trò...',
      searchMaxLength: 100,
      showFilter: true,
      showSort: true,
      showSetting: true,
      serverSide: true,
      pageSize: DEFAULT_PAGE_SIZE,
      pageSizeOptions: [...PAGE_SIZE_OPTIONS],
      emptyText: 'Chưa có vai trò nào phù hợp.',
      errorText: 'Không tải được danh sách vai trò.',
      filterTemplate: this.roleFilterTemplate,
      primaryButtons: [
        {
          key: ROLE_PRIMARY_ACTION.CREATE,
          label: 'Thêm mới',
          type: 'primary',
          icon: 'plus',
        },
      ],
      rowActions: [
        {
          key: ROLE_ROW_ACTION.VIEW_DETAIL,
          label: 'Xem chi tiết',
          icon: 'eye',
        },
        {
          key: ROLE_ROW_ACTION.EDIT,
          label: 'Chỉnh sửa',
          icon: 'edit',
        },
        {
          key: ROLE_ROW_ACTION.DELETE,
          label: 'Xóa',
          icon: 'delete',
          danger: true,
        },
      ],
      dataSource: (query) => this.loadRoles(query),
    };
  }

  // Xử lý nút hành động chính trên thanh công cụ bảng.
  onPrimaryButtonClick(button: SsDtButton): void {
    if (button.key === ROLE_PRIMARY_ACTION.CREATE) {
      this.openCreateRoleDialog();
    }
  }

  // Xử lý thao tác theo từng dòng vai trò trong menu cột thao tác.
  onRowAction(event: SsDtActionClick<RoleResponse>): void {
    if (event.action.key === ROLE_ROW_ACTION.VIEW_DETAIL) {
      this.openRoleDetail(event.row);
    } else if (event.action.key === ROLE_ROW_ACTION.EDIT) {
      this.openEditRoleDialog(event.row);
    } else if (event.action.key === ROLE_ROW_ACTION.DELETE) {
      this.confirmDeleteRole(event.row);
    }
  }

  // Thông báo lỗi tải danh sách khi dataSource trả lỗi từ BaseService.
  onLoadError(error: unknown): void {
    this.toastService.show({
      severity: 'error',
      summary: 'Không thể tải danh sách vai trò',
      detail: this.getErrorMessage(
        error,
        'Không thể tải danh sách vai trò lúc này. Vui lòng thử lại.',
      ),
    });
  }

  // Gọi API GET /api/admin/roles/{code} lấy dữ liệu mới nhất rồi mở hộp thoại chi tiết vai trò.
  private openRoleDetail(row: RoleResponse): void {
    const code = (row.code ?? '').trim();
    if (!code || this.loadingDetail) {
      return;
    }

    this.loadingDetail = true;
    this.loadingService.show('Đang tải chi tiết vai trò...');

    this.roleAdminService
      .getDetailRole(code)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.loadingDetail = false;
          this.loadingService.hide();
        }),
      )
      .subscribe({
        next: (response) => {
          this.dialogService.open<RoleDetailResponse, void>(RoleDetailDialogComponent, {
            title: 'Chi tiết vai trò',
            width: ROLE_DIALOG_WIDTH,
            data: response.data,
            buttons: [{ label: 'Đóng', action: 'close', color: 'neutral', variant: 'outline' }],
          });
        },
        error: (error: unknown) => {
          this.toastService.show({
            severity: 'error',
            summary: 'Không thể tải chi tiết vai trò',
            detail: this.getErrorMessage(
              error,
              'Không thể tải chi tiết vai trò lúc này. Vui lòng thử lại.',
            ),
          });

          // Vai trò vừa bị xóa/vô hiệu hóa (404 / RL-001): nạp lại bảng để đồng bộ dữ liệu hiển thị.
          if (this.isRoleNotFoundError(error)) {
            this.roleTable?.reload();
          }
        },
      });
  }

  // Gọi API GET /api/admin/roles/{code} lấy dữ liệu mới nhất rồi mở hộp thoại chỉnh sửa vai trò.
  private openEditRoleDialog(row: RoleResponse): void {
    const code = (row.code ?? '').trim();
    if (!code || this.loadingDetail) {
      return;
    }

    this.loadingDetail = true;
    this.loadingService.show('Đang tải thông tin vai trò...');

    this.roleAdminService
      .getDetailRole(code)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.loadingDetail = false;
          this.loadingService.hide();
        }),
      )
      .subscribe({
        next: (response) => {
          this.dialogService
            .open<RoleDetailResponse, RoleResponse>(RoleEditDialogComponent, {
              title: 'Cập nhật vai trò',
              width: ROLE_DIALOG_WIDTH,
              maskClosable: false,
              data: response.data,
              buttons: [
                { label: 'Hủy', action: 'cancel', color: 'danger', variant: 'outline' },
                { label: 'Lưu thay đổi', action: 'confirm', color: 'primary', variant: 'solid' },
              ],
            })
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((updatedRole) => {
              if (updatedRole) {
                this.roleTable?.reload();
              }
            });
        },
        error: (error: unknown) => {
          this.toastService.show({
            severity: 'error',
            summary: 'Không thể tải thông tin vai trò',
            detail: this.getErrorMessage(
              error,
              'Không thể tải thông tin vai trò lúc này. Vui lòng thử lại.',
            ),
          });

          // Vai trò vừa bị xóa/vô hiệu hóa (404 / RL-001): nạp lại bảng để đồng bộ dữ liệu hiển thị.
          if (this.isRoleNotFoundError(error)) {
            this.roleTable?.reload();
          }
        },
      });
  }

  // Gọi GET /api/admin/roles/{code}/impact kiểm tra tài khoản ảnh hưởng trước khi mở hộp thoại xác nhận xóa.
  private confirmDeleteRole(row: RoleResponse): void {
    const code = (row.code ?? '').trim();
    if (!code || this.loadingImpact || this.deletingRole) {
      return;
    }

    this.loadingImpact = true;
    this.loadingService.show('Đang kiểm tra mức độ ảnh hưởng...');

    this.roleAdminService
      .getRoleDeactivationImpact(code)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.loadingImpact = false;
          this.loadingService.hide();
        }),
      )
      .subscribe({
        next: (response) => {
          const impact = response.data;
          const roleCode = impact?.roleCode?.trim() || code;
          const displayName = impact?.roleName?.trim() || (row.roleName ?? '').trim() || roleCode;
          const affectedAccountCount = Math.max(0, Number(impact?.affectedAccountCount ?? 0));

          void this.promptAndDeleteRole(roleCode, displayName, affectedAccountCount);
        },
        error: (error: unknown) => {
          this.toastService.show({
            severity: 'error',
            summary: 'Không thể kiểm tra mức độ ảnh hưởng',
            detail: this.getErrorMessage(
              error,
              'Không thể kiểm tra mức độ ảnh hưởng của vai trò lúc này. Vui lòng thử lại.',
            ),
          });

          // Vai trò đã bị xóa/vô hiệu hóa trước đó (404 / RL-001): nạp lại bảng để đồng bộ danh sách.
          if (this.isRoleNotFoundError(error)) {
            this.roleTable?.reload();
          }
        },
      });
  }

  // Hiển thị xác nhận kèm số tài khoản ảnh hưởng rồi gọi DELETE /api/admin/roles/{code} xóa mềm vai trò.
  private async promptAndDeleteRole(
    code: string,
    displayName: string,
    affectedAccountCount: number,
  ): Promise<void> {
    const formattedCount = ssFormatNumber(affectedAccountCount);
    const confirmContent =
      affectedAccountCount > 0
        ? `Vai trò "${displayName}" (${code}) hiện đang ảnh hưởng đến "${formattedCount} tài khoản". Khi xóa mềm, liên kết vẫn được giữ nguyên nhưng vai trò sẽ ngừng hoạt động trong hệ thống. Bạn có chắc chắn muốn tiếp tục xóa?`
        : `Vai trò "${displayName}" (${code}) hiện không ảnh hưởng đến tài khoản nào ("0 tài khoản"). Bạn có chắc chắn muốn xóa vai trò này?`;

    const confirmed = await this.confirmService.confirm('Xác nhận xóa vai trò', confirmContent, {
      type: 'danger',
      okText: 'Xóa vai trò',
      cancelText: 'Hủy',
    });

    if (!confirmed || this.deletingRole) {
      return;
    }

    this.deletingRole = true;
    this.loadingService.show('Đang xóa vai trò...');

    this.roleAdminService
      .deleteRole(code)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.deletingRole = false;
          this.loadingService.hide();
        }),
      )
      .subscribe({
        next: (response) => {
          const deletedName = response.data?.roleName?.trim() || displayName;
          this.toastService.show({
            severity: 'success',
            summary: 'Xóa vai trò thành công',
            detail: `Đã xóa vai trò "${deletedName}" (${code}).`,
          });
          this.roleTable?.reload();
        },
        error: (error: unknown) => {
          this.toastService.show({
            severity: 'error',
            summary: 'Không thể xóa vai trò',
            detail: this.getErrorMessage(error, 'Không thể xóa vai trò lúc này. Vui lòng thử lại.'),
          });

          // Vai trò đã bị xóa trước đó (404 / RL-001): nạp lại bảng để đồng bộ danh sách.
          if (this.isRoleNotFoundError(error)) {
            this.roleTable?.reload();
          }
        },
      });
  }

  // Mở hộp thoại thêm mới vai trò và tải lại bảng ngay sau khi tạo thành công.
  private openCreateRoleDialog(): void {
    this.dialogService
      .open<null, RoleResponse>(RoleCreateDialogComponent, {
        title: 'Thêm mới vai trò',
        width: ROLE_DIALOG_WIDTH,
        maskClosable: false,
        buttons: [
          { label: 'Hủy', action: 'cancel', color: 'danger', variant: 'outline' },
          { label: 'Tạo vai trò', action: 'confirm', color: 'primary', variant: 'solid' },
        ],
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((createdRole) => {
        if (createdRole) {
          this.roleTable?.reload();
        }
      });
  }

  // Chuyển query của ss-data-table sang RoleSearchRequest khớp API GET /api/admin/roles.
  private loadRoles(query: SsDtQuery): Observable<SsDtPage<RoleResponse>> {
    const pageReq = toPageRequest(query);
    const sorts = toSortParams(query);
    const filterCode = query.filter['code']?.trim() || undefined;
    // Backend hiện chưa lọc theo PageDto.search; ánh xạ ô tìm nhanh vào roleName nếu drawer chưa nhập roleName.
    const filterRoleName = query.filter['roleName']?.trim() || query.search.trim() || undefined;

    const request: RoleSearchRequest = {
      page: pageReq.page,
      size: pageReq.size,
      code: filterCode,
      roleName: filterRoleName,
      sort: pageReq.sort,
      direction: pageReq.sortDirection,
      sorts: sorts.length ? sorts : undefined,
    };

    return this.roleAdminService
      .searchRoles(request)
      .pipe(map((response) => fromSpringPage(response.data)));
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (this.isApiError(error) && error.message.trim()) {
      return error.message;
    }

    return fallback;
  }

  private isRoleNotFoundError(error: unknown): boolean {
    if (!this.isApiError(error)) {
      return false;
    }

    return error.status === 404 || error.errorDetail?.code === ROLE_ERROR_CODES.NOT_FOUND;
  }

  private isApiError(error: unknown): error is ApiError {
    return (
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      typeof (error as { message: unknown }).message === 'string' &&
      'status' in error &&
      typeof (error as { status: unknown }).status === 'number'
    );
  }
}
