/**
 * Public-website maintenance mode (Admin → Settings → Website Maintenance).
 * Stored inside the `conference` settings document:
 *   siteMaintenance         — switch
 *   siteMaintenanceUntil    — "YYYY-MM-DDTHH:mm" (datetime-local, Morocco time) when the site returns
 *   siteMaintenanceMessage  — optional note shown to visitors
 * The site reopens by itself once the return time has passed.
 */
export interface SiteMaintenanceSettings {
    siteMaintenance?: boolean;
    siteMaintenanceUntil?: string;
    siteMaintenanceMessage?: string;
}

export interface SiteMaintenanceState {
    active: boolean;
    /** Epoch ms of the return time, or null when no date was set. */
    until: number | null;
    message: string;
}

/** Morocco time as used across the app: UTC+1. */
export const MOROCCO_OFFSET_MS = 60 * 60 * 1000;

/** Current Morocco time as a datetime-local value ("YYYY-MM-DDTHH:mm"). */
export function moroccoNowInputValue(now = Date.now()) {
    return new Date(now + MOROCCO_OFFSET_MS).toISOString().slice(0, 16);
}

/** datetime-local values carry no timezone; like the rest of the app, treat them as Morocco time (UTC+1). */
export function parseMoroccoDateTime(value: string | undefined | null): number | null {
    if (!value) return null;
    const hasTimezone = /Z$|[+-]\d{2}:\d{2}$/.test(value);
    const withTime = /T\d{2}:\d{2}/.test(value) ? value : `${value}T00:00`;
    const withSeconds = /T\d{2}:\d{2}$/.test(withTime) ? `${withTime}:00` : withTime;
    const time = new Date(hasTimezone ? withSeconds : `${withSeconds}+01:00`).getTime();
    return Number.isNaN(time) ? null : time;
}

export function siteMaintenanceState(settings: SiteMaintenanceSettings | null | undefined, now = Date.now()): SiteMaintenanceState {
    const until = parseMoroccoDateTime(settings?.siteMaintenanceUntil);
    const switchedOn = Boolean(settings?.siteMaintenance);
    return {
        active: switchedOn && (until === null || until > now),
        until,
        message: (settings?.siteMaintenanceMessage ?? '').trim(),
    };
}

/** Roles that keep seeing the real website while it is in maintenance. */
export const MAINTENANCE_BYPASS_ROLES = new Set(['admin', 'secretary', 'manager']);

/** Public routes that stay reachable during maintenance so staff can still sign in. */
export const MAINTENANCE_OPEN_PATHS = ['/login', '/setup-admin'];
