'use client';

import React, { ReactNode, useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import {
    LayoutDashboard, Users, Shield, FileText, CreditCard,
    Calendar, Mail, MessageSquare, Radio, Settings,
    ClipboardList, Star, LayoutTemplate, Info,
    Image as ImageIcon, Zap, Award, Lock, KeyRound, Activity,
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { ADMIN_PAGES, firstAllowedAdminPage, hasAdminPageAccess } from '@/lib/adminPages';
import { EMAIL_UPDATED_EVENT, useConference } from '@/context/ConferenceContext';
import { AppShell, type AppNavGroup, type AppNavItem } from './AppShell';

/* ── Landing-page section sub-nav items ── */
export const LANDING_SECTIONS = [
    { key: 'hero',         label: 'Hero',          icon: LayoutTemplate, color: '#0f5eff' },
    { key: 'ticker',       label: 'Ticker Bar',    icon: Zap,            color: '#F59E0B' },
    { key: 'whoWeAre',     label: 'Who We Are',    icon: Info,           color: '#B8923F' },
    { key: 'partners',     label: 'Partners',      icon: Users,          color: '#10B981' },
    { key: 'announcement', label: 'Announcement',  icon: Calendar,       color: '#EF4444' },
    { key: 'getStarted',   label: 'Get Started',   icon: Star,           color: '#0f5eff' },
    { key: 'gallery',      label: 'Gallery',       icon: ImageIcon,      color: '#EF4444' },
    { key: 'faq',          label: 'FAQ',           icon: MessageSquare,  color: '#10B981' },
    { key: 'footer',       label: 'Footer',        icon: Info,           color: '#F59E0B' },
] as const;

/* Sidebar sections. Items a staff member cannot open are hidden (see hasAdminPageAccess). */
const NAV_GROUPS: { label: string; items: Omit<AppNavItem, 'badge'>[] }[] = [
    {
        label: 'Dashboard',
        items: [
            { label: 'Overview',   icon: LayoutDashboard, path: '/admin' },
            { label: 'Live Users', icon: Activity,        path: '/admin/live-users' },
        ],
    },
    {
        label: 'Delegates',
        items: [
            { label: 'Registrations',   icon: ClipboardList, path: '/admin/registration' },
            { label: 'Delegates',       icon: Users,         path: '/admin/delegates' },
            { label: 'Payments',        icon: CreditCard,    path: '/admin/payments' },
            { label: 'Position Papers', icon: FileText,      path: '/admin/papers' },
            { label: 'Certificates & Badges',    icon: Award,         path: '/admin/certificates' },
        ],
    },
    {
        label: 'Conference',
        items: [
            { label: 'Events',       icon: Star,           path: '/admin/events' },
            { label: 'Committees',   icon: Shield,         path: '/admin/committees' },
            { label: 'Schedule',     icon: Calendar,       path: '/admin/schedule' },
            { label: 'Landing Page', icon: LayoutTemplate, path: '/admin/landing' },
        ],
    },
    {
        label: 'Communication',
        items: [
            { label: 'Messages',   icon: MessageSquare, path: '/admin/messages' },
            { label: 'Email',      icon: Mail,          path: '/admin/email' },
            { label: 'Broadcasts', icon: Radio,         path: '/admin/announcements' },
        ],
    },
    {
        label: 'System',
        items: [
            { label: 'Accounts', icon: KeyRound, path: '/admin/accounts' },
            { label: 'Settings', icon: Settings, path: '/admin/settings' },
        ],
    },
];

/* ════════════════════════════════════════════════
   ADMIN LAYOUT
   ════════════════════════════════════════════════ */
export const AdminLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { logout, user } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const { conversations } = useConference();
    const [emailUnread, setEmailUnread] = useState(0);
    const canEmail = hasAdminPageAccess(user, '/admin/email');

    // Unread email badge: refreshed live on inbox changes, with a slow safety-net poll.
    useEffect(() => {
        if (!canEmail) return;
        let alive = true;
        const load = () => {
            void fetch('/api/email/unread', { cache: 'no-store' })
                .then(res => res.ok ? res.json() : null)
                .then(json => { if (alive && json?.ok) setEmailUnread(json.data.count); })
                .catch(() => {});
        };
        load();
        window.addEventListener(EMAIL_UPDATED_EVENT, load);
        const id = setInterval(load, 120000);
        return () => { alive = false; window.removeEventListener(EMAIL_UPDATED_EVENT, load); clearInterval(id); };
    }, [canEmail]);

    const messagesUnread = conversations.reduce((sum, c) => sum + c.adminUnread, 0);
    const badges: Record<string, number> = { '/admin/messages': messagesUnread, '/admin/email': emailUnread };

    const handleLogout = () => { logout(); router.push('/'); };
    const isActive = (path: string) =>
        path === '/admin' ? pathname === '/admin' : pathname.startsWith(path);

    const isLandingPage = pathname.startsWith('/admin/landing');
    const isMessagesPage = pathname.startsWith('/admin/messages');
    const isEmailPage = pathname.startsWith('/admin/email');

    const hasAccess = (path: string) => hasAdminPageAccess(user, path);
    const groups: AppNavGroup[] = NAV_GROUPS.map(group => ({
        label: group.label,
        items: group.items.filter(item => hasAccess(item.path)).map(item => ({ ...item, badge: badges[item.path] ?? 0 })),
    }));
    const currentPage = ADMIN_PAGES.find(p => p.path === '/admin' ? pathname === '/admin' : pathname.startsWith(p.path));
    const canViewCurrentPage = !currentPage || hasAccess(currentPage.path);
    const firstAllowedPage = user ? firstAllowedAdminPage(user) : undefined;

    const name = user?.name || 'Admin';
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'AD';

    let content: ReactNode;
    if (!canViewCurrentPage) {
        content = (
            <div className="app-content">
                <div className="app-content__inner" style={{ maxWidth: 1140, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', minHeight: '60vh', gap: 12 }}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(239,68,68,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Lock size={24} style={{ color: '#EF4444' }} />
                    </div>
                    <p style={{ fontSize: 17, fontWeight: 700, color: '#0B1B3D' }}>Access restricted</p>
                    <p style={{ fontSize: 13.5, color: '#5D6A82', maxWidth: 360 }}>
                        Your account doesn&apos;t have permission to view this section. Contact an administrator if you need access.
                    </p>
                    {firstAllowedPage && (
                        <button onClick={() => router.push(firstAllowedPage.path)}
                            style={{ marginTop: 8, padding: '10px 18px', borderRadius: 10, border: 'none', background: '#0f5eff', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                            Go to {firstAllowedPage.label}
                        </button>
                    )}
                </div>
            </div>
        );
    } else if (isLandingPage) {
        /* Landing page editor: no padding, fills full width */
        content = children;
    } else if (isEmailPage) {
        /* Email owns the remaining desktop viewport and scrolls inside its panes. */
        content = (
            <div className="px-4 py-5 md:h-[calc(100vh-64px)] md:px-7 md:py-5 md:overflow-hidden" style={{ boxSizing: 'border-box' }}>
                <div style={{ maxWidth: 1280, height: '100%', margin: '0 auto' }}>{children}</div>
            </div>
        );
    } else if (isMessagesPage) {
        /* Split-pane inbox: padded, but not capped to the normal content width */
        content = <div className="app-content">{children}</div>;
    } else {
        content = (
            <div className="app-content">
                <div key={pathname} className="app-content__inner" style={{ maxWidth: 1180 }}>{children}</div>
            </div>
        );
    }

    return (
        <AppShell
            portal="Admin Console"
            homePath="/admin"
            groups={groups}
            isActive={isActive}
            user={{ name, subtitle: user?.role || 'Administrator', initials }}
            onLogout={handleLogout}
            topbarActions={<NotificationBell />}
        >
            {content}
        </AppShell>
    );
};
