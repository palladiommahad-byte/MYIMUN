import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { parseMoroccoDateTime, type SiteMaintenanceSettings } from '@/lib/siteMaintenance';
import { MaintenancePage } from '@/components/maintenance/MaintenancePage';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Maintenance preview | MYIMUN', robots: { index: false, follow: false } };

/** Preview of the maintenance page with the current settings (linked from Admin → Settings). */
export default async function MaintenancePreviewPage() {
    const row = await prisma.appSetting.findUnique({ where: { key: 'conference' } }).catch(() => null);
    const settings = (row?.value ?? null) as SiteMaintenanceSettings | null;
    return (
        <MaintenancePage
            preview
            until={parseMoroccoDateTime(settings?.siteMaintenanceUntil)}
            message={(settings?.siteMaintenanceMessage ?? '').trim()}
        />
    );
}
