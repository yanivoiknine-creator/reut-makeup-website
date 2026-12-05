// אייקונים בקו דק – משמשים גם במסך וגם בציור תמונת הסטורי.
const NS = 'xmlns="http://www.w3.org/2000/svg"';
const PEARL = (id) => `<radialGradient id="${id}" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#F1E8DF"/><stop offset="1" stop-color="#DCCDBF"/></radialGradient>`;

export const ICONS = {
  ring: `<svg ${NS} viewBox="0 0 64 64">
   <circle cx="32" cy="42" r="14" fill="none" stroke="#BFA06A" stroke-width="2"/>
   <circle cx="32" cy="42" r="11.3" fill="none" stroke="#BFA06A" stroke-width=".7"/>
   <path d="M23 14 L41 14 L47 21 L32 31.5 L17 21 Z" fill="#fff" stroke="#BFA06A" stroke-width="1.3" stroke-linejoin="round"/>
   <path d="M17 21 H47 M27 14 L29.5 21 L32 31.5 L34.5 21 L37 14 M29.5 21 L32 14 L34.5 21" fill="none" stroke="#BFA06A" stroke-width=".7"/>
   <path d="M51 7 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z" fill="#BFA06A"/>
   <path d="M12 12 l.7 2 2 .7 -2 .7 -.7 2 -.7 -2 -2 -.7 2 -.7z" fill="#D7BE90"/>
  </svg>`,

  veil: `<svg ${NS} viewBox="0 0 64 64"><defs>${PEARL('pv')}</defs>
   <path d="M23 10 C 13 27, 10 44, 7 58 Q 32 51 57 58 C 54 44, 51 27, 41 10 Z" fill="#FFFDFB" stroke="#BFA06A" stroke-width="1.1"/>
   <path d="M28 13 C 24 29, 22 44, 20 55 M36 13 C 40 29, 42 44, 44 55 M32 13 V 53" fill="none" stroke="#EADCD3" stroke-width=".8"/>
   <path d="M7 58 Q 10 61 13 57.5 Q 16 60.5 19 56.6 Q 22 59.6 25 56 Q 28 59 32 55.8 Q 36 59 39 56 Q 42 59.6 45 56.6 Q 48 60.5 51 57.5 Q 54 61 57 58" fill="none" stroke="#C99C91" stroke-width=".9"/>
   <rect x="22" y="7" width="20" height="4" rx="2" fill="#fff" stroke="#BFA06A" stroke-width="1"/>
   <g fill="url(#pv)" stroke="#D8C7B6" stroke-width=".4"><circle cx="26" cy="9" r="1.7"/><circle cx="32" cy="9" r="1.7"/><circle cx="38" cy="9" r="1.7"/></g>
  </svg>`,

  bouquet: `<svg ${NS} viewBox="0 0 64 64">
   <g stroke="#B9B39A" stroke-width="1.1" stroke-linecap="round" fill="none"><path d="M32 36 L27 60"/><path d="M32 36 L32 61"/><path d="M32 36 L37 60"/></g>
   <path d="M11 30 q6 -7 12 -2 q-6 6 -12 2z M53 30 q-6 -7 -12 -2 q6 6 12 2z" fill="#F4F1E8" stroke="#B9B39A" stroke-width=".9"/>
   <g fill="#FBF1EE" stroke="#C99C91" stroke-width="1"><circle cx="20" cy="25" r="8"/><circle cx="44" cy="25" r="8"/><circle cx="26" cy="14" r="8"/><circle cx="38" cy="14" r="8"/></g>
   <circle cx="32" cy="26" r="9.5" fill="#F4E4DE" stroke="#C99C91" stroke-width="1"/>
   <g fill="none" stroke="#C99C91" stroke-width=".8"><path d="M28 26 q4 -6 8 0 q-4 6 -8 0"/><path d="M30 26 q2 -3 4 0"/><path d="M17 25 q3 -4 6 0"/><path d="M41 25 q3 -4 6 0"/><path d="M23 14 q3 -4 6 0"/><path d="M35 14 q3 -4 6 0"/></g>
   <path d="M32 44 C 26 39, 21 41, 23 46 C 25 50, 30 47, 32 44 C 34 47, 39 50, 41 46 C 43 41, 38 39, 32 44 Z" fill="#F4E4DE" stroke="#C99C91" stroke-width=".9"/>
   <path d="M30 46 L 26 54 M34 46 L 38 54" stroke="#C99C91" stroke-width=".9"/>
  </svg>`,

  lipstick: `<svg ${NS} viewBox="0 0 64 64">
   <path d="M25 27 L25 14 Q25 10 29.5 8 L39 4.5 L39 27 Z" fill="#E7BDB3" stroke="#B88378" stroke-width="1"/>
   <rect x="23" y="26" width="18" height="9" rx="1" fill="#fff" stroke="#BFA06A" stroke-width="1"/>
   <rect x="20" y="35" width="24" height="25" rx="2" fill="#FBF6EE" stroke="#BFA06A" stroke-width="1.1"/>
   <path d="M20 41 H44" stroke="#BFA06A" stroke-width=".6"/>
   <path d="M25 44 V56" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  brush: `<svg ${NS} viewBox="0 0 64 64"><g transform="rotate(-38 32 32)">
   <rect x="29" y="32" width="6" height="30" rx="3" fill="#FBF6EE" stroke="#BFA06A" stroke-width="1"/>
   <path d="M28.5 24 L35.5 24 L36.5 33 L27.5 33 Z" fill="#fff" stroke="#BFA06A" stroke-width="1"/>
   <path d="M28.5 24 C 22 14, 25 2, 32 1 C 39 2, 42 14, 35.5 24 Z" fill="#F4E4DE" stroke="#C99C91" stroke-width="1"/>
   <path d="M32 4 C 30.5 10, 30.5 17, 31.5 23" stroke="#C99C91" stroke-width=".7" fill="none"/>
  </g></svg>`,

  perfume: `<svg ${NS} viewBox="0 0 64 64">
   <rect x="26" y="5" width="12" height="9" rx="1.5" fill="#fff" stroke="#BFA06A" stroke-width="1"/>
   <path d="M29 14 H35 V20 H29 Z" fill="#fff" stroke="#BFA06A" stroke-width="1"/>
   <path d="M18 22 Q 32 18 46 22 L 48.5 54 Q 48.5 60 42.5 60 L 21.5 60 Q 15.5 60 15.5 54 Z" fill="#fff" stroke="#BFA06A" stroke-width="1.1"/>
   <path d="M16.6 40 Q 32 36.5 47.4 40 L 48.5 54 Q 48.5 60 42.5 60 L 21.5 60 Q 15.5 60 15.5 54 Z" fill="#F4E4DE"/>
   <path d="M21 27 Q 20 38 21 50" stroke="#F4E4DE" stroke-width="2" stroke-linecap="round" fill="none"/>
   <path d="M32 45 c -4 -5 -9 0 0 7 c 9 -7 4 -12 0 -7z" fill="#fff" stroke="#C99C91" stroke-width=".8"/>
  </svg>`,

  bow: `<svg ${NS} viewBox="0 0 64 40">
   <path d="M32 18 C 22 4, 6 4, 8 16 C 10 26, 24 24, 32 18 Z" fill="#F7E9E4" stroke="#C99C91" stroke-width="1"/>
   <path d="M32 18 C 42 4, 58 4, 56 16 C 54 26, 40 24, 32 18 Z" fill="#F7E9E4" stroke="#C99C91" stroke-width="1"/>
   <path d="M30 20 L 20 38 L 25 35 L 27 39 L 32 21 M34 20 L 44 38 L 39 35 L 37 39 L 32 21" fill="#F7E9E4" stroke="#C99C91" stroke-width="1" stroke-linejoin="round"/>
   <ellipse cx="32" cy="18.5" rx="4" ry="4.5" fill="#EBD3CB" stroke="#C99C91" stroke-width="1"/>
  </svg>`,

  gift: `<svg ${NS} viewBox="0 0 64 64">
   <rect x="12" y="29" width="40" height="29" rx="2" fill="#FBF6EE" stroke="#BFA06A" stroke-width="1.2"/>
   <rect x="9" y="21" width="46" height="9" rx="2" fill="#fff" stroke="#BFA06A" stroke-width="1.2"/>
   <rect x="29" y="21" width="6" height="37" fill="#F4E4DE" stroke="#C99C91" stroke-width="1"/>
   <path d="M32 21 C 24 8, 13 10, 17 17 C 20 22, 28 21.5, 32 21 Z" fill="#F7E9E4" stroke="#C99C91" stroke-width="1"/>
   <path d="M32 21 C 40 8, 51 10, 47 17 C 44 22, 36 21.5, 32 21 Z" fill="#F7E9E4" stroke="#C99C91" stroke-width="1"/>
   <ellipse cx="32" cy="20" rx="3.6" ry="3.2" fill="#EBD3CB" stroke="#C99C91" stroke-width="1"/>
   <path d="M51 7 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z" fill="#BFA06A"/>
  </svg>`,

  spark: `<svg ${NS} viewBox="0 0 64 64"><path d="M32 4 C33.5 26 38 30.5 60 32 C38 33.5 33.5 38 32 60 C30.5 38 26 33.5 4 32 C26 30.5 30.5 26 32 4Z" fill="#CDB282"/></svg>`,

  heart: `<svg ${NS} viewBox="0 0 64 64"><path d="M32 54 C 10 40, 6 27, 11 18 C 16 10, 27 11, 32 19 C 37 11, 48 10, 53 18 C 58 27, 54 40, 32 54Z" fill="#F7E9E4" stroke="#C99C91" stroke-width="1.2"/></svg>`,

  wa: `<svg ${NS} viewBox="0 0 24 24"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M16.6 14.2c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.7.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.2-2.8c-.2-.4.2-.4.6-1.2.1-.2 0-.3 0-.4l-.7-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.5 3.9 1.7.7 2.3.7 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3z" fill="currentColor"/></svg>`,

  ig: `<svg ${NS} viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor"/></svg>`,
};

export const icon = (name) => ICONS[name] || '';

// הופך אייקון לתמונה (לציור על canvas)
export function iconImage(name, size = 256) {
  const svg = ICONS[name].replace('<svg ', `<svg width="${size}" height="${size}" `);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
