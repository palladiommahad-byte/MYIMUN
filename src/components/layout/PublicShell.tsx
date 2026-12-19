'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Wrench } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MaintenancePage } from '@/components/maintenance/MaintenancePage';
import { MAINTENANCE_OPEN_PATHS } from '@/lib/siteMaintenance';
import '@/styles/site.css';
import '@/styles/site-morocco.css';

export interface PublicMaintenance {
    active: boolean;
    until: number | null;
    message: string;
    /** Staff keep seeing the real site (with a reminder bar). */
    bypass: boolean;
}

export function PublicShell({ maintenance, children }: { maintenance: PublicMaintenance; children: React.ReactNode }) {
    const pathname = usePathname();
    const isHome = pathname === '/';
    const isOpenPath = MAINTENANCE_OPEN_PATHS.some(path => pathname === path || pathname.startsWith(`${path}/`));

    if (maintenance.active && !maintenance.bypass && !isOpenPath) {
        return <MaintenancePage until={maintenance.until} message={maintenance.message} />;
    }

    const showStaffBar = maintenance.active && maintenance.bypass;

    return (
        <div className="site-root">
            {showStaffBar && (
                <div className="site-maintenance-bar" role="status">
                    <Wrench size={15} />
                    <span>Website Maintenance is <strong>on</strong> — visitors see the maintenance page. You&apos;re seeing the live site because you&apos;re signed in as staff.</span>
                    <Link href="/maintenance">Preview</Link>
                    <Link href="/admin/settings">Settings</Link>
                </div>
            )}
            <Navbar />
            {/* Home's hero goes full-bleed under the fixed transparent nav; every other page needs the offset. */}
            <main style={{ paddingTop: isHome ? 0 : 78 }}>{children}</main>
            <Footer />
        </div>
    );
}
