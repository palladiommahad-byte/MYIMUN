'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useConference } from '@/context/ConferenceContext';
import { useAuth } from '@/auth/AuthContext';
import { Wrench, LogOut } from 'lucide-react';

const C = {
    bg: '#F3F6FB', surface: '#FFFFFF', border: '#E3E8F2',
    text: '#0B1B3D', textSec: '#5D6A82', textMuted: '#9CA3AF',
    accent: '#0f5eff',
    shadow: '0 1px 3px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.04)',
};

/**
 * Blocks standard delegate access to the dashboard while the organizers
 * have System Maintenance Mode switched on (Admin → Settings).
 */
export const MaintenanceGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { conferenceSettings } = useConference();
    const { logout } = useAuth();
    const router = useRouter();

    const handleLogout = async () => { await logout(); router.push('/'); };

    if (!conferenceSettings.maintenanceMode) return <>{children}</>;

    return (
        <div style={{ minHeight: '100vh', background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"Dubai","Inter",system-ui,sans-serif', padding: 20 }}>
            <div style={{ maxWidth: 460, width: '100%', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: '40px 32px', textAlign: 'center', boxShadow: C.shadow }}>
                <div style={{ width: 64, height: 64, borderRadius: 18, background: `${C.accent}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                    <Wrench size={30} style={{ color: C.accent }} />
                </div>
                <h2 style={{ fontFamily: '"Dubai","Sora",Inter,sans-serif', fontSize: 21, fontWeight: 700, color: C.text, marginBottom: 10 }}>
                    Platform Under Maintenance
                </h2>
                <p style={{ fontSize: 14, color: C.textSec, lineHeight: 1.6, marginBottom: 28 }}>
                    The delegate dashboard is temporarily unavailable while we perform scheduled maintenance. Please check back shortly.
                </p>
                <button onClick={handleLogout}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 22px', borderRadius: 10, border: `1px solid ${C.border}`, background: C.surface, color: C.textSec, fontSize: 13.5, fontWeight: 600, cursor: 'pointer', transition: 'all .15s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = C.bg; (e.currentTarget as HTMLElement).style.color = C.text; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = C.surface; (e.currentTarget as HTMLElement).style.color = C.textSec; }}>
                    <LogOut size={15} /> Log out
                </button>
            </div>
        </div>
    );
};
