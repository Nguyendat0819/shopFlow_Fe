import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse } from '@core/models/api-response.interface';
import { RegisterRequest } from '../models/register-request.model';
import { RegisterResponse } from '../models/register-response.model';
import { BaseService } from '@core/http/base.service';
import { API_ENDPOINTS } from '@features/auth/constants/api-endpoint';

@Injectable({ providedIn: 'root' })
export class AuthRegistrationService extends BaseService {
  protected override readonly module = 'account';

  register(request: RegisterRequest): Observable<ApiResponse<RegisterResponse>> {
    return this.post<ApiResponse<RegisterResponse>>(API_ENDPOINTS.REGIST.CREATE, request);
  }
}
