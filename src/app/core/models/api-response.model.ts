export interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
  traceId?: string;
  transactionTime?: string;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
