import { ApiResponse } from './api-response.interface';

// Lỗi mà BaseService.handleError ném ra cho màn. Khai đúng những trường handleError thật sự tạo,
// không thêm trường nào khác: gõ sai tên trường thì biên dịch báo ngay thay vì im lặng trả undefined.
export interface ApiError {
  // Câu tiếng Việt đã chuẩn hoá, hiện thẳng lên toast hoặc chữ đỏ.
  message: string;
  // Mã HTTP gốc; màn phân nhánh theo mã (409 -> hỏi xoá cưỡng bức, 404 -> chưa có dữ liệu).
  status: number;
  // Map <tên field> -> câu lỗi của lỗi validate, để form gắn lỗi lên đúng ô nhập.
  fieldErrors: Record<string, string> | null;
  // Thân response gốc của BE (code, message, data) khi BE trả JSON; null khi lỗi mạng hoặc không có thân.
  errorDetail: ApiResponse<unknown> | null;
  // traceId BE gắn vào mọi ApiResponse, dùng để ghép lỗi người dùng báo với log BE.
  traceId?: string;
}
