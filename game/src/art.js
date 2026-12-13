// All artwork is inline SVG drawn in code — no image files, no network.
// Card art: a dusk gradient, stars, and a gold line-motif per card.
// Sprites: layered silhouettes with glowing eyes for the hero and each enemy.

const PALS = [
  ['#3b1d5e', '#7a2c4f', '#ff9a3c'], ['#12294d', '#1d5e63', '#4fd8c4'],
  ['#4d1226', '#8a2c3a', '#ffb84d'], ['#1d3a1e', '#3f6e35', '#c9f36d'],
  ['#2c1a4d', '#5d3a8a', '#b388ff'], ['#4d2c12', '#8a5a1f', '#ffcf6e'],
];
function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; }

// Gold line motifs, drawn in a 120x84 box. Stroke style applied by caller group.
const MOTIFS = {
  blade: '<path d="M38 70 L82 18 l6-6 -2 10 L48 72 z"/><path d="M34 62 l10 10 M30 76 l8-8"/>',
  shield: '<path d="M60 12 l26 8 v22 c0 16-12 26-26 32 c-14-6-26-16-26-32 V20 z"/><path d="M60 22 v40 M44 34 h32"/>',
  boot: '<path d="M42 14 v34 l30 12 v10 H42 z"/><path d="M42 70 h44"/>',
  fangs: '<path d="M34 16 q6 34 16 44 q2-26-2-44 z M86 16 q-6 34-16 44 q-2-26 2-44 z"/>',
  whip: '<path d="M26 74 C60 74 52 30 84 22 q14-3 12 10 q-2 10-14 6"/><path d="M26 74 l-6 4"/>',
  ram: '<circle cx="60" cy="44" r="24"/><path d="M44 30 q-16-14-24 2 M76 30 q16-14 24 2 M52 70 l-4 8 M68 70 l4 8"/>',
  flame: '<path d="M60 8 c10 16 22 24 22 40 a22 22 0 1 1-44 0 c0-16 12-24 22-40z"/><path d="M60 40 c5 7 9 10 9 16 a9 9 0 1 1-18 0 c0-6 4-9 9-16z"/>',
  dart: '<path d="M24 66 L84 22"/><path d="M84 22 l-18 2 M84 22 l-4 16 M30 58 l-8 12 14-4"/>',
  quill: '<path d="M84 10 C50 16 32 40 30 72 l-4 8 8-4 C62 70 82 46 84 10z"/><path d="M80 16 C62 34 46 52 34 70"/>',
  seam: '<path d="M28 14 v56 M92 14 v56"/><path d="M28 24 l64 10 M92 44 L28 54 M28 66 l64-6" stroke-dasharray="5 5"/>',
  wall: '<path d="M22 74 V30 h76 v44 z M22 45 h76 M22 60 h76 M44 30 v15 M76 30 v15 M60 45 v15 M44 60 v14 M76 60 v14"/>',
  map: '<path d="M24 22 l24-8 24 8 24-8 v48 l-24 8-24-8-24 8 z M48 14 v48 M72 22 v48"/><circle cx="84" cy="34" r="5"/><path d="M32 52 q14-16 30-8"/>',
  lamp: '<path d="M48 22 h24 M52 22 v8 M68 22 v8 M46 74 h28 M50 30 h20 l4 34 H46 z"/><circle cx="60" cy="50" r="8"/>',
  vial: '<path d="M52 12 h16 M56 12 v18 l-14 26 a10 10 0 0 0 9 15 h18 a10 10 0 0 0 9-15 L64 30 V12"/><path d="M46 52 h28"/>',
  wind: '<path d="M20 34 h52 a10 10 0 1 0-10-14 M14 50 h66 a10 10 0 1 1-10 14 M26 66 h34"/>',
  page: '<path d="M38 12 h36 l10 12 v48 H38 z M74 12 v12 h10"/><path d="M48 36 h26 M48 48 h26 M48 60 h16"/>',
  atlas: '<path d="M60 20 c-10-7-24-8-36-4 v52 c12-4 26-3 36 4 c10-7 24-8 36-4 V16 c-12-4-26-3-36 4z M60 20 v52"/><path d="M34 34 q12-3 20 2 M66 36 q8-5 20-2"/>',
  rain: '<path d="M38 40 a16 14 0 1 1 6-26 a18 15 0 0 1 34 4 a14 12 0 0 1-2 22 z"/><path d="M42 54 l-5 14 M62 54 l-5 14 M82 54 l-5 14"/>',
  sparks: '<path d="M60 12 v18 M60 54 v18 M24 42 h18 M78 42 h18 M34 18 l12 12 M74 54 l12 12 M86 18 L74 30 M46 54 L34 66"/><circle cx="60" cy="42" r="7"/>',
  scythe: '<path d="M34 78 C44 50 44 30 40 12"/><path d="M40 12 C64 6 88 16 96 36 C76 26 56 24 40 30"/>',
  bulwark: '<path d="M26 74 V26 l12-8 10 8 12-10 12 10 10-8 12 8 v48 z"/><path d="M52 74 V50 a8 8 0 0 1 16 0 v24"/>',
  stoke: '<path d="M30 74 L78 30 M78 30 l10-12 M70 22 l14 14"/><path d="M44 60 q-8-14 4-24 q2 10 10 12 q-2-12 8-18 q10 16 2 30 q-12 10-24 0z"/>',
  breath: '<circle cx="60" cy="44" r="26"/><path d="M60 30 a14 14 0 1 1-14 14 M60 58 a14 14 0 1 0 14-14"/>',
  ash: '<path d="M34 72 q26-10 52 0 M44 72 q4-22 16-30 q12 8 16 30"/><path d="M38 34 l4 4 M82 28 l4 4 M60 16 v6"/>',
  mirror: '<ellipse cx="60" cy="40" rx="24" ry="30"/><path d="M60 70 v8 M46 80 h28"/><path d="M50 30 q10-8 20 0"/>',
  horn: '<path d="M28 58 C50 58 78 44 92 18 l6 6 C86 56 58 72 30 70 z"/><path d="M28 58 v12"/>',
  bloodink: '<path d="M60 10 c12 18 20 28 20 40 a20 20 0 1 1-40 0 c0-12 8-22 20-40z"/><path d="M50 56 a10 10 0 0 0 10 10"/>',
  heart: '<path d="M60 74 C30 52 24 34 34 22 c8-9 22-6 26 4 c4-10 18-13 26-4 c10 12 4 30-26 52z"/><path d="M60 34 c4 6 8 9 8 14 a8 8 0 1 1-16 0 c0-5 4-8 8-14z"/>',
  script: '<path d="M34 12 h52 v60 H34 z"/><path d="M44 28 q8-6 16 0 t16 0 M44 42 q8-6 16 0 t16 0 M44 56 q8-6 16 0"/>',
  margin: '<path d="M30 12 h60 v60 H30 z M44 12 v60"/><path d="M54 30 h26 M54 44 h26 M54 58 h16"/>',
  comet: '<circle cx="82" cy="56" r="13"/><path d="M74 46 L30 16 M82 42 L44 10 M70 54 L24 34"/>',
  mark: '<circle cx="60" cy="42" r="26"/><circle cx="60" cy="42" r="12"/><path d="M60 6 v16 M60 62 v16 M24 42 h16 M80 42 h16"/>',
  cuts: '<path d="M26 18 L58 66 M48 12 L80 60 M70 12 L96 50 M22 44 L44 76 M84 30 L102 58"/>',
  phoenix: '<path d="M60 76 C44 62 40 44 50 30 q-14 0-22-12 q16-2 26 8 q-2-14 6-22 q8 8 6 22 q10-10 26-8 q-8 12-22 12 q10 14-6 28 q-2 10-4 18z"/>',
  design: '<circle cx="60" cy="42" r="28"/><path d="M60 14 v56 M32 42 h56 M40 22 l40 40 M80 22 L40 62"/><circle cx="60" cy="42" r="9"/>',
  titan: '<path d="M38 78 V40 a22 22 0 0 1 44 0 v38"/><path d="M38 54 h44 M50 40 v14 M70 40 v14 M48 24 q12-8 24 0"/>',
  eternal: '<path d="M60 6 c14 20 26 30 26 46 a26 26 0 1 1-52 0 c0-16 12-26 26-46z"/><path d="M60 34 c6 9 11 13 11 20 a11 11 0 1 1-22 0 c0-7 5-11 11-20z"/><path d="M34 80 h52"/>',
  eye: '<path d="M14 42 q24-26 46-26 t46 26 q-24 26-46 26 t-46-26z"/><circle cx="60" cy="42" r="13"/><circle cx="60" cy="42" r="5"/>',
  fountain: '<path d="M60 12 v34 M44 30 q16-12 32 0 M30 74 h60 M40 74 l6-22 h28 l6 22"/><path d="M48 52 q-6 8 0 12 M72 52 q6 8 0 12"/>',
  shrine: '<path d="M24 30 L60 12 l36 18 M32 30 v36 M88 30 v36 M48 66 V42 h24 v24 M20 74 h80"/>',
  dice: '<rect x="26" y="26" width="42" height="42" rx="8"/><circle cx="40" cy="40" r="4"/><circle cx="54" cy="54" r="4"/><circle cx="54" cy="40" r="4"/><circle cx="40" cy="54" r="4"/><rect x="62" y="12" width="34" height="34" rx="7"/><circle cx="79" cy="29" r="4"/>',
  library: '<path d="M30 74 V18 M30 18 h14 v56 M50 74 V24 h13 v50 M70 74 l8-52 13 3-8 49"/>',
  forge: '<path d="M28 40 h44 l20-10-6 18 H66 l-6 10 h14 v12 H44 v-12 h12 l-6-10 z"/><path d="M40 82 h44"/>',
};

export function cardArt(key) {
  const [c1, c2, glow] = PALS[hash(key) % PALS.length];
  const id = 'g' + hash(key).toString(36);
  let stars = '';
  let s = hash(key + 'stars');
  for (let i = 0; i < 16; i++) {
    s = (s * 1103515245 + 12345) >>> 0;
    stars += `<circle cx="${(s % 116) + 2}" cy="${((s >>> 8) % 60) + 2}" r="${((s >>> 16) % 2) + 0.7}" fill="#ffe9c4" opacity="${0.35 + ((s >>> 20) % 50) / 100}"/>`;
  }
  return `<svg viewBox="0 0 120 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/>
    </linearGradient>
    <radialGradient id="${id}r" cx=".5" cy=".45" r=".55">
      <stop offset="0" stop-color="${glow}" stop-opacity=".5"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient></defs>
    <rect width="120" height="84" fill="url(#${id})"/>${stars}
    <circle cx="60" cy="42" r="40" fill="url(#${id}r)"/>
    <path d="M0 84 L26 58 L48 72 L74 52 L96 68 L120 56 L120 84 Z" fill="rgba(10,6,18,.45)"/>
    <g fill="none" stroke="#ffe3ae" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
       style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))">${MOTIFS[key] || MOTIFS.flame}</g>
  </svg>`;
}

// ---- sprites (viewBox 0 0 200 210) ----
const eyes = (x1, x2, y, c = '#ffd166', r = 4.5) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${c}"/>
   <circle cx="${x1}" cy="${y}" r="${r * 2.1}" fill="${c}" opacity=".22"/><circle cx="${x2}" cy="${y}" r="${r * 2.1}" fill="${c}" opacity=".22"/>`;

const SPRITES = {
  hero: `<path d="M100 196 L58 196 L70 96 Q100 78 130 96 L142 196 Z" fill="#2e4a6e"/>
    <path d="M100 196 L58 196 L70 96 Q86 86 100 84 Z" fill="#3d628f"/>
    <path d="M70 120 L44 168 l14 6 L82 132 Z" fill="#27425f"/><path d="M130 120 L156 158 l-12 8 L118 132 Z" fill="#27425f"/>
    <circle cx="100" cy="66" r="26" fill="#e8b98a"/>
    <path d="M64 58 Q100 30 136 58 L142 66 Q100 50 58 66 Z" fill="#5d3a1f"/>
    <path d="M78 52 Q82 24 100 22 Q118 24 122 52 Q100 42 78 52Z" fill="#7a4a26"/>
    <path d="M84 44 h32 l3 9 H81Z" fill="#ff9a3c"/>
    ${eyes(91, 109, 68, '#3a2410', 3.2)}
    <path d="M92 80 q8 5 16 0" stroke="#8a5a34" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M78 108 h44 l-4 34 H82Z" fill="#8a2c3a"/><path d="M100 108 v34" stroke="#ffcf6e" stroke-width="3"/>
    <path d="M86 118 q7-3 12 1 M102 119 q6-4 12-1" stroke="#ffe3ae" stroke-width="2.4" fill="none"/>
    <g><rect x="140" y="150" width="26" height="34" rx="5" fill="#3a2a16" stroke="#ffcf6e" stroke-width="2.5"/>
    <circle cx="153" cy="167" r="9" fill="#ffb84d"/><circle cx="153" cy="167" r="17" fill="#ff9a3c" opacity=".3"/>
    <path d="M146 150 q7-10 14 0" stroke="#ffcf6e" stroke-width="3" fill="none"/></g>
    <path d="M58 196 h84 l6 8 H52Z" fill="#1c2f47"/>`,
  imp: `<path d="M100 60 q-44 6-40 62 q3 46 40 66 q37-20 40-66 q4-56-40-62z" fill="#33254f"/>
    <path d="M66 66 L40 26 l34 22z M134 66 L160 26 l-34 22z" fill="#241838"/>
    <path d="M62 130 q-30 10-34 38 l16 4 q6-20 24-28z M138 130 q30 10 34 38 l-16 4 q-6-20-24-28z" fill="#2a1e42"/>
    ${eyes(84, 116, 104, '#a7f36d', 6)}
    <path d="M78 138 q22 14 44 0 l-8 16-7-10-7 12-7-12-7 10z" fill="#f3e9d2"/>
    <path d="M100 60 q4-22 20-30" stroke="#a7f36d" stroke-width="4" fill="none"/><circle cx="122" cy="28" r="6" fill="#a7f36d"/>`,
  moth: `<ellipse cx="52" cy="96" rx="48" ry="30" fill="#c9b995" transform="rotate(-24 52 96)"/>
    <ellipse cx="148" cy="96" rx="48" ry="30" fill="#c9b995" transform="rotate(24 148 96)"/>
    <ellipse cx="60" cy="140" rx="36" ry="20" fill="#a68f66" transform="rotate(20 60 140)"/>
    <ellipse cx="140" cy="140" rx="36" ry="20" fill="#a68f66" transform="rotate(-20 140 140)"/>
    <circle cx="48" cy="88" r="10" fill="#8a6f45"/><circle cx="152" cy="88" r="10" fill="#8a6f45"/>
    <ellipse cx="100" cy="122" rx="24" ry="58" fill="#6e5636"/>
    <path d="M84 96 h32 M82 122 h36 M84 148 h32" stroke="#4d3a22" stroke-width="5"/>
    <circle cx="100" cy="58" r="20" fill="#7d6540"/>
    <path d="M88 42 q-18-26-36-28 M112 42 q18-26 36-28" stroke="#a68f66" stroke-width="4" fill="none"/>
    ${eyes(92, 108, 58, '#ffb84d', 5)}`,
  wraith: `<path d="M100 30 q42 0 44 52 l6 108-22-18-14 22-14-20-14 20-14-22-22 18 6-108 q2-52 44-52z" fill="#d8d2e8" opacity=".92"/>
    <path d="M100 30 q42 0 44 52 l2 40 q-46 16-92 0 l2-40 q2-52 44-52z" fill="#efeaf8"/>
    ${eyes(84, 116, 84, '#5d3a8a', 6)}
    <ellipse cx="100" cy="118" rx="10" ry="16" fill="#3a2660"/>
    <path d="M60 140 q40 14 80 0" stroke="#b3a6d8" stroke-width="4" fill="none"/>`,
  golem: `<path d="M62 196 L58 96 q0-30 20-38 l4-30 h36 l4 30 q20 8 20 38 l-4 100z" fill="#e8dcc0"/>
    <path d="M62 196 L58 96 q0-30 20-38 l2-16 q26 30 22 154z" fill="#f5ecd4"/>
    <path d="M58 110 q-30 6-34 44 l20 8 q6-28 18-36z M142 110 q30 6 34 44 l-20 8 q-6-28-18-36z" fill="#dccdaa"/>
    <path d="M100 28 q10-16 4-26 q14 8 12 24 q-2 12-16 2z" fill="#ffb84d"/>
    <circle cx="100" cy="18" r="20" fill="#ff9a3c" opacity=".3"/>
    ${eyes(86, 114, 78, '#ff6b35', 5)}
    <path d="M82 100 q18 8 36 0" stroke="#a68f66" stroke-width="4" fill="none"/>
    <path d="M74 140 q10 18 4 34 M126 140 q-10 18-4 34" stroke="#c9b995" stroke-width="6" fill="none"/>`,
  archer: `<path d="M100 196 L64 196 L76 104 q24-14 48 0 l12 92z" fill="#274d3a"/>
    <circle cx="100" cy="70" r="25" fill="#cfe3d8"/>
    <path d="M72 62 q28-34 56 0 l4 18 q-32-16-64 0z" fill="#1d3a2c"/>
    ${eyes(91, 109, 72, '#4fd8c4', 3.6)}
    <path d="M146 40 q34 62 0 124" stroke="#8a5a34" stroke-width="6" fill="none"/>
    <path d="M146 40 L146 164 M146 102 L104 102" stroke="#f3e9d2" stroke-width="2.6"/>
    <path d="M104 102 l16-6 v12z" fill="#ffcf6e"/>
    <path d="M76 116 L122 102 l4 12-46 16z" fill="#1d3a2c"/>
    <path d="M64 84 l-14-30 M76 80 L66 44 M88 78 L84 42" stroke="#f3e9d2" stroke-width="4"/><path d="M50 54 l-4-12 12 6z M66 44 l0-14 10 10z M84 42 l4-14 8 12z" fill="#4fd8c4"/>`,
  scribe: `<path d="M100 196 L60 196 L72 100 q28-16 56 0 l12 96z" fill="#3a4d1e"/>
    <circle cx="100" cy="68" r="25" fill="#d8e6b8"/>
    <path d="M74 58 q26-26 52 0 l2 14 q-28-12-56 0z" fill="#2c3d16"/>
    ${eyes(91, 109, 70, '#a7f36d', 3.6)}
    <path d="M70 122 h60 l-6 40 H76z" fill="#f0e8ce"/><path d="M100 122 v40" stroke="#a7f36d" stroke-width="3"/>
    <path d="M78 134 h16 M78 146 h16 M106 134 h16 M106 146 h16" stroke="#5da33a" stroke-width="3"/>
    <path d="M140 150 q18-30 8-58 q-20 16-22 44z" fill="#a7f36d"/><path d="M138 146 q4-26 10-44" stroke="#3a4d1e" stroke-width="3" fill="none"/>`,
  beetle: `<ellipse cx="100" cy="128" rx="62" ry="56" fill="#2c3e63"/>
    <path d="M100 74 v108 M52 96 q48 22 96 0 M46 140 q54 24 108 0" stroke="#4fd8c4" stroke-width="3" fill="none" opacity=".7"/>
    <path d="M64 104 q14-8 24 2 M112 106 q10-10 24-2" stroke="#ffcf6e" stroke-width="3" fill="none"/>
    <circle cx="100" cy="62" r="26" fill="#223354"/>
    <path d="M100 40 q0-26 22-34 M100 40 q0-26-22-34" stroke="#223354" stroke-width="7" fill="none"/>
    <path d="M122 6 l14-2-8 12z M78 6 l-14-2 8 12z" fill="#ffcf6e"/>
    ${eyes(90, 110, 62, '#4fd8c4', 4.5)}
    <path d="M44 150 l-24 30 M156 150 l24 30 M52 176 l-16 24 M148 176 l16 24" stroke="#223354" stroke-width="9" stroke-linecap="round"/>`,
  knight: `<path d="M100 196 L62 196 L70 104 q30-16 60 0 l8 92z" fill="#7d8aa5"/>
    <path d="M100 196 L62 196 L70 104 q14-8 30-9z" fill="#9fb0c9"/>
    <path d="M74 84 V44 q26-16 52 0 v40 q-26 12-52 0z" fill="#aebdd4"/>
    <path d="M80 62 h40 M100 36 v44" stroke="#33415c" stroke-width="6"/>
    ${eyes(90, 110, 52, '#9cc4ff', 3.4)}
    <path d="M100 28 q4-20 24-24 q-4 18-24 24z" fill="#ff5d6e"/>
    <path d="M138 104 l30 10-6 62 q-16 10-30 2z" fill="#8fa3c0" stroke="#dbe6f5" stroke-width="3"/>
    <path d="M152 116 l-4 44 M140 132 h24" stroke="#dbe6f5" stroke-width="3"/>
    <path d="M64 112 L30 66 l10-8 34 40z" fill="#dbe6f5"/><path d="M28 58 l14-14 6 16z" fill="#ffcf6e"/>`,
  binder: `<path d="M100 196 L58 196 L72 98 q28-16 56 0 l14 98z" fill="#3d2660"/>
    <circle cx="100" cy="66" r="25" fill="#e2d4f5"/>
    <path d="M70 58 q30-36 60 0 l6 22 q-36-18-72 0z" fill="#2c1a4d"/>
    ${eyes(91, 109, 68, '#b388ff', 3.8)}
    <path d="M150 176 L138 66" stroke="#5d3a1f" stroke-width="7" stroke-linecap="round"/>
    <circle cx="136" cy="52" r="17" fill="#b388ff"/><circle cx="136" cy="52" r="28" fill="#b388ff" opacity=".25"/>
    <path d="M128 44 l10 10-12 4 14 10" stroke="#ffe3ae" stroke-width="3.4" fill="none"/>
    <path d="M76 124 h48 l-4 32 H80z" fill="#241638" stroke="#b388ff" stroke-width="2.5"/>
    <path d="M86 140 l8-8 6 8 8-10 6 10" stroke="#ffd166" stroke-width="3" fill="none"/>`,
  hollow: `<path d="M100 196 L56 196 L68 92 q32-20 64 0 l12 104z" fill="#241c33"/>
    <circle cx="100" cy="62" r="28" fill="#171126"/>
    <path d="M66 54 q34-30 68 0 l4 16 q-38-16-76 0z" fill="#100b1c"/>
    ${eyes(89, 111, 64, '#f3e9d2', 4)}
    <path d="M64 118 q36-14 72 0 l-4 44 q-32-12-64 0z" fill="#0f0a1a" stroke="#8a6fc0" stroke-width="2.5"/>
    <path d="M76 128 q12 8 24 2 q12 6 24-2 M76 144 q12 8 24 2 q12 6 24-2" stroke="#5d4a8a" stroke-width="3" fill="none"/>
    <path d="M60 110 q-26 22-28 52 l18 4 q4-26 20-40z M140 110 q26 22 28 52 l-18 4 q-4-26-20-40z" fill="#1c1529"/>`,
  sentinel: `<path d="M100 198 L56 198 L64 96 q36-20 72 0 l8 102z" fill="#8a6a1f"/>
    <path d="M100 198 L56 198 L64 96 q16-10 36-11z" fill="#b8912e"/>
    <path d="M72 82 V40 q28-18 56 0 v42 q-28 14-56 0z" fill="#c9a13a"/>
    <path d="M78 60 h44 M100 34 v48" stroke="#4d3808" stroke-width="6"/>
    ${eyes(90, 110, 50, '#ffe3ae', 3.6)}
    <circle cx="100" cy="126" r="17" fill="#ffcf6e" stroke="#fff0d0" stroke-width="3"/>
    <path d="M100 116 v20 M90 126 h20" stroke="#8a6a1f" stroke-width="4"/>
    <path d="M152 198 V60" stroke="#6e5636" stroke-width="7"/><path d="M152 34 l16 26-16 8-16-8z" fill="#dbe6f5"/>
    <path d="M48 110 l-22 66 18 6 16-56z" fill="#7a5c1a"/>`,
  witch: `<path d="M100 196 L60 196 L74 100 q26-14 52 0 l14 96z" fill="#5e1d33"/>
    <circle cx="100" cy="70" r="24" fill="#f0c8b0"/>
    <path d="M58 60 Q100 34 142 60 L148 70 Q100 52 52 70Z" fill="#2c1020"/>
    <path d="M80 52 Q84 14 108 6 Q104 34 120 52 Q100 42 80 52Z" fill="#3d1630"/>
    ${eyes(91, 109, 72, '#ff9a3c', 3.6)}
    <path d="M92 84 q8 5 16 0" stroke="#a34a5e" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="46" cy="128" r="15" fill="#ff9a3c"/><circle cx="46" cy="128" r="26" fill="#ff9a3c" opacity=".25"/>
    <circle cx="154" cy="128" r="15" fill="#4fd8c4"/><circle cx="154" cy="128" r="26" fill="#4fd8c4" opacity=".25"/>
    <path d="M46 116 q6 8 0 16 q-6-8 0-16 M154 116 q6 8 0 16 q-6-8 0-16" fill="#ffe3ae"/>`,
  unwritten: `<path d="M100 200 L44 200 L58 84 q42-26 84 0 l14 116z" fill="#191024"/>
    <path d="M100 200 L44 200 L58 84 q20-13 42-14z" fill="#251838"/>
    <path d="M64 76 q36-40 72 0 l6 30 q-42-20-84 0z" fill="#0f0a1a"/>
    <ellipse cx="100" cy="88" rx="27" ry="32" fill="#efe8d8"/>
    ${eyes(90, 110, 84, '#120b1e', 4.2)}
    <path d="M84 112 q16-8 32 0" stroke="#120b1e" stroke-width="4" fill="none"/>
    <path d="M62 150 q38-16 76 0 l-4 40 q-34-13-68 0z" fill="#efe8d8"/>
    <path d="M74 160 h52 M74 174 h40" stroke="#b3a68a" stroke-width="4"/>
    <path d="M52 120 q-30 26-34 62 l20 4 q6-32 26-48z M148 120 q30 26 34 62 l-20 4 q-6-32-26-48z" fill="#140d22"/>
    <circle cx="100" cy="36" r="9" fill="#ff5d5d"/><circle cx="100" cy="36" r="19" fill="#ff5d5d" opacity=".25"/>`,
};

export function sprite(art, size = 190) {
  return `<svg class="sprite" width="${size}" height="${Math.round(size * 1.05)}" viewBox="0 0 200 210" aria-hidden="true">${SPRITES[art] || SPRITES.imp}</svg>`;
}

export function titleArt() {
  return `<svg width="520" height="150" viewBox="0 0 520 150" aria-hidden="true">
    <defs><linearGradient id="tt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3d2660"/><stop offset="1" stop-color="#17102a"/></linearGradient></defs>
    <path d="M226 148 L240 44 h40 l14 104z" fill="url(#tt)" stroke="#8a6fc0" stroke-width="2"/>
    <path d="M234 44 L260 12 L286 44z" fill="#241638" stroke="#8a6fc0" stroke-width="2"/>
    <circle cx="260" cy="30" r="6" fill="#ffb84d"/><circle cx="260" cy="30" r="14" fill="#ff9a3c" opacity=".3"/>
    ${[62, 92, 122].map((y) => `<rect x="250" y="${y}" width="20" height="16" rx="7" fill="#ffd166" opacity=".9"/>`).join('')}
    <path d="M120 148 L168 92 L196 148z M324 148 L356 100 L402 148z" fill="#1e1433"/>
    <path d="M40 148 q60-26 120-8 M360 140 q70-20 120 8" stroke="#4fd8c4" stroke-width="2.5" fill="none" opacity=".55"/>
    ${[70, 130, 400, 460, 180, 345].map((x, i) => `<circle cx="${x}" cy="${26 + (i % 3) * 22}" r="2.2" fill="#ffe9c4" opacity=".8"/>`).join('')}
    <path d="M96 66 q10-14 24-6 M404 56 q12-12 24-4" stroke="#c9b995" stroke-width="2.5" fill="none"/>
  </svg>`;
}
