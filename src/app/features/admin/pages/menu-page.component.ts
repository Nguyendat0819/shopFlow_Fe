import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  SsConfirmService,
  SsDialogService,
  SsLoadingService,
  SsToastService,
  SsTreeTableComponent,
  type SsTreeTableActionClickEvent,
  type SsTreeTableColumn,
  type SsTreeTableConfig,
  type SsTreeTableToolbarActionEvent,
} from '@platform/ui-kit';
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@core/constants/app.constants';
import { CoreMenuService } from '@core/menu/menu.service';
import type { ApiError } from '@core/models/api-error.model';
import { MenuCreateDialogComponent } from '../components/menu-create-dialog/menu-create-dialog.component';
import { MenuEditDialogComponent } from '../components/menu-edit-dialog/menu-edit-dialog.component';
import type { MenuCreateDialogData } from '../models/menu-create-dialog-data.model';
import type { MenuResponse, MenuStatus } from '../models/menu-response.model';
import { MenuAdminService } from '../services/menu-admin.service';

const MENU_PRIMARY_ACTION = {
  CREATE: 'create',
} as const;

const MENU_ROW_ACTION = {
  CREATE_CHILD: 'create-child',
  EDIT: 'edit',
  ACTIVATE: 'activate',
  DISABLE: 'disable',
  DELETE: 'delete',
} as const;

const MENU_ERROR_CODES = {
  NOT_FOUND: 'MN-001',
} as const;

const MENU_DIALOG_WIDTH = 640;
const MENU_TREE_FETCH_SIZE = 100;
const MAX_MENU_DEPTH = 3;

@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [SsTreeTableComponent],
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

  protected menus: MenuResponse[] = [];
  protected loading = false;
  protected loaded = false;
  protected hasError = false;

  readonly columns: SsTreeTableColumn<MenuResponse>[] = [
    {
      key: 'menuName',
      title: 'Tên menu',
      type: 'tree',
      field: 'menuName',
      width: '260px',
      sortable: true,
      searchable: true,
      required: true,
    },
    {
      key: 'code',
      title: 'Mã menu',
      field: 'code',
      width: '150px',
      sortable: true,
      searchable: true,
      noWrap: true,
    },
    {
      key: 'routePath',
      title: 'Đường dẫn',
      field: 'routePath',
      width: '200px',
      sortable: true,
      searchable: true,
      formatter: (value) => (typeof value === 'string' && value.trim()) || '—',
    },
    {
      key: 'icon',
      title: 'Biểu tượng',
      field: 'icon',
      width: '130px',
      noWrap: true,
      formatter: (value) => (typeof value === 'string' && value.trim()) || '—',
    },
    {
      key: 'sortOrder',
      title: 'Thứ tự',
      field: 'sortOrder',
      width: '90px',
      align: 'center',
      sortable: true,
      noWrap: true,
    },
    {
      key: 'menuStatus',
      title: 'Trạng thái',
      type: 'status',
      field: 'menuStatus',
      value: (node) => node.data?.menuStatus,
      width: '150px',
      align: 'center',
      sortable: true,
      noWrap: true,
      options: [
        { label: 'Đang hoạt động', value: 'ACTIVE', color: 'var(--color-success)' },
        { label: 'Ngừng hoạt động', value: 'DISABLED', color: 'var(--color-text-tertiary)' },
      ],
      filters: [
        { text: 'Đang hoạt động', value: 'ACTIVE' },
        { text: 'Ngừng hoạt động', value: 'DISABLED' },
      ],
    },
    {
      key: 'createdBy',
      title: 'Người tạo',
      field: 'createdBy',
      width: '130px',
      sortable: true,
      noWrap: true,
      formatter: (value) => (typeof value === 'string' && value.trim()) || '—',
    },
    {
      key: 'actions',
      title: 'Thao tác',
      type: 'actions',
      actions: [
        {
          key: MENU_ROW_ACTION.CREATE_CHILD,
          label: 'Thêm menu con',
          icon: 'plus',
          hidden: (node) => this.isAtMaxDepth(node.data),
        },
        {
          key: MENU_ROW_ACTION.EDIT,
          label: 'Chỉnh sửa',
          icon: 'edit',
        },
        {
          key: MENU_ROW_ACTION.ACTIVATE,
          label: 'Kích hoạt',
          icon: 'check-circle',
          hidden: (node) => node.data?.menuStatus !== 'DISABLED',
        },
        {
          key: MENU_ROW_ACTION.DISABLE,
          label: 'Ngừng hoạt động',
          icon: 'close-circle',
          danger: true,
          hidden: (node) => node.data?.menuStatus !== 'ACTIVE',
        },
        {
          key: MENU_ROW_ACTION.DELETE,
          label: 'Xóa',
          icon: 'delete',
          danger: true,
        },
      ],
    },
  ];

  readonly treeConfig: SsTreeTableConfig<MenuResponse> = {
    title: 'Quản lý menu',
    description: 'Quản lý cây danh mục menu phân quyền và đồng bộ trực tiếp với thanh điều hướng.',
    showCard: true,
    showIndex: false,
    showCheckbox: false,
    showNodeIcon: true,
    selectionMode: 'none',
    rowKey: 'code',
    parentKey: 'parentCode',
    labelKey: 'menuName',
    emptyText: 'Chưa có menu nào trong hệ thống.',
    emptyFilteredText: 'Không tìm thấy menu nào phù hợp bộ lọc.',
    errorText: 'Không tải được danh sách menu.',
    toolbar: {
      search: {
        visible: true,
        placeholder: 'Tìm theo tên, mã hoặc đường dẫn menu...',
        maxLength: 150,
        clearable: true,
        fields: ['label', 'data.menuName', 'data.code', 'data.routePath'],
      },
      quickFilters: [
        {
          key: 'menuStatus',
          placeholder: 'Tất cả trạng thái',
          width: '170px',
          options: [
            { label: 'Đang hoạt động', value: 'ACTIVE' },
            { label: 'Ngừng hoạt động', value: 'DISABLED' },
          ],
        },
      ],
      filter: true,
      sort: true,
      settings: true,
      primary: true,
      primaryActions: [
        {
          key: MENU_PRIMARY_ACTION.CREATE,
          label: 'Thêm mới',
          icon: 'plus',
          type: 'primary',
        },
      ],
    },
    pagination: {
      visible: true,
      pageSize: DEFAULT_PAGE_SIZE,
      pageSizeOptions: [...PAGE_SIZE_OPTIONS],
    },
  };

  ngOnInit(): void {
    this.loadMenus();
  }

  protected onToolbarAction(event: SsTreeTableToolbarActionEvent): void {
    if (event.type === 'primary' && event.actionKey === MENU_PRIMARY_ACTION.CREATE) {
      this.openCreateMenuDialog();
    } else if (event.type === 'reload') {
      this.loadMenus();
    }
  }

  protected onActionClick(event: SsTreeTableActionClickEvent<MenuResponse>): void {
    const row = event.node.data;
    if (!row) {
      return;
    }

    if (event.action.key === MENU_ROW_ACTION.CREATE_CHILD) {
      this.openCreateChildMenuDialog(row);
    } else if (event.action.key === MENU_ROW_ACTION.EDIT) {
      this.openEditMenuDialog(row);
    } else if (event.action.key === MENU_ROW_ACTION.ACTIVATE) {
      void this.confirmUpdateMenuStatus(row, 'ACTIVE');
    } else if (event.action.key === MENU_ROW_ACTION.DISABLE) {
      void this.confirmUpdateMenuStatus(row, 'DISABLED');
    } else if (event.action.key === MENU_ROW_ACTION.DELETE) {
      void this.confirmDeleteMenu(row);
    }
  }

  protected loadMenus(): void {
    this.loading = true;
    this.hasError = false;

    this.menuAdminService
      .searchMenus({
        page: 0,
        size: MENU_TREE_FETCH_SIZE,
        sort: 'sortOrder',
        direction: 'ASC',
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.loading = false;
          this.loaded = true;
        }),
      )
      .subscribe({
        next: (response) => {
          this.menus = response.data?.content ?? [];
        },
        error: (error: unknown) => {
          this.hasError = true;
          this.toastService.show({
            severity: 'error',
            summary: 'Không thể tải danh sách menu',
            detail: this.getErrorMessage(
              error,
              'Không thể tải danh sách menu lúc này. Vui lòng thử lại.',
            ),
          });
        },
      });
  }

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

  private openCreateChildMenuDialog(parentRow: MenuResponse): void {
    this.dialogService
      .open<MenuCreateDialogData, MenuResponse>(MenuCreateDialogComponent, {
        title: 'Thêm menu con',
        width: MENU_DIALOG_WIDTH,
        maskClosable: false,
        data: { parentMenu: parentRow },
        buttons: [
          { label: 'Hủy', action: 'cancel', color: 'danger', variant: 'outline' },
          { label: 'Tạo menu con', action: 'confirm', color: 'primary', variant: 'solid' },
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

          if (this.isMenuNotFoundError(error)) {
            this.syncMenuViews();
          }
        },
      });
  }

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

  private syncMenuViews(): void {
    this.loadMenus();
    this.coreMenuService.refresh();
  }

  // Tính độ sâu hiện tại của menu (gốc = 1); ẩn nút "Thêm menu con" khi đã chạm trần MAX_MENU_DEPTH = 3.
  private isAtMaxDepth(menu: MenuResponse | undefined): boolean {
    if (!menu?.code) {
      return true;
    }

    const byCode = new Map(this.menus.map((item) => [item.code.trim(), item]));
    let depth = 1;
    let currentParent = menu.parentCode?.trim() || null;
    const visited = new Set<string>([menu.code.trim()]);

    while (currentParent && !visited.has(currentParent)) {
      visited.add(currentParent);
      depth += 1;
      if (depth >= MAX_MENU_DEPTH) {
        return true;
      }
      currentParent = byCode.get(currentParent)?.parentCode?.trim() || null;
    }

    return depth >= MAX_MENU_DEPTH;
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
