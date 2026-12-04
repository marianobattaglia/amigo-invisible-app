import type { Group } from './api/groups';

export const currentZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function today(timeZone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export function remainingDays(group: Group, now = new Date()) {
  if (!group.exchangeDate) return null;
  return (Date.parse(group.exchangeDate) - Date.parse(today(group.timeZone || 'UTC', now))) / 86_400_000;
}

export function exchangeLabel(group: Group) {
  return group.exchangeDate
    ? new Intl.DateTimeFormat('es-AR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(group.exchangeDate))
    : 'Fecha de intercambio sin definir';
}

export function budgetLabel(group: Group) {
  if (group.budget === null) return '';
  const amount = new Intl.NumberFormat('es-AR').format(group.budget);
  const prefix = group.budgetType === 'maximum' ? 'Máx. ' : group.budgetType === 'approximate' ? 'Aprox. ' : '';
  return `${prefix}$${amount}`;
}
