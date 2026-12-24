import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Observable, map } from 'rxjs';
import { toDisplayDate } from '@platform/shared';
import {
  SsDataTableComponent,
  SsDialogService,
  SsInputComponent,
  SsSelectComponent,
  SsToastService,
  fromSpringPage,
  toPageRequest,
  toSortParams,
  type SsDtButton,
  type SsDtColumn,
  type SsDtConfig,
  type SsDtPage,
  type SsDtQuery,
  type SsSelectOption,
} from '@platform/ui-kit';
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@core/constants/app.constants';
import { isRegisteredMenuIcon } from '@core/constants/menu-icons.constant';
import type { ApiError } from '@core/models/api-error.model';
import { MenuCreateDialogComponent } from '../components/menu-create-dialog/menu-create-dialog.component';
import type { MenuResponse, MenuStatus } from '../models/menu-response.model';
import type { MenuSearchRequest } from '../models/menu-search-request.model';
import { MenuAdminService } from '../services/menu-admin.service';

const MENU_PRIMARY_ACTION = {
  CREATE: 'create',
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
  private readonly dialogService = inject(SsDialogService);
  private readonly toastService = inject(SsToastService);
  private readonly destroyRef = inject(DestroyRef);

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
      dataSource: (query) => this.loadMenus(query),
    };
  }

  // Xử lý nút hành động chính trên thanh công cụ bảng.
  onPrimaryButtonClick(button: SsDtButton): void {
    if (button.key === MENU_PRIMARY_ACTION.CREATE) {
      this.openCreateMenuDialog();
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
          this.menuTable?.reload();
        }
      });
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
