// Muaz's Merchfinder — Bespoke SVG Merch Artwork Generator
// Renders crisp, studio-lit vector illustrations for every merch item without external image dependencies.

window.renderMerchArt = function renderMerchArt(item, uidSuffix = '') {
  const uid = `art-${item.id}${uidSuffix ? '-' + uidSuffix : ''}`;
  const v = item.artVariant || {};

  const stageBg = (accent = '#C8A2C8') => `
    <defs>
      <radialGradient id="${uid}-bg" cx="50%" cy="32%" r="78%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.28"/>
        <stop offset="52%" stop-color="#280B10" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="#110507" stop-opacity="1"/>
      </radialGradient>
      <linearGradient id="${uid}-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.24"/>
        <stop offset="48%" stop-color="#FFFFFF" stop-opacity="0.02"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.14"/>
      </linearGradient>
      <filter id="${uid}-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#000000" flood-opacity="0.55"/>
      </filter>
    </defs>
    <rect width="320" height="240" fill="url(#${uid}-bg)"/>
    <ellipse cx="160" cy="212" rx="96" ry="12" fill="#000" opacity="0.38"/>
  `;

  if (item.artType === 'vinyl') {
    const disc = v.disc || '#C8A2C8';
    const label = v.label || '#58111A';
    const sA = v.sleeveA || '#280B10';
    const sB = v.sleeveB || '#C8A2C8';
    const title = (v.sleeveText || '').slice(0, 14);
    const sub = (v.sub || '').slice(0, 16);

    return `
      <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.title}">
        ${stageBg(sB)}
        <defs>
          <linearGradient id="${uid}-slv" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${sA}"/>
            <stop offset="100%" stop-color="${sB}" stop-opacity="0.88"/>
          </linearGradient>
          <radialGradient id="${uid}-disc" cx="35%" cy="35%" r="72%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
            <stop offset="28%" stop-color="${disc}"/>
            <stop offset="100%" stop-color="#090708"/>
          </radialGradient>
        </defs>
        <g filter="url(#${uid}-shadow)">
          <!-- Peeking vinyl record -->
          <g transform="translate(205, 118)">
            <circle r="76" fill="${disc}" stroke="#0B0507" stroke-width="2"/>
            <circle r="76" fill="url(#${uid}-disc)" opacity="0.52"/>
            <circle r="68" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>
            <circle r="60" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="1"/>
            <circle r="52" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="1"/>
            <circle r="44" fill="none" stroke="rgba(0,0,0,0.26)" stroke-width="1"/>
            <circle r="36" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
            <!-- Vinyl sheen wedge -->
            <path d="M-40 -62 L-8 -28 L18 -72 Z" fill="#FFFFFF" opacity="0.12"/>
            <path d="M40 62 L8 28 L-18 72 Z" fill="#FFFFFF" opacity="0.10"/>
            <!-- Center label -->
            <circle r="24" fill="${label}" stroke="rgba(255,255,255,0.4)" stroke-width="1.2"/>
            <circle r="19" fill="none" stroke="rgba(255,255,255,0.32)" stroke-dasharray="2 3" stroke-width="1"/>
            <circle r="4.5" fill="#110507"/>
          </g>
          <!-- Album Sleeve -->
          <g transform="translate(46, 36)">
            <rect width="158" height="158" rx="6" fill="url(#${uid}-slv)" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
            <!-- Abstract editorial sleeve motif -->
            <circle cx="118" cy="48" r="42" fill="${disc}" opacity="0.26"/>
            <path d="M0 116 Q52 78 102 108 T158 92 L158 158 L0 158 Z" fill="rgba(0,0,0,0.34)"/>
            <rect x="14" y="16" width="28" height="3.5" rx="2" fill="rgba(255,255,255,0.75)"/>
            <text x="14" y="42" font-family="Syne, sans-serif" font-size="${sub.length > 12 ? 8 : 9.2}" font-weight="700" letter-spacing="${sub.length > 12 ? 1.0 : 1.4}" fill="rgba(255,255,255,0.82)">${sub}</text>
            <text x="14" y="138" font-family="Syne, sans-serif" font-size="${title.length > 11 ? 10.5 : 13.5}" font-weight="800" letter-spacing="0.3" fill="#FFFFFF">${title}</text>
            <rect width="158" height="158" rx="6" fill="url(#${uid}-sheen)"/>
          </g>
        </g>
      </svg>
    `;
  }

  if (item.artType === 'tee') {
    const fabric = v.fabric || '#1F1B24';
    const graphic = v.graphic || '#C8A2C8';
    const accent = v.accent || '#F4F4F5';
    const motif = v.motif || 'bear';
    const label = v.label || 'EDITION';

    let motifSvg = '';
    if (motif === 'bear') {
      motifSvg = `
        <circle cx="144" cy="96" r="6" fill="${graphic}"/>
        <circle cx="176" cy="96" r="6" fill="${graphic}"/>
        <circle cx="160" cy="112" r="18" fill="${graphic}"/>
        <polygon points="150,108 157,108 152,115" fill="${fabric}"/>
        <polygon points="163,108 170,108 168,115" fill="${fabric}"/>
        <path d="M150 120 Q160 126 170 120" stroke="${fabric}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      `;
    } else if (motif === 'sun') {
      motifSvg = `
        <circle cx="160" cy="112" r="16" fill="${graphic}"/>
        <g stroke="${accent}" stroke-width="2.2" stroke-linecap="round">
          <line x1="160" y1="86" x2="160" y2="92"/><line x1="160" y1="132" x2="160" y2="138"/>
          <line x1="134" y1="112" x2="140" y2="112"/><line x1="180" y1="112" x2="186" y2="112"/>
          <line x1="142" y1="94" x2="146" y2="98"/><line x1="174" y1="126" x2="178" y2="130"/>
          <line x1="178" y1="94" x2="174" y2="98"/><line x1="146" y1="126" x2="142" y2="130"/>
        </g>
      `;
    } else {
      motifSvg = `
        <path d="M138 124 C142 104, 152 96, 168 100 C176 92, 184 96, 182 106 C174 108, 172 118, 166 126 L154 126 L156 116 L146 126 Z" fill="${graphic}"/>
        <line x1="136" y1="132" x2="184" y2="132" stroke="${accent}" stroke-width="2.2"/>
      `;
    }

    return `
      <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.title}">
        ${stageBg(graphic)}
        <g filter="url(#${uid}-shadow)">
          <!-- Tee silhouette -->
          <path d="M124 40 Q160 56 196 40 L242 62 L226 102 L208 94 L208 200 L112 200 L112 94 L94 102 L78 62 Z"
                fill="${fabric}" stroke="rgba(255,255,255,0.18)" stroke-width="1.5" stroke-linejoin="round"/>
          <!-- Collar rib -->
          <path d="M130 43 Q160 66 190 43" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="4" stroke-linecap="round"/>
          <!-- Sleeve creases -->
          <path d="M112 94 L112 68" stroke="rgba(0,0,0,0.28)" stroke-width="2"/>
          <path d="M208 94 L208 68" stroke="rgba(0,0,0,0.28)" stroke-width="2"/>
          <!-- Chest Graphic -->
          <rect x="128" y="78" width="64" height="72" rx="6" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
          ${motifSvg}
          <text x="160" y="143" text-anchor="middle" font-family="Syne, sans-serif" font-size="${label.length > 6 ? 7.2 : 8.8}" font-weight="800" letter-spacing="${label.length > 6 ? 0.8 : 1.4}" fill="${accent}">${label}</text>
          <!-- Hem seam -->
          <line x1="114" y1="191" x2="206" y2="191" stroke="rgba(255,255,255,0.14)" stroke-dasharray="3 2" stroke-width="1"/>
        </g>
      </svg>
    `;
  }

  if (item.artType === 'hoodie') {
    const fabric = v.fabric || '#1A1C1A';
    const accent = v.accent || '#9EFF00';
    const secondary = v.secondary || '#C8A2C8';
    const label = v.label || 'DROP';

    return `
      <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.title}">
        ${stageBg(accent)}
        <g filter="url(#${uid}-shadow)">
          <!-- Hood -->
          <path d="M126 52 C126 22, 194 22, 194 52 L182 68 L138 68 Z" fill="${fabric}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
          <path d="M142 36 Q160 58 178 36" fill="#0B0507" opacity="0.58"/>
          <!-- Body & Sleeves -->
          <path d="M126 52 L82 78 L66 168 L94 174 L108 106 L108 202 L212 202 L212 106 L226 174 L254 168 L238 78 L194 52 Z"
                fill="${fabric}" stroke="rgba(255,255,255,0.18)" stroke-width="1.5" stroke-linejoin="round"/>
          <!-- Drawstrings -->
          <line x1="150" y1="60" x2="147" y2="96" stroke="${secondary}" stroke-width="2" stroke-linecap="round"/>
          <line x1="170" y1="60" x2="173" y2="96" stroke="${secondary}" stroke-width="2" stroke-linecap="round"/>
          <!-- Center zip/graphic -->
          <line x1="160" y1="66" x2="160" y2="188" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
          <!-- Kangaroo pocket -->
          <path d="M124 148 L196 148 L202 184 L118 184 Z" fill="rgba(0,0,0,0.22)" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
          <!-- Bold Puff Print -->
          <text x="160" y="124" text-anchor="middle" font-family="Syne, sans-serif" font-size="${label.length > 5 ? 12.2 : 19}" font-weight="800" letter-spacing="${label.length > 5 ? 0.9 : 1.8}" fill="${accent}">${label}</text>
          <!-- Ribbed cuffs and hem -->
          <rect x="108" y="190" width="104" height="12" rx="3" fill="rgba(0,0,0,0.28)"/>
          <rect x="65" y="164" width="30" height="10" rx="3" transform="rotate(12 80 169)" fill="rgba(0,0,0,0.3)"/>
          <rect x="225" y="164" width="30" height="10" rx="3" transform="rotate(-12 240 169)" fill="rgba(0,0,0,0.3)"/>
        </g>
      </svg>
    `;
  }

  if (item.artType === 'tote') {
    const bag = v.bag || '#281523';
    const strap = v.strap || '#12080E';
    const print = v.print || '#C8A2C8';
    const accent = v.accent || '#F4EDF6';
    const title = v.title || 'MERCH';
    const sub = v.sub || 'TOTE';

    return `
      <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.title}">
        ${stageBg(print)}
        <g filter="url(#${uid}-shadow)">
          <!-- Straps -->
          <path d="M126 92 C126 24, 194 24, 194 92" fill="none" stroke="${strap}" stroke-width="12" stroke-linecap="round"/>
          <path d="M126 92 C126 24, 194 24, 194 92" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1.5" stroke-linecap="round"/>
          <!-- Tote Body -->
          <path d="M98 86 L222 86 L216 202 Q215 208 208 208 L112 208 Q105 208 104 202 Z"
                fill="${bag}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
          <!-- Top stitched band -->
          <line x1="100" y1="98" x2="220" y2="98" stroke="rgba(255,255,255,0.2)" stroke-dasharray="4 3" stroke-width="1"/>
          <!-- Printed graphic block -->
          <rect x="118" y="114" width="84" height="72" rx="8" fill="rgba(0,0,0,0.22)" stroke="${print}" stroke-width="1.4"/>
          <circle cx="160" cy="132" r="9" fill="${print}" opacity="0.85"/>
          <text x="160" y="159" text-anchor="middle" font-family="Syne, sans-serif" font-size="${title.length > 5 ? 12.8 : 16}" font-weight="800" letter-spacing="${title.length > 5 ? 0.8 : 1.2}" fill="${accent}">${title}</text>
          <text x="160" y="176" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600" letter-spacing="2" fill="${print}">${sub}</text>
        </g>
      </svg>
    `;
  }

  if (item.artType === 'toy') {
    const body = v.body || '#27272A';
    const accent = v.accent || '#FACC15';
    const eye = v.eye || '#38BDF8';
    const shape = v.shape || 'bear';
    const boxLabel = v.boxLabel || 'COLLECTOR';

    let figSvg = '';
    if (shape === 'sub') {
      figSvg = `
        <rect x="150" y="68" width="18" height="28" rx="4" fill="${body}" stroke="rgba(0,0,0,0.35)" stroke-width="1.5"/>
        <path d="M156 68 L156 54 L168 54" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
        <rect x="108" y="96" width="104" height="50" rx="25" fill="${body}" stroke="rgba(0,0,0,0.35)" stroke-width="1.5"/>
        <rect x="108" y="116" width="104" height="8" fill="${accent}"/>
        <circle cx="136" cy="118" r="7" fill="${eye}" stroke="#fff" stroke-width="2"/>
        <circle cx="160" cy="118" r="7" fill="${eye}" stroke="#fff" stroke-width="2"/>
        <circle cx="184" cy="118" r="7" fill="${eye}" stroke="#fff" stroke-width="2"/>
        <rect x="128" y="148" width="64" height="12" rx="4" fill="#18181B"/>
      `;
    } else if (shape === 'moth') {
      figSvg = `
        <path d="M160 120 C112 72, 92 108, 118 142 C132 158, 148 152, 160 142 Z" fill="${body}" stroke="${accent}" stroke-width="2"/>
        <path d="M160 120 C208 72, 228 108, 202 142 C188 158, 172 152, 160 142 Z" fill="${body}" stroke="${accent}" stroke-width="2"/>
        <circle cx="128" cy="118" r="7" fill="${eye}" opacity="0.85"/>
        <circle cx="192" cy="118" r="7" fill="${eye}" opacity="0.85"/>
        <ellipse cx="160" cy="122" rx="14" ry="30" fill="#1E293B" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <circle cx="155" cy="108" r="2.5" fill="${accent}"/>
        <circle cx="165" cy="108" r="2.5" fill="${accent}"/>
      `;
    } else if (shape === 'robot') {
      figSvg = `
        <rect x="134" y="66" width="52" height="46" rx="18" fill="${body}" stroke="rgba(255,255,255,0.24)" stroke-width="1.5"/>
        <rect x="142" y="82" width="36" height="14" rx="7" fill="${accent}"/>
        <circle cx="152" cy="89" r="3" fill="#0B0507"/>
        <circle cx="168" cy="89" r="3" fill="#0B0507"/>
        <rect x="136" y="114" width="48" height="42" rx="12" fill="${body}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
        <rect x="122" y="118" width="12" height="32" rx="6" fill="${body}"/>
        <rect x="186" y="118" width="12" height="32" rx="6" fill="${body}"/>
        <circle cx="160" cy="134" r="6" fill="${eye}"/>
      `;
    } else {
      figSvg = `
        <circle cx="136" cy="70" r="12" fill="${body}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
        <circle cx="184" cy="70" r="12" fill="${body}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
        <circle cx="160" cy="94" r="28" fill="${body}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
        <polygon points="145,88 156,88 148,98" fill="${accent}"/>
        <polygon points="164,88 175,88 172,98" fill="${accent}"/>
        <path d="M146 106 Q160 114 174 106" fill="none" stroke="${eye}" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="138" y="122" width="44" height="38" rx="14" fill="${body}" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>
      `;
    }

    return `
      <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.title}">
        ${stageBg(accent)}
        <g filter="url(#${uid}-shadow)">
          <!-- Display Box -->
          <rect x="82" y="34" width="156" height="170" rx="14" fill="rgba(17,5,7,0.7)" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
          <rect x="94" y="48" width="132" height="122" rx="10" fill="rgba(255,255,255,0.04)" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/>
          ${figSvg}
          <rect x="98" y="178" width="124" height="16" rx="4" fill="${accent}" opacity="0.16"/>
          <text x="160" y="189.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700" letter-spacing="1.4" fill="${accent}">${boxLabel}</text>
        </g>
      </svg>
    `;
  }

  // Accessories (cap, slipmat, pin set)
  const base = v.base || '#1F1016';
  const accent = v.accent || '#C8A2C8';
  const secondary = v.secondary || '#9EFF00';
  const kind = v.kind || 'pin';
  const label = v.label || 'EDITION';

  if (kind === 'cap') {
    return `
      <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.title}">
        ${stageBg(accent)}
        <g filter="url(#${uid}-shadow)">
          <!-- Crown -->
          <path d="M84 140 C84 72, 224 72, 228 140 Z" fill="${base}" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
          <path d="M156 80 L156 140" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
          <path d="M122 88 L112 140" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
          <circle cx="156" cy="79" r="5" fill="${accent}"/>
          <!-- Curved Brim -->
          <path d="M82 140 L236 140 C260 144, 266 158, 250 162 L176 156 C132 152, 92 152, 82 140 Z"
                fill="${base}" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
          <path d="M148 146 L252 154" stroke="rgba(255,255,255,0.16)" stroke-dasharray="4 3" stroke-width="1"/>
          <!-- Embroidered Front Patch -->
          <text x="190" y="122" text-anchor="middle" font-family="Syne, sans-serif" font-size="18" font-weight="800" letter-spacing="1.4" fill="${accent}">${label}</text>
          <circle cx="190" cy="100" r="2.5" fill="${secondary}"/>
        </g>
      </svg>
    `;
  }

  if (kind === 'slipmat') {
    return `
      <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.title}">
        ${stageBg(accent)}
        <g filter="url(#${uid}-shadow)" transform="translate(160,120)">
          <circle r="80" fill="${base}" stroke="${accent}" stroke-width="2.5"/>
          <circle r="68" fill="none" stroke="${secondary}" stroke-dasharray="6 4" stroke-width="2"/>
          <circle r="52" fill="none" stroke="${accent}" stroke-opacity="0.5" stroke-width="1.5"/>
          <circle r="34" fill="${accent}" opacity="0.22"/>
          <text x="0" y="-40" text-anchor="middle" font-family="Syne, sans-serif" font-size="10" font-weight="800" letter-spacing="2.2" fill="${accent}">${label}</text>
          <text x="0" y="48" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" letter-spacing="1.6" fill="${secondary}">ANTI-STATIC FELT</text>
          <circle r="8" fill="#110507" stroke="${secondary}" stroke-width="1.5"/>
        </g>
      </svg>
    `;
  }

  // Enamel Pin Set
  return `
    <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${item.title}">
      ${stageBg(accent)}
      <g filter="url(#${uid}-shadow)">
        <!-- Backing Card -->
        <rect x="78" y="42" width="164" height="156" rx="14" fill="${base}" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <circle cx="160" cy="58" r="5" fill="#110507" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
        <!-- Pin 1: Star -->
        <polygon points="122,86 129,102 146,104 133,115 137,132 122,123 107,132 111,115 98,104 115,102" fill="${accent}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
        <!-- Pin 2: Vinyl badge -->
        <circle cx="196" cy="108" r="24" fill="${secondary}" stroke="#FFFFFF" stroke-width="2.2"/>
        <circle cx="196" cy="108" r="10" fill="${base}"/>
        <circle cx="196" cy="108" r="3" fill="#FFFFFF"/>
        <!-- Pin 3: Bar badge -->
        <rect x="106" y="144" width="108" height="26" rx="13" fill="rgba(255,255,255,0.1)" stroke="${accent}" stroke-width="2"/>
        <text x="160" y="160.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${label.length > 9 ? 7.6 : 8.5}" font-weight="700" letter-spacing="${label.length > 9 ? 0.7 : 1.2}" fill="#FFFFFF">${label}</text>
      </g>
    </svg>
  `;
};
