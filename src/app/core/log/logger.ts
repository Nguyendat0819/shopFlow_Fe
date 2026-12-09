import { environment } from '../../../environments/environment';

// Hàm rỗng thay cho console khi công tắc log tắt.
const noop = (..._args: unknown[]): void => undefined;

// Ghi log truy vết của toàn app; một công tắc duy nhất là environment.logEnabled, tắt ở đó là mọi chỗ gọi hết log.
// bind giữ nguyên dòng gọi gốc trong DevTools (không hiện dòng của tệp này).
export const logInfo: (...args: unknown[]) => void = environment.logEnabled ? console.log.bind(console) : noop;
export const logWarn: (...args: unknown[]) => void = environment.logEnabled ? console.warn.bind(console) : noop;
export const logError: (...args: unknown[]) => void = environment.logEnabled ? console.error.bind(console) : noop;
