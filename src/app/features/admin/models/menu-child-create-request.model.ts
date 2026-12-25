export interface MenuChildCreateRequest {
  code: string;
  menuName: string;
  routePath: string | null;
  icon: string | null;
  sortOrder: number;
}
