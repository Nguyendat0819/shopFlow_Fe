import {Injectable, Injector} from '@angular/core';
import {HttpClient, HttpErrorResponse, HttpHeaders, HttpResponse} from '@angular/common/http';
import {catchError, Observable, throwError} from 'rxjs';
import {logError} from '../log/logger';
import {ApiModule, apiRoot} from './api-url';
import {ApiError} from '../models/api-error.model';
import {ApiResponse} from '../models/api-response.interface';

// Lớp gốc của mọi service gọi API. Lớp con khai `module` để biết gọi service BE nào.
@Injectable()
export abstract class BaseService {
  protected http: HttpClient;

  // Module BE mà service này gọi; quyết định host và context-path của URL.
  protected abstract readonly module: ApiModule;

  // Lấy HttpClient qua injector để lớp con chỉ cần truyền injector lên.
  constructor(protected readonly injector: Injector) {
    this.http = this.injector.get(HttpClient);
  }

  // Đổi lỗi HTTP thành lỗi cho màn dùng: câu tiếng Việt, mã status và lỗi theo từng ô nhập.
  // quietStatuses: mã HTTP mà màn coi là trạng thái bình thường (vd 404 = chưa có tệp), không ghi log lỗi.
  public handleError(error: HttpErrorResponse, quietStatuses: readonly number[] = []): Observable<never> {
    const detailedError: ApiResponse<unknown> | null = error.error && typeof error.error === 'object' ? error.error : null;
    // BE gắn traceId vào mọi ApiResponse; log kèm để ghép lỗi người dùng báo với log của BE.
    const traceId = typeof detailedError?.traceId === 'string' ? detailedError.traceId : undefined;

    // Chi tiết kỹ thuật chỉ đổ ra console cho lập trình viên, KHÔNG đưa lên màn hình.
    if (!quietStatuses.includes(error.status)) {
      logError('Chi tiết lỗi:', {status: error.status, url: error.url, traceId, body: detailedError ?? error.message});
    }

    const apiError: ApiError = {
      message: this.toUserMessage(error, detailedError),
      // Giữ nguyên status: nơi gọi cần phân nhánh theo mã HTTP (vd 409 -> hỏi xoá cưỡng bức).
      status: error.status,
      // Map <tên field> -> câu lỗi, để form gắn thẳng lỗi lên đúng ô nhập.
      fieldErrors: this.toFieldErrors(detailedError),
      errorDetail: detailedError,
      traceId,
    };
    return throwError(() => apiError);
  }

  // Ranh giới: 4xx là lỗi NGHIỆP VỤ, BE trả sẵn câu tiếng Việt cho người dùng -> hiện nguyên.
  // 5xx và status 0 là lỗi HẠ TẦNG, nội dung bên trong là chuỗi kỹ thuật (tên class Java, URL nội bộ)
  // -> thay bằng câu chung.
  private toUserMessage(error: HttpErrorResponse, detailedError: any): string {
    if (error.error instanceof ErrorEvent || error.status === 0) {
      return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
    }
    if (error.status === 401) {
      return 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.';
    }
    // 403 có câu của BE (SSV-403 chung mang câu SRS hoặc câu cụ thể, mã nghiệp vụ mang câu riêng) thì hiện nguyên câu đó;
    // 403 không có thân (gateway, bảo mật tầng filter) dùng câu chung SRS.
    if (error.status === 403) {
      return this.toDetailMessage(detailedError) || 'Anh/Chị không có quyền thực hiện chức năng này.';
    }
    // Gồm cả 502/503/504 khi dịch vụ phụ thuộc không phản hồi.
    // Tuy nhiên nếu BE trả sẵn câu nghiệp vụ (vd rollback transaction) thì ưu tiên hiện câu đó.
    if (error.status >= 500) {
      return this.toDetailMessage(detailedError) || 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.';
    }
    return this.toDetailMessage(detailedError) || 'Yêu cầu không hợp lệ.';
  }

  // Lỗi validate (vd SSV-405) đặt câu cho NGƯỜI DÙNG ở data = { <field>: <câu lỗi> }, còn "message"
  // chỉ là tóm tắt kỹ thuật ("Dữ liệu không hợp lệ: code"). Vì vậy ưu tiên đọc data trước.
  // Lưu ý: data có thể là chuỗi (lỗi nghiệp vụ thường), object (lỗi theo field) hoặc mảng.
  private toDetailMessage(detailedError: any): string {
    const messages = this.collectDetailMessages(detailedError?.data);
    if (messages.length) return messages.join('; ');

    return typeof detailedError?.message === 'string' ? detailedError.message.trim() : '';
  }

  // Gom câu lỗi trong data: BE trả chuỗi, mảng hoặc map field -> câu lỗi nên phải đi đệ quy.
  private collectDetailMessages(data: any): string[] {
    if (typeof data === 'string') return data.trim() ? [data.trim()] : [];
    if (Array.isArray(data)) return data.flatMap((item) => this.collectDetailMessages(item));
    if (data && typeof data === 'object') return Object.values(data).flatMap((item) => this.collectDetailMessages(item));
    return [];
  }

  // Chỉ nhận dạng phẳng { field: 'câu lỗi' } — đúng dạng BE trả cho lỗi validate.
  private toFieldErrors(detailedError: any): Record<string, string> | null {
    const data = detailedError?.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

    const entries = Object.entries(data).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string' && !!entry[1].trim(),
    );
    return entries.length ? Object.fromEntries(entries) : null;
  }


  // Ghép gốc API: host + context path + controller; thiếu controller là lỗi lập trình nên ném ngay.
  private getBaseUrl(endpointController?: string): string {
    if (!endpointController) {
      throw new Error(`Service name không hợp lệ hoặc không được định nghĩa: ${endpointController}`);
    }
    return apiRoot(this.module) + '/' + endpointController;
  }

  // Header mặc định gửi JSON, dùng khi lời gọi không truyền header riêng.
  private getDefaultHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
    });
  }

  // Ép observe về 'body' để các hàm dưới nhận thẳng dữ liệu; headers của nơi gọi được giữ nguyên.
  // quietStatuses là tuỳ chọn riêng của BaseService nên bỏ ra, không chuyển xuống HttpClient.
  private prepareOptions<T>(options?: any): { headers?: HttpHeaders; observe: 'body'; [key: string]: any } {
    const headers = options?.headers || this.getDefaultHeaders();
    const {observe, quietStatuses, ...restOptions} = options || {};
    return {
      ...restOptions,
      headers,
      observe: 'body' as const
    };
  }

  // POST JSON; không truyền endpointController thì endpointMethod được coi là URL đầy đủ.
  public post<T>(endpointMethod: string, data: any, endpointController?: string, options?: any): Observable<T> {
    const url = endpointController ? this.getBaseUrl(endpointController) + endpointMethod : endpointMethod;
    return this.http.post<T>(url, data, this.prepareOptions(options)).pipe(
      // retry(1),
      catchError((error: HttpErrorResponse) => this.handleError(error, options?.quietStatuses))
    );
  }

  // POST multipart để tải tệp lên; không tự đặt Content-Type, để trình duyệt thêm boundary.
  // Chỉ nhận quietStatuses (không nhận options đầy đủ) vì thêm headers vào đây là mất boundary của multipart.
  public postMultipart<T>(endpointMethod: string, formData: FormData, endpointController?: string, quietStatuses?: readonly number[]): Observable<T> {
    const url = endpointController
      ? this.getBaseUrl(endpointController) + endpointMethod
      : endpointMethod;
    return this.http.post<T>(url, formData, {}).pipe(
      catchError((error: HttpErrorResponse) => this.handleError(error, quietStatuses))
    );
  }

  // POST multipart nhận NGUYÊN response dạng Blob (không qua handleError) - dùng cho
  // API có thể trả FILE khi lỗi (vd import: 2xx trả JSON, 4xx trả file .xlsx lỗi).
  // Nơi gọi tự phân nhánh next (2xx, body JSON-blob) / error (HttpErrorResponse, body Blob).
  public postMultipartBlob(endpointMethod: string, formData: FormData, endpointController?: string): Observable<HttpResponse<Blob>> {
    const url = endpointController
      ? this.getBaseUrl(endpointController) + endpointMethod
      : endpointMethod;
    return this.http.post(url, formData, {observe: 'response', responseType: 'blob'});
  }

  // GET; tham số truy vấn truyền qua options.params, options.quietStatuses là mã HTTP không ghi log lỗi.
  public get<T>(endpointMethod: string, endpointController?: string, options?: any): Observable<T> {
    const url = endpointController ? this.getBaseUrl(endpointController) + endpointMethod : endpointMethod;
    return this.http.get<T>(url, this.prepareOptions(options)).pipe(
      // retry(1),
      catchError((error: HttpErrorResponse) => this.handleError(error, options?.quietStatuses))
    );
  }

  // PUT, dùng khi cập nhật cả bản ghi.
  public put<T>(endpointMethod: string, data: any, endpointController?: string, options?: any): Observable<T> {
    const url = endpointController ? this.getBaseUrl(endpointController) + endpointMethod : endpointMethod;
    return this.http.put<T>(url, data, this.prepareOptions(options)).pipe(
      // retry(1),
      catchError((error: HttpErrorResponse) => this.handleError(error, options?.quietStatuses))
    );
  }

  // DELETE theo đường dẫn, không có body.
  public delete<T>(endpointMethod: string, endpointController?: string, options?: any): Observable<T> {
    const url = endpointController ? this.getBaseUrl(endpointController) + endpointMethod : endpointMethod;
    return this.http.delete<T>(url, this.prepareOptions(options)).pipe(
      // retry(1),
      catchError((error: HttpErrorResponse) => this.handleError(error, options?.quietStatuses))
    );
  }

  // PATCH, dùng khi chỉ cập nhật một phần bản ghi.
  public patch<T>(endpointMethod: string, data: any, endpointController?: string, options?: any): Observable<T> {
    const url = endpointController ? this.getBaseUrl(endpointController) + endpointMethod : endpointMethod;
    return this.http.patch<T>(url, data, this.prepareOptions(options)).pipe(
      // retry(1),
      catchError((error: HttpErrorResponse) => this.handleError(error, options?.quietStatuses))
    );
  }


}
