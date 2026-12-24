export interface MenuCreateRequest {
  code: string;
  parentCode: string | null;
  menuName: string;
  routePath: string | null;
  icon: string | null;
  sortOrder: number;
}
