'use client';

import React, { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import { NavigationProgress } from '@/components/NavigationProgress';
import '@/styles/app-shell.css';

export interface AppNavItem { label: string; icon: LucideIcon; path: string; badge?: number }
export interface AppNavGroup { label: string; items: AppNavItem[] }

interface AppShellProps {
    /** Shown under the MYIMUN wordmark and in the top-bar breadcrumb, e.g. "Delegate Portal". */
    portal: string;
    homePath: string;
    groups: AppNavGroup[];
    isActive: (path: string) => boolean;
    /** Titles for pages that are not in the sidebar (e.g. /dashboard/terms). */
    extraTitles?: Record<string, string>;
    user: { name: string; subtitle: string; avatarUrl?: string | null; initials: string };
    onLogout: () => void;
    footerLinks?: { label: string; href: string }[];
    topbarActions?: ReactNode;
    children: ReactNode;
}

/**
 * Shared chrome for the delegate dashboard and the admin console:
 * branded navy sidebar (grouped links, active brass marker, user card) + sticky top bar
 * with the current page title. On phones the sidebar slides in from the left.
 */
export function AppShell({ portal, homePath, groups, isActive, extraTitles, user, onLogout, footerLinks, topbarActions, children }: AppShellProps) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    // Close the mobile drawer whenever the route changes; lock page scroll while it is open.
    useEffect(() => {
        const frame = requestAnimationFrame(() => setOpen(false));
        return () => cancelAnimationFrame(frame);
    }, [pathname]);
    useEffect(() => {
        if (!open) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        window.addEventListener('keydown', onKey);
        return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey); };
    }, [open]);

    const allItems = groups.flatMap(g => g.items);
    const activeItem = allItems.find(item => isActive(item.path));
    const extraTitle = extraTitles && Object.entries(extraTitles).find(([path]) => pathname.startsWith(path))?.[1];
    const title = extraTitle ?? activeItem?.label ?? portal;
    const activeGroup = groups.find(g => g.items.includes(activeItem as AppNavItem));
    const hasUnread = allItems.some(item => (item.badge ?? 0) > 0);

    return (
        <div className="app-shell light-ui">
            <NavigationProgress />

            {open && <div className="app-overlay" onClick={() => setOpen(false)} aria-hidden="true" />}

            <aside className="app-sidebar" data-open={open} aria-label={`${portal} navigation`}>
                <Link href={homePath} className="app-sidebar__brand">
                    <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" />
                    <span>
                        <b>MYIMUN</b>
                        <small>{portal}</small>
                    </span>
                </Link>

                <nav className="app-nav">
                    {groups.filter(g => g.items.length > 0).map(group => (
                        <div key={group.label} className="app-nav__group">
                            <p className="app-nav__label">{group.label}</p>
                            {group.items.map(({ label, icon: Icon, path, badge }) => (
                                <Link key={path} href={path} className="app-nav__item"
                                    aria-current={isActive(path) ? 'page' : undefined}
                                    onClick={() => setOpen(false)}>
                                    <span className="app-nav__icon"><Icon size={16} /></span>
                                    <span className="app-nav__text">{label}</span>
                                    {(badge ?? 0) > 0 && (
                                        <span className="app-nav__badge" aria-label={`${badge} unread`}>{badge! > 99 ? '99+' : badge}</span>
                                    )}
                                </Link>
                            ))}
                        </div>
                    ))}
                </nav>

                <div className="app-sidebar__footer">
                    <div className="app-user">
                        <div className="app-user__avatar">
                            {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.initials}
                        </div>
                        <div className="app-user__meta">
                            <b>{user.name}</b>
                            <span>{user.subtitle}</span>
                        </div>
                        <button type="button" className="app-user__logout" onClick={onLogout} title="Sign out" aria-label="Sign out">
                            <LogOut size={15} />
                        </button>
                    </div>
                    {footerLinks && footerLinks.length > 0 && (
                        <div className="app-sidebar__links">
                            {footerLinks.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}
                        </div>
                    )}
                </div>
            </aside>

            <main className="app-main">
                <header className="app-topbar">
                    <button type="button" className="app-topbar__menu" onClick={() => setOpen(o => !o)}
                        aria-label={open ? 'Close navigation menu' : hasUnread ? 'Open navigation menu (new messages)' : 'Open navigation menu'}
                        aria-expanded={open}>
                        {open ? <X size={20} /> : <Menu size={20} />}
                        {hasUnread && !open && <span className="app-topbar__dot" />}
                    </button>
                    <img className="app-topbar__logo" src="/assets/MYIMUN-EMBLEM-BLUE.png" alt="MYIMUN" />
                    <div className="app-topbar__title">
                        <span className="app-topbar__crumb">{portal}{activeGroup && !extraTitle ? <> <i>/</i> {activeGroup.label}</> : null}</span>
                        <p className="app-topbar__heading">{title}</p>
                    </div>
                    <div className="app-topbar__actions">{topbarActions}</div>
                </header>
                {children}
            </main>
        </div>
    );
}
