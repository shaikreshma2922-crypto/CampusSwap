/**
 * Generates crisp, high-DPI SVG artwork data URIs for sample products
 * so every marketplace card and gallery thumbnail renders reliably offline or online.
 */

const CATEGORY_PALETTES = {
  Textbooks: { bg1: '#142B4A', bg2: '#234C82', accent: '#4F9CF9', badge: '#EBF4FF' },
  Electronics: { bg1: '#0F2038', bg2: '#1E3A5F', accent: '#38BDF8', badge: '#E0F2FE' },
  'Lab Equipment': { bg1: '#12352C', bg2: '#1E5B4B', accent: '#27AE60', badge: '#EAFAF1' },
  Notes: { bg1: '#1E293B', bg2: '#334155', accent: '#60A5FA', badge: '#EFF6FF' },
  Stationery: { bg1: '#2D264B', bg2: '#483D7A', accent: '#A78BFA', badge: '#F3E8FF' },
  'Engineering Tools': { bg1: '#1A2E44', bg2: '#2B4C70', accent: '#34D399', badge: '#ECFDF5' },
};

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getIconShapes(category, accent) {
  switch (category) {
    case 'Textbooks':
      return `
        <rect x="190" y="95" width="220" height="250" rx="14" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
        <rect x="206" y="95" width="22" height="250" rx="4" fill="${accent}" opacity="0.9"/>
        <rect x="246" y="135" width="136" height="14" rx="7" fill="#ffffff" opacity="0.9"/>
        <rect x="246" y="162" width="102" height="10" rx="5" fill="#ffffff" opacity="0.55"/>
        <rect x="246" y="275" width="120" height="36" rx="8" fill="${accent}" opacity="0.35"/>
      `;
    case 'Electronics':
      return `
        <rect x="195" y="90" width="210" height="260" rx="22" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
        <rect x="218" y="116" width="164" height="82" rx="10" fill="#0B1626" stroke="${accent}" stroke-width="2"/>
        <text x="300" y="165" text-anchor="middle" fill="${accent}" font-family="monospace" font-size="24" font-weight="700">fx-991EX</text>
        <circle cx="240" cy="232" r="14" fill="rgba(255,255,255,0.24)"/>
        <circle cx="280" cy="232" r="14" fill="rgba(255,255,255,0.24)"/>
        <circle cx="320" cy="232" r="14" fill="rgba(255,255,255,0.24)"/>
        <circle cx="360" cy="232" r="14" fill="${accent}"/>
        <circle cx="240" cy="274" r="14" fill="rgba(255,255,255,0.24)"/>
        <circle cx="280" cy="274" r="14" fill="rgba(255,255,255,0.24)"/>
        <circle cx="320" cy="274" r="14" fill="rgba(255,255,255,0.24)"/>
        <circle cx="360" cy="274" r="14" fill="rgba(255,255,255,0.24)"/>
        <rect x="226" y="304" width="148" height="22" rx="8" fill="rgba(255,255,255,0.18)"/>
      `;
    case 'Lab Equipment':
      return `
        <path d="M265 105 H335 V165 L388 295 C395 312 383 332 364 332 H236 C217 332 205 312 212 295 L265 165 Z" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.38)" stroke-width="3"/>
        <path d="M236 260 H364 L382 302 C386 312 378 322 367 322 H233 C222 322 214 312 218 302 Z" fill="${accent}" opacity="0.7"/>
        <rect x="255" y="95" width="90" height="18" rx="9" fill="#ffffff" opacity="0.85"/>
        <circle cx="285" cy="288" r="7" fill="#ffffff" opacity="0.7"/>
        <circle cx="318" cy="296" r="5" fill="#ffffff" opacity="0.6"/>
      `;
    case 'Notes':
      return `
        <rect x="185" y="96" width="230" height="248" rx="16" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
        <line x1="220" y1="145" x2="375" y2="145" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.85"/>
        <line x1="220" y1="180" x2="360" y2="180" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.5"/>
        <line x1="220" y1="210" x2="370" y2="210" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.5"/>
        <line x1="220" y1="240" x2="340" y2="240" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.5"/>
        <rect x="220" y="272" width="110" height="32" rx="8" fill="${accent}" opacity="0.85"/>
      `;
    case 'Stationery':
      return `
        <rect x="195" y="110" width="210" height="220" rx="20" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
        <rect x="240" y="135" width="26" height="170" rx="6" fill="${accent}" transform="rotate(-12 253 220)"/>
        <rect x="295" y="130" width="24" height="175" rx="6" fill="#ffffff" opacity="0.85" transform="rotate(8 307 217)"/>
        <polygon points="348,140 364,140 356,305" fill="#FBBF24" opacity="0.9"/>
      `;
    default: // Engineering Tools
      return `
        <polygon points="190,320 410,320 190,115" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="3"/>
        <polygon points="225,292 335,292 225,188" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
        <circle cx="345" cy="160" r="46" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.8"/>
        <circle cx="345" cy="160" r="10" fill="${accent}"/>
      `;
  }
}

export function createProductArtwork({ title, subtitle, category, variant = 0 }) {
  const palette = CATEGORY_PALETTES[category] || CATEGORY_PALETTES.Textbooks;
  const safeTitle = escapeXml(title.slice(0, 34));
  const safeSub = escapeXml(subtitle || category);
  const angleLabel = ['Front View', 'Detail & Condition', 'Campus Verification'][variant % 3];
  const gradientOffset = (variant % 3) * 15;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <defs>
        <linearGradient id="bg" x1="${gradientOffset}%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette.bg1}"/>
          <stop offset="100%" stop-color="${palette.bg2}"/>
        </linearGradient>
      </defs>
      <rect width="600" height="450" fill="url(#bg)"/>
      <circle cx="520" cy="70" r="110" fill="${palette.accent}" opacity="0.12"/>
      <circle cx="75" cy="390" r="95" fill="${palette.accent}" opacity="0.1"/>
      ${getIconShapes(category, palette.accent)}
      <rect x="28" y="24" width="165" height="30" rx="15" fill="rgba(255,255,255,0.14)"/>
      <text x="110" y="44" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="12" font-weight="600">${escapeXml(category)} • ${angleLabel}</text>
      <rect x="28" y="366" width="544" height="60" rx="14" fill="rgba(10, 20, 38, 0.55)"/>
      <text x="46" y="393" fill="#ffffff" font-family="system-ui, sans-serif" font-size="18" font-weight="700">${safeTitle}</text>
      <text x="46" y="414" fill="${palette.accent}" font-family="system-ui, sans-serif" font-size="13" font-weight="500">${safeSub}</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
