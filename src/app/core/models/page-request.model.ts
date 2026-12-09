export type SortDirection = 'ASC' | 'DESC';

export interface PageRequest {
  page?: number;
  size?: number;
  sort?: string;
  sortDirection?: SortDirection;
  sorts?: string[];
  search?: string;
}
