import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'formatCurrency',
  standalone: true,
})
export class FormatCurrencyPipe implements PipeTransform {
  transform(value: number | string | null | undefined, currency = 'VND', locale = 'vi-VN'): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }

    const amount = typeof value === 'string' ? Number(value) : value;
    if (!Number.isFinite(amount)) {
      return String(value);
    }

    if (currency.toUpperCase() === 'VND') {
      return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount) + ' VNĐ';
    }

    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  }
}
