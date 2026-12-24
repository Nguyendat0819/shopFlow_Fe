export interface MenuTreeNode {
  code: string;
  parentCode: string | null;
  menuName: string;
  routePath: string | null;
  icon: string | null;
  sortOrder: number;
  children: MenuTreeNode[];
}
