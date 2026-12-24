export type MenuStatus = 'ACTIVE' | 'DISABLED';

export interface MenuResponse {
  code: string;
  parentCode: string | null;
  menuName: string;
  routePath: string | null;
  icon: string | null;
  sortOrder: number;
  menuStatus: MenuStatus;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}
