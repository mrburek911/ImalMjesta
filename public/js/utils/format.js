/**
 * Formatting helpers that depend on the current language.
 */
import { t, getLanguage } from '../i18n/i18n.js';

const LOCALES = { en: 'en-GB', bs: 'bs-BA' };

/** "5 min ago", "2 h ago", or "no reports yet" for null. */
export function timeAgo(isoDate) {
  if (!isoDate) return t('time.never');
  const minutes = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000);
  if (minutes < 1) return t('time.justNow');
  if (minutes < 60) return t('time.minutesAgo', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('time.hoursAgo', { n: hours });
  const days = Math.floor(hours / 24);
  return days === 1 ? t('time.dayAgo') : t('time.daysAgo', { n: days });
}

/** Minutes until a date (never negative). */
export function minutesUntil(isoDate) {
  return Math.max(0, Math.ceil((new Date(isoDate).getTime() - Date.now()) / 60000));
}

export function formatPrice(pricePerHour) {
  if (!pricePerHour) return t('price.free');
  return t('price.perHour', { price: formatNumber(pricePerHour, 2) });
}

export function formatTimeLimit(minutes) {
  if (!minutes) return t('time.noLimit');
  if (minutes % 60 === 0) return t('time.limitHours', { n: minutes / 60 });
  return t('time.limitMinutes', { n: minutes });
}

export function formatPayment(methods) {
  if (!methods?.length) return t('payment.none');
  return methods.map((m) => t(`payment.${m}`)).join(', ');
}

export function formatNumber(value, decimals = 0) {
  return new Intl.NumberFormat(LOCALES[getLanguage()], {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatDate(isoDate, withTime = false) {
  const options = withTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' };
  return new Intl.DateTimeFormat(LOCALES[getLanguage()], options).format(new Date(isoDate));
}

export function formatClock(date = new Date()) {
  return new Intl.DateTimeFormat(LOCALES[getLanguage()], { timeStyle: 'short' }).format(date);
}

/** Translate an ApiError (or any error) into a user-facing message. */
export function errorMessage(err) {
  const key = `errors.${err?.code}`;
  const text = t(key);
  return text === key ? t('errors.generic') : text;
}
