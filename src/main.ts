import { registerLocaleData } from '@angular/common';
import vi from '@angular/common/locales/vi';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// Đăng ký locale vi khớp provideNzI18n(vi_VN) để ss-datepicker / DatePipe định dạng ngày giờ không lỗi runtime.
registerLocaleData(vi);

bootstrapApplication(AppComponent, appConfig).catch((error: unknown) => {
  console.error('Không thể khởi động ShopFlow:', error);
});
