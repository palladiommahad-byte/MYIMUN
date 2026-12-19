'use client';

import React, { useState } from 'react';
import { IdCard, Loader2 } from 'lucide-react';
import { generateBadgePDF } from '@/lib/generateCertificate';
import { BadgeData } from '@/lib/buildBadgeHTML';

/** Downloads the delegate's badge as an A6 PDF. */
export function BadgeDownloadButton({ className, ...data }: BadgeData & { className?: string }) {
    const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');

    const download = async () => {
        setState('busy');
        try {
            await generateBadgePDF(data);
            setState('idle');
        } catch (error) {
            console.error('Badge PDF failed:', error);
            setState('failed');
        }
    };

    return (
        <button type="button" className={className} onClick={download} disabled={state === 'busy'}>
            {state === 'busy' ? <Loader2 size={15} className="animate-spin" /> : <IdCard size={15} />}
            {state === 'busy' ? 'Preparing…' : state === 'failed' ? 'Try again' : 'Download my badge'}
        </button>
    );
}
