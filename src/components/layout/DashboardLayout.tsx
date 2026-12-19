'use client';

import React, { ReactNode } from 'react';
import { useAuth } from '../../auth/AuthContext';
import {
    LayoutDashboard, FileText, Users, User, CreditCard, Calendar, MessageSquare,
    Phone, ClipboardList, Star, CircleUserRound, Mic, BookOpen,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { AppShell, type AppNavGroup } from './AppShell';

const NAV_GROUPS: AppNavGroup[] = [
    {
        label: 'Start',
        items: [
            { label: 'Overview',  icon: LayoutDashboard, path: '/dashboard' },
            { label: 'App Guide', icon: BookOpen,        path: '/dashboard/app-guide' },
            { label: 'Events',    icon: Star,            path: '/dashboard/events' },
        ],
    },
    {
        label: 'My Conference',
        items: [
            { label: 'Registration',    icon: ClipboardList, path: '/dashboard/registration' },
            { label: 'My Committee',    icon: Users,         path: '/dashboard/committee' },
            { label: 'Position Papers', icon: FileText,      path: '/dashboard/papers' },
            { label: 'Opening Speech',  icon: Mic,           path: '/dashboard/opening-speech' },
            { label: 'Schedule',        icon: Calendar,      path: '/dashboard/schedule' },
        ],
    },
    {
        label: 'Account',
        items: [
            { label: 'Payments',        icon: CreditCard,    path: '/dashboard/payments' },
            { label: 'Messages',        icon: MessageSquare, path: '/dashboard/messages' },
            { label: 'Profile',         icon: User,          path: '/dashboard/profile' },
            { label: 'Contact Support', icon: Phone,         path: '/dashboard/contact' },
        ],
    },
];

export const DashboardLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { logout, user } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    const handleLogout = () => { logout(); router.push('/'); };
    const isActive = (path: string) =>
        path === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(path);

    const name = user?.name || 'Delegate';
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'DE';

    return (
        <AppShell
            portal="Delegate Portal"
            homePath="/dashboard"
            groups={NAV_GROUPS}
            isActive={isActive}
            extraTitles={{ '/dashboard/terms': 'Terms & Conditions', '/dashboard/privacy': 'Privacy Policy' }}
            user={{ name, subtitle: user?.country || 'Delegate', avatarUrl: user?.avatarUrl, initials }}
            onLogout={handleLogout}
            footerLinks={[{ label: 'Terms', href: '/dashboard/terms' }, { label: 'Privacy', href: '/dashboard/privacy' }]}
            topbarActions={
                <>
                    <NotificationBell />
                    <button type="button" className="app-topbar__profile" onClick={() => router.push('/dashboard/profile')}
                        title="My profile" aria-label="Open my profile">
                        {user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <CircleUserRound size={20} />}
                    </button>
                </>
            }
        >
            <div className="app-content">
                <div key={pathname} className="app-content__inner" style={{ maxWidth: 1040 }}>
                    {children}
                </div>
            </div>
        </AppShell>
    );
};
