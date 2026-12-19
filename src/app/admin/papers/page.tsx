'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FileText, CheckCircle, XCircle, ExternalLink, Download, Clock, Filter, Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { useConference } from '@/context/ConferenceContext';
import { Donut, BarRow, StatPanel } from '@/components/admin/StatWidgets';
import { fileUrl, uploadFile } from '@/lib/fileStore';

const C = {
    bg: '#F3F6FB', surface: '#FFFFFF', border: '#E3E8F2',
    text: '#0B1B3D', textSec: '#5D6A82', textMuted: '#8A96AD',
    accent: '#0f5eff', green: '#10B981', amber: '#F59E0B', red: '#EF4444', purple: '#B8923F',
    shadow: '0 1px 2px rgba(11,27,61,0.04), 0 12px 28px -16px rgba(11,27,61,0.22)',
};

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
    Approved: { bg: `${C.green}14`, color: C.green },
    Rejected: { bg: `${C.red}12`,   color: C.red   },
    Pending:  { bg: `${C.amber}14`, color: C.amber  },
};

type FilterKey = 'All' | 'Pending' | 'Approved' | 'Rejected';
type PaperExample = { fileKey: string; name: string; type: string; size: number } | null;

export default function AdminPapersPage() {
    const { showToast } = useToast();
    const { papers, openingSpeeches, updatePaperStatus, registrations } = useConference();
    const [filter, setFilter] = useState<FilterKey>('All');
    const [example, setExample] = useState<PaperExample>(null);
    const [exampleLoading, setExampleLoading] = useState(true);
    const [exampleSaving, setExampleSaving] = useState(false);
    const exampleInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let active = true;
        void fetch('/api/settings/position-paper-example', { cache: 'no-store' })
            .then(res => res.ok ? res.json() : null)
            .then(json => { if (active && json?.ok) setExample(json.data ?? null); })
            .catch(() => {})
            .finally(() => { if (active) setExampleLoading(false); });
        return () => { active = false; };
    }, []);

    const saveExample = async (next: PaperExample) => {
        const response = await fetch('/api/settings/position-paper-example', {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next),
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok || json?.ok === false) throw new Error(json?.error || 'Could not save the reference example');
        setExample(next);
    };

    const handleExampleUpload = async (file: File) => {
        if (file.type !== 'application/pdf' && !file.type.startsWith('image/')) {
            showToast('Upload a PDF or image for the reference example.', 'error');
            return;
        }
        setExampleSaving(true);
        try {
            const uploaded = await uploadFile(file);
            await saveExample({ fileKey: uploaded.key, name: uploaded.name, type: uploaded.type, size: uploaded.size });
            showToast('Position paper example updated.', 'success');
        } catch (error) {
            showToast(error instanceof Error ? error.message : 'Could not upload the reference example.', 'error');
        } finally {
            setExampleSaving(false);
        }
    };

    const removeExample = async () => {
        setExampleSaving(true);
        try {
            await saveExample(null);
            showToast('Position paper example removed.', 'success');
        } catch (error) {
            showToast(error instanceof Error ? error.message : 'Could not remove the reference example.', 'error');
        } finally {
            setExampleSaving(false);
        }
    };

    const approve = (id: number, name: string) => {
        updatePaperStatus(id, 'Approved');
        showToast(`Paper by ${name} approved`, 'success');
    };

    const reject = (id: number, name: string) => {
        updatePaperStatus(id, 'Rejected');
        showToast(`Paper by ${name} rejected`, 'warning');
    };

    // Convert a base64 data URL → tab-local blob URL so the browser can render it.
    // (Data URLs stored in localStorage are strings; blob URLs are tab-specific handles.)
    const dataUrlToBlobUrl = (dataUrl: string): string => {
        const [meta, b64] = dataUrl.split(',');
        const mime = meta.match(/:(.*?);/)?.[1] ?? 'application/pdf';
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return URL.createObjectURL(new Blob([bytes], { type: mime }));
    };

    const openPDF = (url: string) => {
        try {
            const target = url.startsWith('data:') ? dataUrlToBlobUrl(url) : url;
            window.open(target, '_blank', 'noopener');
        } catch {
            showToast('Could not open PDF.', 'error');
        }
    };

    const downloadPDF = (url: string, name: string) => {
        const a = document.createElement('a');
        a.href = url.startsWith('data:') ? dataUrlToBlobUrl(url) : url;
        a.download = name;
        a.click();
    };

    const filtered = filter === 'All' ? papers : papers.filter(p => p.status === filter);

    const counts = {
        All: papers.length,
        Pending:  papers.filter(p => p.status === 'Pending').length,
        Approved: papers.filter(p => p.status === 'Approved').length,
        Rejected: papers.filter(p => p.status === 'Rejected').length,
    };

    const acceptedDelegates = registrations.filter(r => r.status === 'Accepted').length;
    const submittedCount    = new Set(papers.map(p => p.delegateId)).size;

    const byCommittee = papers.reduce<Record<string, number>>((acc, p) => {
        acc[p.committee] = (acc[p.committee] ?? 0) + 1;
        return acc;
    }, {});
    const committeeRows = Object.entries(byCommittee).sort((a, b) => b[1] - a[1]);
    const maxPerCommittee = committeeRows.length > 0 ? Math.max(...committeeRows.map(([, n]) => n)) : 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, fontFamily: '"Dubai","Inter",system-ui,sans-serif' }}>

            {/* Header */}
            <div className="page-banner">
                <h1 style={{ fontFamily: '"Dubai","Sora",Inter,sans-serif', fontWeight: 700, fontSize: 26, color: C.text, marginBottom: 4 }}>
                    Position Papers
                </h1>
                <p style={{ fontSize: 14, color: C.textSec }}>Review, approve, or reject delegate submissions.</p>
            </div>

            {/* ── Breakdown ── */}
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, boxShadow: C.shadow }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: example ? 16 : 0 }}>
                    <div>
                        <p style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Position Paper Example</p>
                        <p style={{ fontSize: 12.5, color: C.textSec, marginTop: 3 }}>A reference file delegates can open before submitting their paper.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                        {example && <button type="button" onClick={() => window.open(fileUrl(example.fileKey), '_blank', 'noopener,noreferrer')} title="Open example"
                            style={{ width: 34, height: 34, borderRadius: 8, border: `1px solid ${C.border}`, background: C.surface, color: C.textSec, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ExternalLink size={15} /></button>}
                        {example && <button type="button" onClick={removeExample} disabled={exampleSaving} title="Remove example"
                            style={{ width: 34, height: 34, borderRadius: 8, border: `1px solid ${C.red}30`, background: `${C.red}08`, color: C.red, cursor: exampleSaving ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={15} /></button>}
                        <button type="button" onClick={() => exampleInputRef.current?.click()} disabled={exampleSaving} title={example ? 'Replace example' : 'Upload example'}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0 12px', height: 34, borderRadius: 8, border: 'none', background: C.accent, color: '#fff', cursor: exampleSaving ? 'wait' : 'pointer', fontSize: 12, fontWeight: 700 }}>
                            <Upload size={14} /> {exampleSaving ? 'Saving...' : example ? 'Replace' : 'Upload'}
                        </button>
                        <input ref={exampleInputRef} type="file" accept="application/pdf,image/png,image/jpeg,image/gif,image/webp" style={{ display: 'none' }}
                            onChange={event => { const file = event.target.files?.[0]; if (file) void handleExampleUpload(file); event.target.value = ''; }} />
                    </div>
                </div>
                {exampleLoading ? (
                    <p style={{ fontSize: 13, color: C.textMuted }}>Loading reference example...</p>
                ) : example ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 9, background: C.bg, border: `1px solid ${C.border}` }}>
                        {example.type.startsWith('image/')
                            ? <img src={fileUrl(example.fileKey)} alt="Position paper example" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 7, border: `1px solid ${C.border}` }} />
                            : <div style={{ width: 52, height: 52, borderRadius: 7, background: `${C.red}12`, color: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><FileText size={22} /></div>}
                        <div style={{ minWidth: 0 }}>
                            <p style={{ fontSize: 13, fontWeight: 700, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{example.name}</p>
                            <p style={{ fontSize: 11.5, color: C.textMuted, marginTop: 3 }}>{example.type.startsWith('image/') ? 'Image reference' : 'PDF reference'} · {(example.size / 1024).toFixed(0)} KB</p>
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: '16px', borderRadius: 9, border: `1px dashed ${C.border}`, color: C.textMuted, display: 'flex', alignItems: 'center', gap: 9, fontSize: 13 }}><ImageIcon size={17} /> No reference example has been added yet.</div>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3" style={{ gap: 16 }}>
                <StatPanel title="Review Status" subtitle={`${papers.length} papers submitted`}>
                    <Donut centerLabel={String(papers.length)} centerSub="papers" segments={[
                        { value: counts.Approved, color: C.green, label: 'Approved' },
                        { value: counts.Pending, color: C.amber, label: 'Pending' },
                        { value: counts.Rejected, color: C.red, label: 'Rejected' },
                    ]} />
                </StatPanel>
                <StatPanel title="Submission Coverage" subtitle="Accepted delegates who have submitted">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 4 }}>
                        <BarRow label="Submitted" value={submittedCount} max={Math.max(acceptedDelegates, submittedCount, 1)} color={C.accent}
                            sublabel={`${submittedCount}/${acceptedDelegates} accepted delegates`} />
                    </div>
                </StatPanel>
                <StatPanel title="Papers by Committee" subtitle={committeeRows.length === 0 ? 'No submissions yet' : `${committeeRows.length} committees represented`}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 4 }}>
                        {committeeRows.length === 0 ? (
                            <p style={{ fontSize: 12.5, color: C.textMuted }}>—</p>
                        ) : committeeRows.slice(0, 4).map(([committee, n]) => (
                            <BarRow key={committee} label={committee} value={n} max={maxPerCommittee} color={C.purple} />
                        ))}
                    </div>
                </StatPanel>
            </div>

            {/* Stat chips */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['All', 'Pending', 'Approved', 'Rejected'] as FilterKey[]).map(key => {
                    const active = filter === key;
                    const col = key === 'All' ? C.accent : key === 'Pending' ? C.amber : key === 'Approved' ? C.green : C.red;
                    return (
                        <button key={key} onClick={() => setFilter(key)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 7, padding: '7px 14px', borderRadius: 8, border: `1px solid ${active ? col : C.border}`,
                                background: active ? `${col}12` : C.surface, cursor: 'pointer', fontSize: 13, fontWeight: 600,
                                color: active ? col : C.textSec, transition: 'all .15s',
                            }}
                        >
                            {key}
                            <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 6px', borderRadius: 999, background: active ? `${col}20` : C.bg, color: active ? col : C.textMuted }}>{counts[key]}</span>
                        </button>
                    );
                })}
            </div>

            {/* Table */}
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: 'hidden', boxShadow: C.shadow }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ background: '#F7F9FD', borderBottom: `1px solid ${C.border}` }}>
                                {['Delegate', 'Committee / Country', 'File', 'Submitted', 'Status', 'Actions'].map((h, i) => (
                                    <th key={h} style={{ padding: '10px 18px', fontSize: 11, fontWeight: 600, color: C.textMuted, textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: i === 5 ? 'right' : 'left' }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={6} style={{ padding: '56px 20px', textAlign: 'center' }}>
                                        <FileText size={36} style={{ color: C.border, margin: '0 auto 12px' }} />
                                        <p style={{ fontSize: 15, fontWeight: 500, color: C.textMuted }}>
                                            {papers.length === 0 ? 'No position papers submitted yet.' : `No ${filter.toLowerCase()} papers.`}
                                        </p>
                                        {papers.length === 0 && <p style={{ fontSize: 13, color: C.textMuted, marginTop: 4 }}>Papers will appear here once delegates upload them.</p>}
                                    </td>
                                </tr>
                            ) : filtered.map((p, idx) => {
                                const ss = STATUS_STYLE[p.status];
                                return (
                                    <tr key={p.id}
                                        style={{ borderBottom: idx < filtered.length - 1 ? `1px solid ${C.border}` : 'none' }}
                                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F7F9FD'}
                                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                                    >
                                        {/* Delegate */}
                                        <td style={{ padding: '14px 18px' }}>
                                            <p style={{ fontSize: 14, fontWeight: 600, color: C.text }}>{p.delegateName}</p>
                                            <p style={{ fontSize: 11, color: C.textMuted, marginTop: 1 }}>{p.delegateId}</p>
                                        </td>
                                        {/* Committee/Country */}
                                        <td style={{ padding: '14px 18px' }}>
                                            <p style={{ fontSize: 13, fontWeight: 500, color: C.text }}>{p.country}</p>
                                            <p style={{ fontSize: 11, color: C.textMuted }}>{p.committee}</p>
                                        </td>
                                        {/* File */}
                                        <td style={{ padding: '14px 18px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                                <div style={{ width: 28, height: 28, borderRadius: 6, background: `${C.red}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    <FileText size={13} style={{ color: C.red }} />
                                                </div>
                                                <div>
                                                    <p style={{ fontSize: 12, fontWeight: 500, color: C.text, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.fileName}</p>
                                                    <p style={{ fontSize: 11, color: C.textMuted }}>{(p.fileSize / 1024).toFixed(0)} KB · PDF</p>
                                                </div>
                                            </div>
                                        </td>
                                        {/* Date */}
                                        <td style={{ padding: '14px 18px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: C.textSec }}>
                                                <Clock size={11} />
                                                {p.submittedAt}
                                            </div>
                                        </td>
                                        {/* Status */}
                                        <td style={{ padding: '14px 18px' }}>
                                            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: ss.bg, color: ss.color }}>
                                                {p.status}
                                            </span>
                                        </td>
                                        {/* Actions */}
                                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, alignItems: 'center' }}>
                                                {/* View PDF */}
                                                <button onClick={() => openPDF(p.fileUrl)} title="View PDF"
                                                    style={{ padding: 6, borderRadius: 6, color: C.textMuted, background: 'transparent', border: 'none', cursor: 'pointer' }}
                                                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = C.bg; (e.currentTarget as HTMLElement).style.color = C.accent; }}
                                                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = C.textMuted; }}
                                                ><ExternalLink size={14} /></button>
                                                {/* Download */}
                                                <button onClick={() => downloadPDF(p.fileUrl, p.fileName)} title="Download"
                                                    style={{ padding: 6, borderRadius: 6, color: C.textMuted, background: 'transparent', border: 'none', cursor: 'pointer' }}
                                                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = C.bg; (e.currentTarget as HTMLElement).style.color = C.text; }}
                                                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = C.textMuted; }}
                                                ><Download size={14} /></button>
                                                {/* Approve */}
                                                {p.status !== 'Approved' && (
                                                    <button onClick={() => approve(p.id, p.delegateName)} title="Approve"
                                                        style={{ padding: 6, borderRadius: 6, color: C.textMuted, background: 'transparent', border: 'none', cursor: 'pointer' }}
                                                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = `${C.green}12`; (e.currentTarget as HTMLElement).style.color = C.green; }}
                                                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = C.textMuted; }}
                                                    ><CheckCircle size={15} /></button>
                                                )}
                                                {/* Reject */}
                                                {p.status !== 'Rejected' && (
                                                    <button onClick={() => reject(p.id, p.delegateName)} title="Reject"
                                                        style={{ padding: 6, borderRadius: 6, color: C.textMuted, background: 'transparent', border: 'none', cursor: 'pointer' }}
                                                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = `${C.red}12`; (e.currentTarget as HTMLElement).style.color = C.red; }}
                                                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = C.textMuted; }}
                                                    ><XCircle size={15} /></button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Opening speeches share this workspace, but never require staff approval. */}
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: 'hidden', boxShadow: C.shadow }}>
                <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                        <p style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Opening Speeches</p>
                        <p style={{ fontSize: 12.5, color: C.textSec, marginTop: 3 }}>Delegate speeches are saved immediately and do not need approval.</p>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 999, background: `${C.green}14`, color: C.green, whiteSpace: 'nowrap' }}>
                        {openingSpeeches.length} submitted
                    </span>
                </div>
                {openingSpeeches.length === 0 ? (
                    <div style={{ padding: '42px 20px', textAlign: 'center' }}>
                        <FileText size={32} style={{ color: C.border, margin: '0 auto 10px' }} />
                        <p style={{ fontSize: 14, fontWeight: 600, color: C.textMuted }}>No opening speeches submitted yet.</p>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
                            <thead>
                                <tr style={{ background: '#F7F9FD', borderBottom: `1px solid ${C.border}` }}>
                                    {['Delegate', 'Committee / Country', 'Opening Speech', 'Submitted'].map(header => (
                                        <th key={header} style={{ padding: '10px 18px', fontSize: 11, fontWeight: 600, color: C.textMuted, textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: 'left' }}>{header}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {openingSpeeches.map((speech, index) => (
                                    <tr key={speech.id} style={{ borderBottom: index < openingSpeeches.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                                        <td style={{ padding: '14px 18px' }}>
                                            <p style={{ fontSize: 14, fontWeight: 600, color: C.text }}>{speech.delegateName}</p>
                                            <p style={{ fontSize: 11, color: C.textMuted, marginTop: 1 }}>{speech.delegateId}</p>
                                        </td>
                                        <td style={{ padding: '14px 18px' }}>
                                            <p style={{ fontSize: 13, fontWeight: 500, color: C.text }}>{speech.country}</p>
                                            <p style={{ fontSize: 11, color: C.textMuted }}>{speech.committee}</p>
                                        </td>
                                        <td style={{ padding: '14px 18px', maxWidth: 390 }}>
                                            <details>
                                                <summary style={{ color: C.accent, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>Read opening speech</summary>
                                                <p style={{ fontSize: 13, color: C.textSec, lineHeight: 1.65, whiteSpace: 'pre-wrap', marginTop: 10 }}>{speech.speech}</p>
                                            </details>
                                        </td>
                                        <td style={{ padding: '14px 18px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: C.textSec }}><Clock size={11} />{speech.submittedAt}</div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
