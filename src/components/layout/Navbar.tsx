'use client';

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight, ChevronDown, UserCircle } from "lucide-react";
import { useAuth } from '../../auth/AuthContext';
import { AuthModal } from '../auth/AuthModal';
import { useConference } from '@/context/ConferenceContext';
import { socialLinks } from './socialLinks';

const NAV_LINKS = [
    { label: 'Home',       href: '/' },
    { label: 'Committees', href: '/committees' },
    { label: 'About',      href: '/about', dropdown: true },
    { label: 'Contact',    href: '/contact' },
];

export const Navbar: React.FC = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
    const [scrolled, setScrolled] = useState(false);

    const { user, logout } = useAuth();
    const { landingPage } = useConference();
    const pathname = usePathname();
    const socials = socialLinks(landingPage.footerData);

    // On the homepage, the nav floats transparent over the hero until scrolled.
    // While the mobile menu is open the bar sits on the dark menu, so it uses the light logo too.
    const isHome = pathname === '/';
    const navTransparent = (isHome && !scrolled) || isMobileMenuOpen;

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = isMobileMenuOpen ? 'hidden' : previousOverflow;
        // Lets CSS hide the floating WhatsApp / scroll-to-top buttons while the menu covers the page.
        document.body.classList.toggle('site-menu-open', isMobileMenuOpen);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.body.classList.remove('site-menu-open');
        };
    }, [isMobileMenuOpen]);
    useEffect(() => {
        if (!isHome) return;
        const onScroll = () => setScrolled(window.scrollY > 40);
        const frame = requestAnimationFrame(onScroll);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
        };
    }, [isHome]);

    const openAuthModal = (mode: 'login' | 'register') => {
        setAuthModalMode(mode);
        setIsAuthModalOpen(true);
        setIsMobileMenuOpen(false);
    };

    const isActive = (href: string) => href === '/' ? pathname === '/' : pathname.startsWith(href);
    const dashboardHref = user?.role === 'delegate' ? '/dashboard' : '/admin';

    return (
        <>
            <nav className={`site-nav${navTransparent ? ' site-nav--clear' : ''}${isMobileMenuOpen ? ' site-nav--menu' : ''}`} aria-label="Main">
                <div className="site-shell site-nav__inner">
                    <Link href="/" className="site-nav__brand" onClick={() => setIsMobileMenuOpen(false)}>
                        <img
                            src={navTransparent ? '/assets/MYIMUN-EMBLEM-WHITE.png' : '/assets/MYIMUN-EMBLEM-BLUE.png'}
                            alt="MYIMUN — Moroccan Youth International Model UN"
                        />
                    </Link>

                    <div className="site-nav__links">
                        {NAV_LINKS.map(link => (
                            <Link key={link.label} href={link.href} className="site-nav__link" aria-current={isActive(link.href) ? 'page' : undefined}>
                                {link.label}
                                {link.dropdown && <ChevronDown size={13} />}
                            </Link>
                        ))}
                    </div>

                    <div className="site-nav__actions">
                        {!user ? (
                            <>
                                <button type="button" className="site-btn site-btn--ghost site-btn--sm" onClick={() => openAuthModal('login')}>
                                    Log In
                                </button>
                                <button type="button" id="register-trigger" className="site-btn site-btn--primary site-btn--sm" onClick={() => openAuthModal('register')}>
                                    Register
                                </button>
                            </>
                        ) : (
                            <Link href={dashboardHref} className="site-btn site-btn--primary site-btn--sm">
                                <UserCircle size={16} /> Dashboard
                            </Link>
                        )}
                    </div>

                    <motion.button
                        className="site-nav__toggle"
                        type="button"
                        aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={isMobileMenuOpen}
                        onClick={() => setIsMobileMenuOpen(open => !open)}
                        whileTap={{ scale: 0.9 }}
                    >
                        {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                    </motion.button>
                </div>
            </nav>

            <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} initialMode={authModalMode} />

            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        className="site-drawer"
                        initial={{ clipPath: 'circle(0% at calc(100% - 42px) 39px)' }}
                        animate={{ clipPath: 'circle(150% at calc(100% - 42px) 39px)' }}
                        exit={{ clipPath: 'circle(0% at calc(100% - 42px) 39px)' }}
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <img className="site-drawer__emblem" src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" aria-hidden="true" />

                        <nav aria-label="Mobile" className="site-drawer__nav">
                            {NAV_LINKS.map((link, i) => (
                                <Link key={link.label} href={link.href} className="site-drawer__link"
                                    style={{ '--i': i } as React.CSSProperties}
                                    aria-current={isActive(link.href) ? 'page' : undefined}
                                    onClick={() => setIsMobileMenuOpen(false)}>
                                    <span className="site-drawer__num">{String(i + 1).padStart(2, '0')}</span>
                                    <span className="site-drawer__label">{link.label}</span>
                                    <ArrowUpRight size={22} className="site-drawer__arrow" />
                                </Link>
                            ))}
                        </nav>

                        <div className="site-drawer__actions" style={{ '--i': 4 } as React.CSSProperties}>
                            {!user ? (
                                <>
                                    <button type="button" className="site-btn site-btn--primary site-btn--block" onClick={() => openAuthModal('register')}>Register Now</button>
                                    <button type="button" className="site-btn site-btn--light site-btn--block" onClick={() => openAuthModal('login')}>Log In</button>
                                </>
                            ) : (
                                <>
                                    <Link href={dashboardHref} className="site-btn site-btn--primary site-btn--block" onClick={() => setIsMobileMenuOpen(false)}>Dashboard</Link>
                                    <button type="button" className="site-btn site-btn--light site-btn--block" onClick={() => { logout(); setIsMobileMenuOpen(false); }}>Sign Out</button>
                                </>
                            )}
                        </div>

                        <div className="site-drawer__social" style={{ '--i': 5 } as React.CSSProperties}>
                            {socials.map(({ label, href, platform, Icon }) => (
                                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} data-platform={platform}>
                                    <Icon size={20} />
                                </a>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};
