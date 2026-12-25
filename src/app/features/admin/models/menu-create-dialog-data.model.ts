import type { MenuResponse } from './menu-response.model';

export interface MenuCreateDialogData {
  parentMenu: Pick<MenuResponse, 'code' | 'menuName' | 'icon'> | null;
}
