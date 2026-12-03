// Clean, self-contained educational SVG diagrams for visual ratio questions (#26 - #30)

export function createApplesRatioSvg(): string {
  const redApples = Array.from({ length: 4 }, (_, i) => {
    const x = 44 + i * 54;
    return `
      <g transform="translate(${x}, 54)">
        <path d="M0,-14 C-10,-16 -18,-8 -16,5 C-14,17 -6,21 0,18 C6,21 14,17 16,5 C18,-8 10,-16 0,-14 Z" fill="#DC2626" stroke="#991B1B" stroke-width="1.5"/>
        <path d="M-6,-10 C-9,-6 -9,0 -7,4" stroke="#FCA5A5" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M0,-13 Q3,-21 8,-22" stroke="#78350F" stroke-width="2" stroke-linecap="round" fill="none"/>
        <ellipse cx="7" cy="-19" rx="6" ry="3" transform="rotate(-20 7 -19)" fill="#16A34A"/>
      </g>
    `;
  }).join('');

  const greenApples = Array.from({ length: 6 }, (_, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 296 + col * 58;
    const y = 36 + row * 48;
    return `
      <g transform="translate(${x}, ${y})">
        <path d="M0,-13 C-9,-15 -16,-7 -15,4 C-13,15 -5,19 0,16 C5,19 13,15 15,4 C16,-7 9,-15 0,-13 Z" fill="#16A34A" stroke="#14532D" stroke-width="1.5"/>
        <path d="M-5,-9 C-8,-5 -8,0 -6,3" stroke="#BBF7D0" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M0,-12 Q3,-19 7,-20" stroke="#78350F" stroke-width="2" stroke-linecap="round" fill="none"/>
      </g>
    `;
  }).join('');

  return `<svg viewBox="0 0 480 132" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="4 apel merah dan 6 apel hijau">
    <rect x="8" y="8" width="232" height="116" rx="12" fill="#FEF2F2" stroke="#FECACA" stroke-width="1.5"/>
    <text x="124" y="112" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#991B1B">Apel Merah (4 buah)</text>
    ${redApples}
    <rect x="252" y="8" width="220" height="116" rx="12" fill="#F0FDF4" stroke="#BBF7D0" stroke-width="1.5"/>
    <text x="362" y="112" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#166534">Apel Hijau (6 buah)</text>
    ${greenApples}
  </svg>`;
}

export function createStarsCirclesRatioSvg(): string {
  const stars = Array.from({ length: 6 }, (_, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 56 + col * 58;
    const y = 38 + row * 46;
    return `
      <g transform="translate(${x}, ${y})">
        <polygon points="0,-16 4.7,-5.2 16.5,-4.9 7.2,2.8 10.2,14.2 0,7.8 -10.2,14.2 -7.2,2.8 -16.5,-4.9 -4.7,-5.2" fill="#FACC15" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round"/>
      </g>
    `;
  }).join('');

  const circles = Array.from({ length: 8 }, (_, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 282 + col * 48;
    const y = 38 + row * 46;
    return `<circle cx="${x}" cy="${y}" r="14" fill="#0284C7" stroke="#075985" stroke-width="1.5"/>`;
  }).join('');

  return `<svg viewBox="0 0 480 132" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="6 bintang kuning dan 8 lingkaran biru">
    <rect x="8" y="8" width="218" height="116" rx="12" fill="#FEFCE8" stroke="#FDE68A" stroke-width="1.5"/>
    <text x="117" y="114" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#92400E">Bintang Kuning</text>
    ${stars}
    <rect x="238" y="8" width="234" height="116" rx="12" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="1.5"/>
    <text x="355" y="114" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#075985">Lingkaran Biru</text>
    ${circles}
  </svg>`;
}

export function createStationeryRatioSvg(): string {
  const pencils = Array.from({ length: 9 }, (_, i) => {
    const x = 24 + i * 24;
    return `
      <g transform="translate(${x}, 24)">
        <rect x="0" y="12" width="10" height="44" rx="1" fill="#F59E0B" stroke="#B45309" stroke-width="1.2"/>
        <rect x="0" y="4" width="10" height="8" rx="1" fill="#FB7185" stroke="#BE123C" stroke-width="1.2"/>
        <polygon points="0,56 10,56 5,68" fill="#FDE68A" stroke="#B45309" stroke-width="1.2"/>
        <polygon points="3.5,64 6.5,64 5,68" fill="#1E293B"/>
      </g>
    `;
  }).join('');

  const books = Array.from({ length: 6 }, (_, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 278 + col * 60;
    const y = 20 + row * 40;
    return `
      <g transform="translate(${x}, ${y})">
        <rect x="0" y="0" width="42" height="30" rx="3" fill="#2563EB" stroke="#1E3A8A" stroke-width="1.4"/>
        <rect x="0" y="0" width="8" height="30" rx="2" fill="#1D4ED8"/>
        <rect x="14" y="7" width="20" height="6" rx="1" fill="#EFF6FF"/>
      </g>
    `;
  }).join('');

  return `<svg viewBox="0 0 480 132" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="9 pensil dan 6 buku tulis">
    <rect x="8" y="8" width="240" height="116" rx="12" fill="#FFFBEB" stroke="#FDE68A" stroke-width="1.5"/>
    <text x="128" y="114" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#92400E">Pensil</text>
    ${pencils}
    <rect x="260" y="8" width="212" height="116" rx="12" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="1.5"/>
    <text x="366" y="114" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#1E40AF">Buku Tulis</text>
    ${books}
  </svg>`;
}

export function createBalloonsRatioSvg(): string {
  const redBalloons = Array.from({ length: 5 }, (_, i) => {
    const x = 36 + i * 38;
    return `
      <g transform="translate(${x}, 46)">
        <ellipse cx="0" cy="0" rx="13" ry="16" fill="#E11D48" stroke="#9F1239" stroke-width="1.4"/>
        <ellipse cx="-4" cy="-5" rx="3" ry="5" fill="#FDA4AF" opacity="0.65"/>
        <path d="M0,16 Q-3,28 2,38" stroke="#64748B" stroke-width="1.2" fill="none"/>
      </g>
    `;
  }).join('');

  const blueBalloons = Array.from({ length: 10 }, (_, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 258 + col * 44;
    const y = 32 + row * 40;
    return `
      <g transform="translate(${x}, ${y})">
        <ellipse cx="0" cy="0" rx="12" ry="14" fill="#0284C7" stroke="#075985" stroke-width="1.4"/>
        <ellipse cx="-4" cy="-4" rx="2.5" ry="4" fill="#BAE6FD" opacity="0.7"/>
        <path d="M0,14 Q2,21 -1,26" stroke="#64748B" stroke-width="1.1" fill="none"/>
      </g>
    `;
  }).join('');

  return `<svg viewBox="0 0 480 132" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="5 balon merah dan 10 balon biru">
    <rect x="8" y="8" width="212" height="116" rx="12" fill="#FFF1F2" stroke="#FECDD3" stroke-width="1.5"/>
    <text x="114" y="114" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#9F1239">Balon Merah</text>
    ${redBalloons}
    <rect x="230" y="8" width="242" height="116" rx="12" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="1.5"/>
    <text x="351" y="114" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#075985">Balon Biru</text>
    ${blueBalloons}
  </svg>`;
}

export function createShapesRatioSvg(): string {
  const squares = Array.from({ length: 4 }, (_, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 44 + col * 52;
    const y = 24 + row * 38;
    return `<rect x="${x}" y="${y}" width="28" height="28" rx="4" fill="#059669" stroke="#064E3B" stroke-width="1.5"/>`;
  }).join('');

  const triangles = Array.from({ length: 12 }, (_, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 216 + col * 42;
    const y = 24 + row * 38;
    return `<polygon points="${x + 14},${y} ${x + 28},${y + 26} ${x},${y + 26}" fill="#EA580C" stroke="#9A3412" stroke-width="1.4" stroke-linejoin="round"/>`;
  }).join('');

  return `<svg viewBox="0 0 480 132" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="4 persegi hijau dan 12 segitiga oranye">
    <rect x="8" y="8" width="170" height="116" rx="12" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1.5"/>
    <text x="93" y="114" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#065F46">Persegi Hijau</text>
    ${squares}
    <rect x="190" y="8" width="282" height="116" rx="12" fill="#FFF7ED" stroke="#FED7AA" stroke-width="1.5"/>
    <text x="331" y="114" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#9A3412">Segitiga Oranye</text>
    ${triangles}
  </svg>`;
}
