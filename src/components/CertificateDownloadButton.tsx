'use client';

import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { generateCertificatePDF } from '@/lib/generateCertificate';
import { buildCertificateHTML, CertificateData } from '@/lib/buildCertificateHTML';
import { PrintPreview } from '@/components/PrintPreview';

interface Props extends CertificateData {
    /** Accent gradient for the button (defaults to platform blue/purple). */
    className?: string;
    label?: string;
}

/* ── Download button ── */
export function CertificateDownloadButton({ className: _className, label = 'Download Certificate', ...data }: Props) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleDownload = async () => {
        setLoading(true);
        setError(null);
        try {
            await generateCertificatePDF({
                ...data,
            });
        } catch (err) {
            console.error('PDF generation failed:', err);
            setError('Failed to generate PDF. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <button
                onClick={handleDownload}
                disabled={loading}
                style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: '11px 24px',
                    background: loading ? '#9CA3AF' : 'linear-gradient(135deg,#0B1B3D 0%,#0f5eff 100%)',
                    color: '#FFFFFF', border: 'none', borderRadius: 10,
                    fontFamily: '"Dubai","Inter",sans-serif', fontSize: 14, fontWeight: 600,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    boxShadow: loading ? 'none' : '0 4px 14px rgba(15, 94, 255,0.35)',
                    transition: 'all 0.2s ease',
                }}>
                {loading ? (
                    <><Loader2 size={16} className="cert-spin" /> Generating PDF…</>
                ) : (
                    <><Download size={16} /> {label}</>
                )}
            </button>
            {error && <p style={{ color: '#EF4444', fontSize: 12, marginTop: 8 }}>{error}</p>}
            <style>{`@keyframes cert-spin-kf{to{transform:rotate(360deg)}}.cert-spin{animation:cert-spin-kf 1s linear infinite}`}</style>
        </div>
    );
}

/* ── Scaled live preview (1200×849 → fits container) ── */
export function CertificatePreview({ scale = 0.52, ...data }: CertificateData & { scale?: number }) {
    return <PrintPreview html={buildCertificateHTML(data)} width={1200} height={849} scale={scale} />;
}
