import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { MAINTENANCE_BYPASS_ROLES, siteMaintenanceState, type SiteMaintenanceSettings } from '@/lib/siteMaintenance';
import { PublicShell } from '@/components/layout/PublicShell';

// Maintenance can be switched on at any moment, so this layout is evaluated per request.
export const dynamic = 'force-dynamic';

/**
 * Public website layout. Decides on the server whether visitors get the site or the
 * branded maintenance page (Admin → Settings → Website Maintenance), so the real
 * page never flashes before the maintenance screen.
 */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
    const [row, session] = await Promise.all([
        prisma.appSetting.findUnique({ where: { key: 'conference' } }).catch(() => null),
        getSession().catch(() => null),
    ]);
    const state = siteMaintenanceState((row?.value ?? null) as SiteMaintenanceSettings | null);
    const bypass = Boolean(session && MAINTENANCE_BYPASS_ROLES.has(session.role));

    return (
        <PublicShell maintenance={{ ...state, bypass }}>
            {children}
        </PublicShell>
    );
}
