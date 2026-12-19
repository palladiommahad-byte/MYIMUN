'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, MessageCircle, Phone, Search } from 'lucide-react';
import { useConference } from '@/context/ConferenceContext';
import { phoneDigits, whatsappHref } from '@/lib/contactLinks';
import { socialLinks as getSocialLinks } from './socialLinks';


export const Footer: React.FC = () => {
    const { landingPage, conferenceSettings } = useConference();
    const pathname = usePathname();
    const fd = landingPage.footerData;
    const whatsappPhone = conferenceSettings.whatsappSupportPhone;
    const hasWhatsapp = conferenceSettings.whatsappSupportEnabled && phoneDigits(whatsappPhone);
    const current = (href: string) => (pathname === href ? 'page' as const : undefined);
    // Always shows Facebook / Instagram / YouTube (admin-set URLs win, otherwise the official accounts).
    const socialLinks = getSocialLinks(fd);

    return (
        <footer className="site-footer">
            <img className="site-footer__watermark" src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" aria-hidden="true" />

            <div className="site-shell site-footer__top">
                <div className="site-footer__brand">
                    <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="MYIMUN" />
                    {hasWhatsapp ? (
                        <a className="site-footer__phone" href={whatsappHref(whatsappPhone, 'Hello MYIMUN Secretariat, I would like more information.')} target="_blank" rel="noopener noreferrer">
                            <MessageCircle size={22} /> {whatsappPhone}
                        </a>
                    ) : (
                        <p className="site-footer__phone"><Phone size={20} /> {fd.phone}</p>
                    )}
                    <p className="site-footer__hours">{fd.hours}</p>
                    <Link href="/contact" className="site-btn site-btn--primary site-btn--sm">
                        Contact Us <ArrowRight size={16} />
                    </Link>
                </div>

                <div>
                    <p className="site-footer__heading">MYIMUN</p>
                    <nav className="site-footer__links" aria-label="MYIMUN">
                        <Link href="/" aria-current={current('/')}>Home</Link>
                        <Link href="/committees" aria-current={current('/committees')}>Committees</Link>
                        <Link href="/terms" aria-current={current('/terms')}>Terms &amp; conditions</Link>
                    </nav>
                </div>

                <div>
                    <p className="site-footer__heading">Info</p>
                    <nav className="site-footer__links" aria-label="Info">
                        <Link href="/about" aria-current={current('/about')}>About</Link>
                        <Link href="/contact" aria-current={current('/contact')}>Contact</Link>
                    </nav>
                </div>

                <div>
                    <p className="site-footer__heading">Connect</p>
                    {socialLinks.length > 0 && (
                        <div className="site-footer__social">
                            {socialLinks.map(({ label, href, Icon }) => (
                                <a key={label} href={href} aria-label={label} target="_blank" rel="noopener noreferrer">
                                    <Icon />
                                </a>
                            ))}
                        </div>
                    )}
                    <div className="site-footer__search">
                        <input placeholder="Search..." aria-label="Search" />
                        <Search size={16} />
                    </div>
                </div>
            </div>

            <div className="site-shell site-footer__bottom">
                <p>{fd.copyright}</p>
            </div>
        </footer>
    );
};
