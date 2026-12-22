export type RenewalType = 'membership' | 'pt_plan';

/** Renew buttons appear this many days before expiry (matches the "Expiring Soon" filter). */
export const RENEWAL_WINDOW_DAYS = 10;

/** Format a date as YYYY-MM-DD in the user's own timezone, for <input type="date">. */
export function toDateInput(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

/** Whole calendar days until the date: 0 = today, negative = already past, null = no date. */
export function daysUntil(date?: string | Date | null): number | null {
    if (!date) return null;
    const end = new Date(date);
    if (isNaN(end.getTime())) return null;
    const now = new Date();
    const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((endDay - today) / (1000 * 60 * 60 * 24));
}

interface RenewableMember {
    planId?: unknown;
    membershipEndDate?: string | null;
    ptPlanId?: unknown;
    ptEndDate?: string | null;
}

/** True when the member has this kind of plan and it has expired or is about to. */
export function isRenewalDue(member: RenewableMember, type: RenewalType): boolean {
    const hasPlan = type === 'pt_plan' ? member.ptPlanId : member.planId;
    if (!hasPlan) return false;
    const days = daysUntil(type === 'pt_plan' ? member.ptEndDate : member.membershipEndDate);
    return days !== null && days <= RENEWAL_WINDOW_DAYS;
}

/** Continue from the current end date if it hasn't passed, so no days are lost; otherwise start today. */
export function defaultRenewalStart(currentEnd?: string | Date | null): string {
    const days = daysUntil(currentEnd);
    return toDateInput(currentEnd && days !== null && days >= 0 ? new Date(currentEnd) : new Date());
}

export function addToDateInput(value: string, { months = 0, days = 0 }: { months?: number; days?: number }): string {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '';
    date.setUTCMonth(date.getUTCMonth() + months);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().split('T')[0];
}
