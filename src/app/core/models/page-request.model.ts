export interface PageRequest {
  page?: number;
  size?: number;
  sort?: string;
  sortDirection?: 'ASC' | 'DESC';
  search?: string;
}
