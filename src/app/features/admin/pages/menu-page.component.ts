import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Observable, finalize, map } from 'rxjs';
import {
  SsConfirmService,
  SsDataTableComponent,
  SsDialogService,
  SsInputComponent,
  SsLoadingService,
  SsSelectComponent,
  SsToastService,
  fromSpringPage,
  toPageRequest,
  toSortParams,
  type SsDtActionClick,
  type SsDtButton,
  type SsDtColumn,
  type SsDtConfig,
  type SsDtPage,
  type SsDtQuery,
  type SsSelectOption,
} from '@platform/ui-kit';
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@core/constants/app.constants';
import { isRegisteredMenuIcon } from '@core/constants/menu-icons.constant';
import { CoreMenuService } from '@core/menu/menu.service';
import type { ApiError } from '@core/models/api-error.model';
import { MenuCreateDialogComponent } from '../components/menu-create-dialog/menu-create-dialog.component';
import { MenuEditDialogComponent } from '../components/menu-edit-dialog/menu-edit-dialog.component';
import type { MenuResponse, MenuStatus } from '../models/menu-response.model';
import type { MenuSearchRequest } from '../models/menu-search-request.model';
import { MenuAdminService } from '../services/menu-admin.service';

const MENU_PRIMARY_ACTION = {
  CREATE: 'create',
} as const;

const MENU_ROW_ACTION = {
  EDIT: 'edit',
  ACTIVATE: 'activate',
  DISABLE: 'disable',
  DELETE: 'delete',
} as const;

const MENU_ERROR_CODES = {
  NOT_FOUND: 'MN-001',
} as const;

const MENU_DIALOG_WIDTH = 640;

@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzIconModule,
    SsDataTableComponent,
    SsInputComponent,
    SsSelectComponent,
  ],
  templateUrl: './menu-page.component.html',
  styleUrl: './menu-page.component.css',
})
export class MenuPageComponent implements OnInit {
  private readonly menuAdminService = inject(MenuAdminService);
  private readonly coreMenuService = inject(CoreMenuService);
  private readonly confirmService = inject(SsConfirmService);
  private readonly dialogService = inject(SsDialogService);
  private readonly loadingService = inject(SsLoadingService);
  private readonly toastService = inject(SsToastService);
  private readonly destroyRef = inject(DestroyRef);

  private updatingStatus = false;
  private deletingMenu = false;

  @ViewChild(SsDataTableComponent)
  protected menuTable?: SsDataTableComponent<MenuResponse>;

  @ViewChild('menuFilterTemplate', { static: true })
  private readonly menuFilterTemplate?: TemplateRef<unknown>;

  @ViewChild('iconCellTemplate', { static: true })
  private readonly iconCellTemplate?: TemplateRef<unknown>;

  protected readonly isRegisteredMenuIcon = isRegisteredMenuIcon;

  protected readonly menuStatusOptions: SsSelectOption[] = [
    { label: 'Đang hoạt động', value: 'ACTIVE' },
    { label: 'Ngừng hoạt động', value: 'DISABLED' },
  ];

  columns: SsDtColumn<MenuResponse>[] = [];
  tableSettings: SsDtConfig<MenuResponse> = {};

  // Khởi tạo cấu hình bảng một lần duy nhất sau khi đã có filterTemplate và iconCellTemplate để tránh nạp trùng API.
  ngOnInit(): void {
    this.columns = [
      {
        key: 'code',
        header: 'Mã menu',
        field: 'code',
        width: '150px',
        sortable: true,
        filterable: true,
        noWrap: true,
      },
      {
        key: 'menuName',
        header: 'Tên menu',
        field: 'menuName',
        width: '190px',
        sortable: true,
        filterable: true,
      },
      {
        key: 'parentCode',
        header: 'Menu cha',
        field: 'parentCode',
        width: '140px',
        sortable: true,
        noWrap: true,
        format: (row) => row.parentCode?.trim() || '—',
      },
      {
        key: 'routePath',
        header: 'Đường dẫn',
        field: 'routePath',
        width: '190px',
        sortable: true,
        format: (row) => row.routePath?.trim() || '—',
      },
      {
        key: 'icon',
        header: 'Biểu tượng',
        field: 'icon',
        width: '150px',
        noWrap: true,
        cell: this.iconCellTemplate,
        format: (row) => row.icon?.trim() || '—',
      },
      {
        key: 'sortOrder',
        header: 'Thứ tự',
        field: 'sortOrder',
        width: '90px',
        align: 'center',
        sortable: true,
        noWrap: true,
      },
      {
        key: 'menuStatus',
        header: 'Trạng thái',
        field: 'menuStatus',
        type: 'status',
        width: '140px',
        align: 'center',
        sortable: true,
        filterable: true,
        noWrap: true,
        options: [
          { label: 'Đang hoạt động', value: 'ACTIVE', color: 'var(--color-success)' },
          { label: 'Ngừng hoạt động', value: 'DISABLED', color: 'var(--color-text-tertiary)' },
        ],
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
    ];

    this.tableSettings = {
      title: 'Quản lý menu',
      description: 'Tra cứu danh mục menu và tạo mới menu phân quyền trong hệ thống.',
      cardIcon: 'menu',
      rowKey: 'code',
      showIndex: true,
      searchable: true,
      searchPlaceholder: 'Tìm theo tên menu...',
      searchMaxLength: 150,
      showFilter: true,
      showSort: true,
      showSetting: true,
      serverSide: true,
      pageSize: DEFAULT_PAGE_SIZE,
      pageSizeOptions: [...PAGE_SIZE_OPTIONS],
      emptyText: 'Chưa có menu nào phù hợp.',
      errorText: 'Không tải được danh sách menu.',
      filterTemplate: this.menuFilterTemplate,
      primaryButtons: [
        {
          key: MENU_PRIMARY_ACTION.CREATE,
          label: 'Thêm mới',
          type: 'primary',
          icon: 'plus',
        },
      ],
      rowActions: [
        {
          key: MENU_ROW_ACTION.EDIT,
          label: 'Chỉnh sửa',
          icon: 'edit',
        },
        {
          key: MENU_ROW_ACTION.ACTIVATE,
          label: 'Kích hoạt',
          icon: 'check-circle',
          visible: (row) => row.menuStatus === 'DISABLED',
        },
        {
          key: MENU_ROW_ACTION.DISABLE,
          label: 'Ngừng hoạt động',
          icon: 'close-circle',
          danger: true,
          visible: (row) => row.menuStatus === 'ACTIVE',
        },
        {
          key: MENU_ROW_ACTION.DELETE,
          label: 'Xóa',
          icon: 'delete',
          danger: true,
        },
      ],
      dataSource: (query) => this.loadMenus(query),
    };
  }

  // Xử lý nút hành động chính trên thanh công cụ bảng.
  onPrimaryButtonClick(button: SsDtButton): void {
    if (button.key === MENU_PRIMARY_ACTION.CREATE) {
      this.openCreateMenuDialog();
    }
  }

  // Xử lý thao tác theo từng dòng menu trong menu cột thao tác.
  onRowAction(event: SsDtActionClick<MenuResponse>): void {
    if (event.action.key === MENU_ROW_ACTION.EDIT) {
      this.openEditMenuDialog(event.row);
    } else if (event.action.key === MENU_ROW_ACTION.ACTIVATE) {
      void this.confirmUpdateMenuStatus(event.row, 'ACTIVE');
    } else if (event.action.key === MENU_ROW_ACTION.DISABLE) {
      void this.confirmUpdateMenuStatus(event.row, 'DISABLED');
    } else if (event.action.key === MENU_ROW_ACTION.DELETE) {
      void this.confirmDeleteMenu(event.row);
    }
  }

  // Thông báo lỗi tải danh sách khi dataSource trả lỗi từ BaseService.
  onLoadError(error: unknown): void {
    this.toastService.show({
      severity: 'error',
      summary: 'Không thể tải danh sách menu',
      detail: this.getErrorMessage(
        error,
        'Không thể tải danh sách menu lúc này. Vui lòng thử lại.',
      ),
    });
  }

  // Mở hộp thoại thêm mới menu và tải lại bảng ngay sau khi tạo thành công.
  private openCreateMenuDialog(): void {
    this.dialogService
      .open<null, MenuResponse>(MenuCreateDialogComponent, {
        title: 'Thêm mới menu',
        width: MENU_DIALOG_WIDTH,
        maskClosable: false,
        buttons: [
          { label: 'Hủy', action: 'cancel', color: 'danger', variant: 'outline' },
          { label: 'Tạo menu', action: 'confirm', color: 'primary', variant: 'solid' },
        ],
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((createdMenu) => {
        if (createdMenu) {
          this.syncMenuViews();
        }
      });
  }

  // Mở hộp thoại cập nhật menu và tải lại bảng + sidebar ngay sau khi lưu thành công.
  private openEditMenuDialog(row: MenuResponse): void {
    this.dialogService
      .open<MenuResponse, MenuResponse>(MenuEditDialogComponent, {
        title: 'Cập nhật menu',
        width: MENU_DIALOG_WIDTH,
        maskClosable: false,
        data: row,
        buttons: [
          { label: 'Hủy', action: 'cancel', color: 'danger', variant: 'outline' },
          { label: 'Lưu thay đổi', action: 'confirm', color: 'primary', variant: 'solid' },
        ],
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updatedMenu) => {
        if (updatedMenu) {
          this.syncMenuViews();
        }
      });
  }

  // Xác nhận và gọi PATCH /api/admin/menus/{menuCode}/status để bật/tắt trạng thái hoạt động của menu.
  private async confirmUpdateMenuStatus(
    row: MenuResponse,
    targetStatus: MenuStatus,
  ): Promise<void> {
    const code = (row.code ?? '').trim();
    if (!code || this.updatingStatus) {
      return;
    }

    const displayName = (row.menuName ?? '').trim() || code;
    const isActivating = targetStatus === 'ACTIVE';
    const title = isActivating ? 'Xác nhận kích hoạt menu' : 'Xác nhận ngừng hoạt động menu';
    const content = isActivating
      ? `Menu "${displayName}" (${code}) sẽ hoạt động trở lại trên hệ thống điều hướng. Bạn có chắc chắn muốn kích hoạt?`
      : `Khi ngừng hoạt động menu "${displayName}" (${code}), menu này và các menu con trực thuộc sẽ không hiển thị trên thanh điều hướng của người dùng. Bạn có chắc chắn muốn tiếp tục?`;

    const confirmed = await this.confirmService.confirm(title, content, {
      type: isActivating ? 'info' : 'danger',
      okText: isActivating ? 'Kích hoạt' : 'Ngừng hoạt động',
      cancelText: 'Hủy',
    });

    if (!confirmed || this.updatingStatus) {
      return;
    }

    this.updatingStatus = true;
    this.loadingService.show(
      isActivating ? 'Đang kích hoạt menu...' : 'Đang ngừng hoạt động menu...',
    );

    this.menuAdminService
      .updateMenuStatus(code, { menuStatus: targetStatus })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.updatingStatus = false;
          this.loadingService.hide();
        }),
      )
      .subscribe({
        next: (response) => {
          const updatedName = response.data?.menuName?.trim() || displayName;
          this.toastService.show({
            severity: 'success',
            summary: 'Cập nhật trạng thái thành công',
            detail: isActivating
              ? `Đã kích hoạt menu "${updatedName}" (${code}).`
              : `Đã ngừng hoạt động menu "${updatedName}" (${code}).`,
          });
          this.syncMenuViews();
        },
        error: (error: unknown) => {
          this.toastService.show({
            severity: 'error',
            summary: 'Không thể cập nhật trạng thái menu',
            detail: this.getErrorMessage(
              error,
              'Không thể cập nhật trạng thái menu lúc này. Vui lòng thử lại.',
            ),
          });

          // Menu vừa bị xóa trước đó (404 / MN-001): nạp lại bảng và sidebar để đồng bộ danh sách.
          if (this.isMenuNotFoundError(error)) {
            this.syncMenuViews();
          }
        },
      });
  }

  // Xác nhận và gọi DELETE /api/admin/menus/{menuCode} xóa mềm menu, sau đó đồng bộ bảng và sidebar.
  private async confirmDeleteMenu(row: MenuResponse): Promise<void> {
    const code = (row.code ?? '').trim();
    if (!code || this.deletingMenu) {
      return;
    }

    const displayName = (row.menuName ?? '').trim() || code;
    const confirmed = await this.confirmService.confirm(
      'Xác nhận xóa menu',
      `Bạn có chắc chắn muốn xóa menu "${displayName}" (${code})? Menu đang có menu con hoặc đang được gán cho vai trò sẽ không thể xóa.`,
      {
        type: 'danger',
        okText: 'Xóa menu',
        cancelText: 'Hủy',
      },
    );

    if (!confirmed || this.deletingMenu) {
      return;
    }

    this.deletingMenu = true;
    this.loadingService.show('Đang xóa menu...');

    this.menuAdminService
      .deleteMenu(code)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.deletingMenu = false;
          this.loadingService.hide();
        }),
      )
      .subscribe({
        next: (response) => {
          const deletedName = response.data?.menuName?.trim() || displayName;
          this.toastService.show({
            severity: 'success',
            summary: 'Xóa menu thành công',
            detail: `Đã xóa menu "${deletedName}" (${code}).`,
          });
          this.syncMenuViews();
        },
        error: (error: unknown) => {
          this.toastService.show({
            severity: 'error',
            summary: 'Không thể xóa menu',
            detail: this.getErrorMessage(error, 'Không thể xóa menu lúc này. Vui lòng thử lại.'),
          });

          if (this.isMenuNotFoundError(error)) {
            this.syncMenuViews();
          }
        },
      });
  }

  // Đồng bộ đồng thời bảng Quản lý menu và thanh điều hướng sidebar sau mọi thay đổi dữ liệu menu.
  private syncMenuViews(): void {
    this.menuTable?.reload();
    this.coreMenuService.refresh();
  }

  // Chuyển query của ss-data-table sang MenuSearchRequest khớp API GET /api/admin/menus.
  private loadMenus(query: SsDtQuery): Observable<SsDtPage<MenuResponse>> {
    const pageReq = toPageRequest(query);
    const sorts = toSortParams(query);
    const filterCode = query.filter['code']?.trim() || undefined;
    // Ánh xạ ô tìm nhanh vào menuName nếu drawer chưa nhập menuName.
    const filterMenuName = query.filter['menuName']?.trim() || query.search.trim() || undefined;
    const rawStatus = query.filter['menuStatus']?.trim();
    const filterMenuStatus: MenuStatus | undefined =
      rawStatus === 'ACTIVE' || rawStatus === 'DISABLED' ? rawStatus : undefined;

    const request: MenuSearchRequest = {
      page: pageReq.page,
      size: pageReq.size,
      code: filterCode,
      menuName: filterMenuName,
      menuStatus: filterMenuStatus,
      sort: pageReq.sort,
      direction: pageReq.sortDirection,
      sorts: sorts.length ? sorts : undefined,
    };

    return this.menuAdminService
      .searchMenus(request)
      .pipe(map((response) => fromSpringPage(response.data)));
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (this.isApiError(error) && error.message.trim()) {
      return error.message;
    }

    return fallback;
  }

  private isMenuNotFoundError(error: unknown): boolean {
    if (!this.isApiError(error)) {
      return false;
    }

    return error.status === 404 || error.errorDetail?.code === MENU_ERROR_CODES.NOT_FOUND;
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
