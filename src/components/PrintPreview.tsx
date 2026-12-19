'use client';

import React, { useEffect, useRef, useState } from 'react';
import { fitPrintText } from '@/lib/certificateArt';

/** Shows fixed-size printable HTML, scaled down to fit the space it is given. */
export function PrintPreview({ html, width, height, scale }: { html: string; width: number; height: number; scale: number }) {
    const frame = useRef<HTMLDivElement>(null);
    const page = useRef<HTMLDivElement>(null);
    const [shown, setShown] = useState(scale);

    useEffect(() => {
        if (!page.current) return;
        page.current.innerHTML = html;
        void fitPrintText(page.current);
    }, [html]);

    useEffect(() => {
        const node = frame.current;
        if (!node) return;
        const observer = new ResizeObserver(() => { if (node.clientWidth) setShown(node.clientWidth / width); });
        observer.observe(node);
        return () => observer.disconnect();
    }, [width]);

    return (
        <div ref={frame} style={{
            width: width * scale, maxWidth: '100%', height: height * shown, overflow: 'hidden', margin: '0 auto',
            borderRadius: 12, boxShadow: '0 0 0 1px #E3E8F2, 0 4px 24px rgba(0,0,0,0.10)', background: '#fff',
        }}>
            <div ref={page} style={{ width, height, transform: `scale(${shown})`, transformOrigin: 'top left' }} />
        </div>
    );
}
