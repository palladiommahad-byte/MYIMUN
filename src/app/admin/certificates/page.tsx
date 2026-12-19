'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
    Award, Search, Download, Loader2, Package, Eye, X, IdCard, Printer, Trophy,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { useConference } from '@/context/ConferenceContext';
import { generateCertificatePDF, bulkDownloadCertificates, generateBadgePDF, generateBadgeSheetPDF } from '@/lib/generateCertificate';
import { buildBadgeHTML, BadgeData } from '@/lib/buildBadgeHTML';
import { PrintPreview } from '@/components/PrintPreview';
import { getFlagUrl } from '@/lib/countries';
import { AWARDS, AWARD_TYPES, AwardRecord, AwardType, CertificateType, certificateDate, isCertificateEligible } from '@/lib/awards';
import { CertificatePreview } from '@/components/CertificateDownloadButton';

const C = {
    bg: '#F3F6FB', surface: '#FFFFFF', border: '#E3E8F2',
    text: '#0B1B3D', textSec: '#5D6A82', textMuted: '#8A96AD',
    accent: '#0f5eff', purple: '#B8923F', green: '#10B981', amber: '#F59E0B', red: '#EF4444',
    shadow: '0 1px 2px rgba(11,27,61,0.04), 0 12px 28px -16px rgba(11,27,61,0.22)',
    overlay: 'rgba(6,14,34,0.55)',
};

export default function AdminCertificatesPage() {
    const { showToast } = useToast();
    const { registrations, landingPage, events, applications, committees, refunds } = useConference();

    const [search, setSearch]   = useState('');
    const [rowBusy, setRowBusy] = useState<number | null>(null);
    const [bulkBusy, setBulkBusy] = useState(false);
    const [bulkProg, setBulkProg] = useState({ done: 0, total: 0 });
    const [preview, setPreview] = useState<{ id: number; name: string; badge: BadgeData } | null>(null);
    const [previewKind, setPreviewKind] = useState<CertificateType | 'badge'>('participation');
    const [awards, setAwards] = useState<AwardRecord[]>([]);

    useEffect(() => {
        fetch('/api/awards')
            .then(r => r.json())
            .then(body => { if (body.ok) setAwards(body.data); })
            .catch(() => showToast('Could not load the awards.', 'error'));
    }, [showToast]);

    const awardsOf = (registrationId: number) => AWARD_TYPES.filter(type => awards.some(a => a.registrationId === registrationId && a.type === type));

    const activeEvent = events[0];
    const eventDate   = certificateDate(activeEvent) || landingPage.conference.date || 'September 15–18, 2025';
    const certLocation  = activeEvent?.certLocation  || 'Marrakech';
    const certSignatory = activeEvent?.certSignatory || 'Mustapha Ait Mbark';
    const certEdition   = activeEvent?.certEditionNumber;
    const certDirector  = activeEvent?.certDirector;

    /* Certificates and badges are only for accepted delegates who have paid. */
    const eligible = useMemo(
        () => registrations.filter(r => isCertificateEligible(r, refunds)),
        [registrations, refunds],
    );
    const awaitingPayment = registrations.filter(r => r.status === 'Accepted').length - eligible.length;

    const filtered = eligible
        .filter(r =>
            r.fullName.toLowerCase().includes(search.toLowerCase()) ||
            r.email.toLowerCase().includes(search.toLowerCase()) ||
            r.country.toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => b.id - a.id);

    /* Committee and represented country, once the application is approved. */
    const seatOf = (delegateId?: string) => {
        const seat = applications.find(a => a.delegateId === delegateId && a.status === 'Approved');
        return {
            country: seat?.assignedCountry || undefined,
            committee: seat ? committees.find(c => c.abbr === seat.committeeAbbr)?.name ?? seat.committeeAbbr : undefined,
            committeeAbbr: seat?.committeeAbbr,
        };
    };

    const certData = (name: string, registrationId?: number) => ({
        delegateName: name, eventDate, registrationId,
        location: certLocation, signatory: certSignatory, director: certDirector, edition: certEdition,
        ...seatOf(registrations.find(r => r.id === registrationId)?.delegateId),
    });

    const badgeData = (reg: (typeof registrations)[number]): BadgeData => {
        const seat = seatOf(reg.delegateId);
        return {
            delegateName: reg.fullName, ...seat, flagUrl: seat.country ? getFlagUrl(seat.country) : undefined,
            eventDate, location: certLocation, edition: certEdition, registrationId: reg.id,
        };
    };

    const downloadBadge = async (data: BadgeData) => {
        try {
            await generateBadgePDF(data);
            showToast(`Badge generated for ${data.delegateName}.`, 'success');
        } catch (e) {
            console.error(e);
            showToast('Failed to generate badge.', 'error');
        }
    };

    const printBadges = async () => {
        setBulkBusy(true);
        setBulkProg({ done: 0, total: filtered.length });
        try {
            await generateBadgeSheetPDF(filtered.map(badgeData), (done, total) => setBulkProg({ done, total }));
            showToast(`${filtered.length} badges ready to print.`, 'success');
        } catch (e) {
            console.error(e);
            showToast('Badge export failed.', 'error');
        } finally {
            setBulkBusy(false);
        }
    };

    const downloadOne = async (id: number, name: string, type: CertificateType = 'participation') => {
        setRowBusy(id);
        try {
            await generateCertificatePDF({ ...certData(name, id), type });
            showToast(`Certificate generated for ${name}.`, 'success');
        } catch (e) {
            console.error(e);
            showToast('Failed to generate certificate.', 'error');
        } finally {
            setRowBusy(null);
        }
    };

    const toggleAward = async (registrationId: number, type: AwardType) => {
        const granted = !awardsOf(registrationId).includes(type);
        const response = await fetch('/api/awards', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ registrationId, type, granted }),
        }).catch(() => null);
        if (!response?.ok) { showToast('Could not update the award.', 'error'); return; }
        setAwards(list => [
            ...list.filter(a => !(a.registrationId === registrationId && a.type === type)),
            ...(granted ? [{ registrationId, type }] : []),
        ]);
        showToast(granted ? `${AWARDS[type].title} award given.` : `${AWARDS[type].title} award removed.`, 'success');
    };

    /* Participation certificate plus one certificate per award. */
    const exportList = filtered.flatMap(r => [
        certData(r.fullName, r.id),
        ...awardsOf(r.id).map(type => ({ ...certData(r.fullName, r.id), type })),
    ]);

    const downloadAll = async () => {
        if (filtered.length === 0) { showToast('No paid delegates to export.', 'warning'); return; }
        setBulkBusy(true);
        setBulkProg({ done: 0, total: exportList.length });
        try {
            await bulkDownloadCertificates(
                exportList,
                (done, total) => setBulkProg({ done, total }),
            );
            showToast(`${exportList.length} certificates exported as ZIP.`, 'success');
        } catch (e) {
            console.error(e);
            showToast('Bulk export failed.', 'error');
        } finally {
            setBulkBusy(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, fontFamily: '"Dubai","Inter",system-ui,sans-serif' }}>

            {/* Header */}
            <div className="page-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                <div>
                    <h1 style={{ fontFamily: '"Dubai","Sora",Inter,sans-serif', fontWeight: 700, fontSize: 26, color: C.text, marginBottom: 4 }}>
                        Certificates &amp; Badges
                    </h1>
                    <p style={{ fontSize: 14, color: C.textSec }}>Certificates, awards and name badges for accepted delegates who have paid.</p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button onClick={printBadges} disabled={bulkBusy || filtered.length === 0}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: bulkBusy || filtered.length === 0 ? 'not-allowed' : 'pointer' }}>
                    <Printer size={15} /> Print Badges ({filtered.length})
                </button>
                <button onClick={downloadAll} disabled={bulkBusy || filtered.length === 0}
                    style={{
                        display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 10,
                        border: 'none', cursor: bulkBusy || filtered.length === 0 ? 'not-allowed' : 'pointer',
                        background: bulkBusy || filtered.length === 0 ? '#8A96AD' : 'linear-gradient(135deg,#0B1B3D,#0f5eff)',
                        color: 'white', fontSize: 14, fontWeight: 600, boxShadow: bulkBusy ? 'none' : '0 4px 14px rgba(15, 94, 255,0.35)',
                    }}>
                    {bulkBusy
                        ? <><Loader2 size={15} className="cert-spin" /> Generating {bulkProg.done}/{bulkProg.total}…</>
                        : <><Package size={15} /> Export All ({exportList.length})</>}
                </button>
                </div>
            </div>

            {/* Search */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <p style={{ fontSize: 13, color: C.textSec }}>
                    <strong style={{ color: C.text }}>{eligible.length}</strong> paid delegate{eligible.length === 1 ? '' : 's'}
                    {awaitingPayment > 0 && ` · ${awaitingPayment} accepted but not paid (hidden)`}
                </p>
                <div style={{ position: 'relative', minWidth: 220 }}>
                    <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: C.textMuted }} />
                    <input type="text" placeholder="Search name, email, country…" value={search} onChange={e => setSearch(e.target.value)}
                        style={{ width: '100%', paddingLeft: 33, paddingRight: 12, paddingTop: 8, paddingBottom: 8, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.text, background: C.surface, outline: 'none', boxSizing: 'border-box' }}
                        onFocus={e => e.target.style.borderColor = C.accent}
                        onBlur={e => e.target.style.borderColor = C.border} />
                </div>
            </div>

            {/* Table */}
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: 'hidden', boxShadow: C.shadow }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
                        <thead>
                            <tr style={{ background: '#F7F9FD', borderBottom: `1px solid ${C.border}` }}>
                                {['Delegate', 'Country', 'Awards', 'Actions'].map((h, i) => (
                                    <th key={h} style={{ padding: '11px 16px', fontSize: 11, fontWeight: 600, color: C.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i >= 2 ? 'right' : 'left', whiteSpace: 'nowrap' }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={4} style={{ padding: '56px 20px', textAlign: 'center' }}>
                                        <Award size={36} style={{ color: C.border, margin: '0 auto 12px' }} />
                                        <p style={{ fontSize: 15, fontWeight: 500, color: C.textMuted }}>
                                            {eligible.length === 0 ? 'No paid delegates yet.' : 'No matching delegates.'}
                                        </p>
                                        {eligible.length === 0 && <p style={{ fontSize: 13, color: C.textMuted, marginTop: 4 }}>Certificates appear once a delegate is accepted and has paid.</p>}
                                    </td>
                                </tr>
                            ) : filtered.map((reg, idx) => (
                                <tr key={reg.id}
                                    style={{ borderBottom: idx < filtered.length - 1 ? `1px solid ${C.border}` : 'none' }}
                                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F7F9FD'}
                                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                                    {/* Delegate */}
                                    <td style={{ padding: '13px 16px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <div style={{ width: 34, height: 34, borderRadius: '50%', flexShrink: 0, background: `${C.purple}18`, color: C.purple, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>
                                                {reg.fullName.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <p style={{ fontSize: 13.5, fontWeight: 600, color: C.text }}>{reg.fullName}</p>
                                                <p style={{ fontSize: 11, color: C.textMuted }}>{reg.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    {/* Country */}
                                    <td style={{ padding: '13px 16px' }}>
                                        <span style={{ fontSize: 13, color: C.text }}>{reg.country}</span>
                                    </td>
                                    {/* Awards */}
                                    <td style={{ padding: '13px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        <div style={{ display: 'inline-flex', gap: 6 }}>
                                            {AWARD_TYPES.map(type => {
                                                const given = awardsOf(reg.id).includes(type);
                                                return (
                                                    <button key={type} onClick={() => toggleAward(reg.id, type)} aria-pressed={given}
                                                        title={given ? `Remove ${AWARDS[type].title}` : `Give ${AWARDS[type].title}`}
                                                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 999, cursor: 'pointer', fontSize: 12, fontWeight: 600, border: `1px solid ${given ? '#C9A24F' : C.border}`, background: given ? '#FBF1D8' : C.surface, color: given ? '#8A6410' : C.textMuted }}>
                                                        <Trophy size={12} /> {AWARDS[type].short}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </td>
                                    {/* Actions */}
                                    <td style={{ padding: '13px 16px' }}>
                                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                                            <button onClick={() => { setPreview({ id: reg.id, name: reg.fullName, badge: badgeData(reg) }); setPreviewKind('participation'); }} title="Preview"
                                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, border: `1px solid ${C.border}`, background: C.surface, color: C.textSec, cursor: 'pointer' }}
                                                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = C.bg; (e.currentTarget as HTMLElement).style.color = C.text; }}
                                                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = C.surface; (e.currentTarget as HTMLElement).style.color = C.textSec; }}>
                                                <Eye size={14} />
                                            </button>
                                            <button onClick={() => downloadBadge(badgeData(reg))} title="Download badge"
                                                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 8, border: `1px solid ${C.border}`, background: C.surface, color: C.accent, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                                <IdCard size={13} /> Badge
                                            </button>
                                            <button onClick={() => downloadOne(reg.id, reg.fullName)} disabled={rowBusy === reg.id}
                                                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: 'none', background: rowBusy === reg.id ? '#8A96AD' : C.accent, color: 'white', fontSize: 12.5, fontWeight: 600, cursor: rowBusy === reg.id ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap' }}>
                                                {rowBusy === reg.id ? <><Loader2 size={13} className="cert-spin" /> …</> : <><Download size={13} /> PDF</>}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Preview modal */}
            {preview && (
                <div onClick={() => setPreview(null)}
                    style={{ position: 'fixed', inset: 0, zIndex: 9999, background: C.overlay, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, backdropFilter: 'blur(2px)' }}>
                    <div onClick={e => e.stopPropagation()}
                        style={{ background: C.surface, borderRadius: 16, padding: 20, boxShadow: '0 24px 64px rgba(0,0,0,0.25)', width: previewKind === 'badge' ? 440 : 800, maxWidth: '100%', maxHeight: '92vh', overflow: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <div>
                                <p style={{ fontSize: 16, fontWeight: 700, color: C.text }}>Preview</p>
                                <p style={{ fontSize: 12, color: C.textMuted }}>{preview.name}</p>
                            </div>
                            <button onClick={() => setPreview(null)}
                                style={{ width: 34, height: 34, borderRadius: 8, border: `1px solid ${C.border}`, background: C.surface, color: C.textSec, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <X size={16} />
                            </button>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                            {(['participation', ...AWARD_TYPES, 'badge'] as const).map(kind => (
                                <button key={kind} onClick={() => setPreviewKind(kind)}
                                    style={{ padding: '7px 16px', borderRadius: 999, border: `1px solid ${previewKind === kind ? C.accent : C.border}`, background: previewKind === kind ? C.accent : C.surface, color: previewKind === kind ? 'white' : C.textSec, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                                    {kind === 'participation' ? 'Participation' : kind === 'badge' ? 'Badge' : AWARDS[kind].title}
                                </button>
                            ))}
                        </div>
                        {previewKind === 'badge'
                            ? <PrintPreview html={buildBadgeHTML(preview.badge)} width={630} height={888} scale={0.6} />
                            : <CertificatePreview {...certData(preview.name, preview.id)} registrationId={undefined} type={previewKind} scale={0.62} />}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
                            <button onClick={() => {
                                    if (previewKind === 'badge') downloadBadge(preview.badge);
                                    else if (previewKind === 'participation' || awardsOf(preview.id).includes(previewKind)) downloadOne(preview.id, preview.name, previewKind);
                                    else toggleAward(preview.id, previewKind);
                                }}
                                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 22px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#0B1B3D,#0f5eff)', color: 'white', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                                {previewKind !== 'badge' && previewKind !== 'participation' && !awardsOf(preview.id).includes(previewKind)
                                    ? <><Trophy size={15} /> Give this award</>
                                    : <><Download size={15} /> Download PDF</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`@keyframes cert-spin-kf{to{transform:rotate(360deg)}}.cert-spin{animation:cert-spin-kf 1s linear infinite}`}</style>
        </div>
    );
}
