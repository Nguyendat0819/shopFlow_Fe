// Bộ đường dẫn CRUD chuẩn (theo mẫu Spring: /search /create /update /detail /delete).
export interface CrudEndpoints {
  BASE: string;
  SEARCH: string;
  CREATE: string;
  UPDATE: string;
  DETAIL: string;
  DELETE: string;
}
