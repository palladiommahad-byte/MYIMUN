/**
 * Award certificate (Best Delegate, Best Position Paper, Best Opening Speech),
 * 1200×849: white ground, layered blue and gold side wedges, ribbon banner, script
 * name and an award medal, in the MYIMUN colours.
 */

import { escapeHtml, toTitleCase } from './html';
import { AWARDS, AwardType } from './awards';
import { CACHET, EMBLEM_BLUE, PRESIDENT, PRINT, SAMPLE_VERIFY_URL, SANS, SCRIPT, SERIF, TITLE, ordinal, qrImage } from './certificateArt';
import type { CertificateData } from './buildCertificateHTML';

const { goldLight, navy, ink } = PRINT;
/* Gold that stays readable as text on white. */
const GOLD_TEXT = '#9A6A0F';

/* One side of the frame; the right side is its mirror image. */
function side(): string {
    let dots = '';
    for (let row = 0; row < 17; row++) {
        for (let col = 0; col < 9; col++) {
            const x = 14 + col * 15 + (row % 2) * 7, y = 298 + row * 16;
            const fade = 0.75 - col * 0.07 - Math.abs(row - 8) * 0.035;
            if (fade > 0.05) dots += `<circle cx="${x}" cy="${y}" r="2.6" fill="#4C8BF5" opacity="${fade.toFixed(2)}"/>`;
        }
    }
    return `
    <path d="M0 0H262L96 424L262 849H0Z" fill="#050F2E"/>
    ${dots}
    <path d="M132 0H196L72 424L196 849H132L20 424Z" fill="#14398F"/>
    <path d="M196 0H262L96 424L262 849H196L72 424Z" fill="url(#awardGold)"/>
    <path d="M196 0H218L86 424L218 849H196L72 424Z" fill="#8A5F12"/>
    <path d="M286 0L120 424L286 849" fill="none" stroke="url(#awardGold)" stroke-width="2.5"/>
    <path d="M58 0H104L0 262V146Z" fill="url(#awardGold)"/>
    <path d="M58 849H104L0 587V703Z" fill="url(#awardGold)"/>`;
}

function background(): string {
    let scallop = '';
    for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        scallop += `<circle cx="${(600 + 54 * Math.cos(a)).toFixed(1)}" cy="${(640 + 54 * Math.sin(a)).toFixed(1)}" r="9" fill="url(#awardGold)"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="849" viewBox="0 0 1200 849" style="position:absolute;left:0;top:0;">
  <defs>
    <linearGradient id="awardGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8DF8A"/><stop offset="0.5" stop-color="#C6901B"/><stop offset="1" stop-color="#F3CE6A"/></linearGradient>
    <linearGradient id="awardRibbon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A9761A"/><stop offset="0.5" stop-color="#E9B849"/><stop offset="1" stop-color="#A9761A"/></linearGradient>
  </defs>
  <rect width="1200" height="849" fill="#FFFFFF"/>
  ${side()}
  <g transform="translate(1200 0) scale(-1 1)">${side()}</g>

  <path d="M262 104H372V184H262L294 144Z" fill="#B07C1C"/>
  <path d="M938 104H828V184H938L906 144Z" fill="#B07C1C"/>
  <path d="M344 164L372 184V164Z" fill="#6E4A0C"/>
  <path d="M856 164L828 184V164Z" fill="#6E4A0C"/>
  <rect x="344" y="76" width="512" height="88" fill="url(#awardRibbon)"/>
  <rect x="352" y="84" width="496" height="72" fill="none" stroke="#FFFFFF" stroke-opacity="0.4"/>

  <path d="M570 676L548 724L571 714L585 731L604 688Z" fill="url(#awardRibbon)"/>
  <path d="M630 676L652 724L629 714L615 731L596 688Z" fill="url(#awardRibbon)"/>
  ${scallop}
  <circle cx="600" cy="640" r="56" fill="url(#awardGold)"/>
  <circle cx="600" cy="640" r="48" fill="#0B1F55"/>
  <circle cx="600" cy="640" r="43" fill="none" stroke="#E9B849" stroke-width="1.5"/>

  <rect x="4" y="4" width="1192" height="841" fill="none" stroke="#C9A24F" stroke-width="8"/>
</svg>`;
}

export function buildAwardHTML(type: AwardType, {
    delegateName, eventDate, signatory, location, edition, committee, country, verifyUrl, code,
}: CertificateData): string {
    const award = AWARDS[type];
    const name = toTitleCase(delegateName);
    const person = signatory || PRESIDENT;
    const seat = [country ? `representing ${country}` : '', committee ? `in the ${committee}` : ''].filter(Boolean).join(' ');
    const conference = `at the ${edition != null ? `${ordinal(edition)} ` : ''}Moroccan Youth International Model United Nations`;

    const centred = (top: number, height: number, size: number, style: string, text: string, left = 270, width = 660) =>
        `<div data-fit="${size}" style="position:absolute;top:${top}px;left:${left}px;width:${width}px;height:${height}px;line-height:${height}px;text-align:center;white-space:nowrap;overflow:hidden;font-size:${size}px;${style}">${text}</div>`;
    const body = `font-weight:600;color:${ink};`;

    return `
    <div class="cert" style="width:1200px;height:849px;position:relative;overflow:hidden;background:#FFFFFF;color:${navy};font-family:${SERIF};">
      ${background()}
      <img src="${EMBLEM_BLUE}" alt="" style="position:absolute;left:350px;top:175px;width:500px;height:500px;opacity:0.07;" />

      <div style="position:absolute;top:82px;left:0;width:1200px;padding-left:4px;text-align:center;font-family:${TITLE};font-weight:700;font-size:56px;line-height:76px;letter-spacing:4px;color:#FFFFFF;text-shadow:0 2px 3px rgba(80,50,0,0.45);">CERTIFICATE</div>
      ${centred(188, 40, 30, 'font-weight:600;letter-spacing:3px;', 'OF ACHIEVEMENT')}
      ${centred(234, 42, 32, `font-family:${TITLE};font-weight:700;letter-spacing:4px;color:${GOLD_TEXT};`, award.title.toUpperCase())}
      ${centred(292, 24, 18, 'font-weight:600;letter-spacing:2px;', 'THIS CERTIFICATE IS PROUDLY PRESENTED TO')}

      ${centred(318, 112, 72, `font-family:${SCRIPT};`, escapeHtml(name), 260, 680)}
      <div style="position:absolute;top:432px;left:340px;width:520px;height:1px;background:${navy};"></div>
      <div style="position:absolute;top:431px;left:505px;width:190px;height:3px;background:${navy};"></div>

      ${centred(448, 42, 25, body, `${award.praise},`)}
      ${centred(486, 42, 25, body, escapeHtml(seat || `as a delegate of the conference`) + ',')}
      ${centred(524, 42, 25, body, `${conference}.`)}

      <div style="position:absolute;top:610px;left:550px;width:100px;text-align:center;font-size:10px;letter-spacing:2px;color:${goldLight};">★★★</div>
      <div style="position:absolute;top:627px;left:550px;width:100px;text-align:center;color:#FFFFFF;font-family:${TITLE};font-weight:700;font-size:22px;line-height:26px;letter-spacing:1px;">BEST</div>
      <div style="position:absolute;top:654px;left:550px;width:100px;text-align:center;font-family:${SANS};font-weight:700;font-size:10px;letter-spacing:1px;color:${goldLight};">${award.medal}</div>

      ${centred(726, 30, 20, 'font-weight:700;', escapeHtml(eventDate), 262, 220)}
      <div style="position:absolute;top:762px;left:272px;width:200px;height:1px;background:${navy};"></div>
      ${centred(770, 20, 15, 'font-weight:600;letter-spacing:2px;', 'DATE', 272, 200)}
      ${centred(790, 20, 15, `font-weight:600;color:${GOLD_TEXT};`, escapeHtml(location || 'Marrakech'), 272, 200)}

      <img src="${CACHET}" alt="Official stamp" style="position:absolute;top:657px;left:779px;width:98px;height:98px;" />
      <div style="position:absolute;top:762px;left:728px;width:200px;height:1px;background:${navy};"></div>
      ${centred(770, 20, 15, 'font-weight:600;letter-spacing:2px;', 'SIGNATURE', 728, 200)}
      ${centred(788, 18, 16, `font-weight:700;color:${GOLD_TEXT};`, escapeHtml(person), 718, 210)}
      ${centred(806, 16, 13, `font-weight:600;color:${ink};`, 'President of MYIMUN', 718, 210)}

      ${qrImage(verifyUrl || SAMPLE_VERIFY_URL, 'position:absolute;top:742px;left:562px;width:76px;height:76px;')}
      ${centred(822, 16, 10, `font-family:${SANS};font-weight:600;letter-spacing:2px;`, code ? `SCAN TO VERIFY · ${escapeHtml(code)}` : 'SCAN TO VERIFY · SAMPLE', 450, 300)}
    </div>`;
}
