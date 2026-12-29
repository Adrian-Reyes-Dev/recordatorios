// Original artwork as inline SVG strings: Glup the cat, drinks, effects and icons.
const INK = '#2d2350';
const line = w => `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const svg = (box, cls, body) => `<svg viewBox="${box}" class="${cls}" aria-hidden="true">${body}</svg>`;

const limb = (d, color, w) => `<path d="${d}" fill="none" ${line(w + 9)}/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---------- Drinks (100 x 120) ----------

const face = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx="-12" rx="3.8" ry="5" fill="${INK}"/><ellipse cx="12" rx="3.8" ry="5" fill="${INK}"/>
  <path d="M-5 5q5 6 10 0" fill="none" ${line(3)}/><g fill="#ff8fab" opacity=".75"><ellipse cx="-21" cy="8" rx="5" ry="3.4"/><ellipse cx="21" cy="8" rx="5" ry="3.4"/></g></g>`;
const shine = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>`;

// Liquid that sways inside a shape; --level (0 to 1) is how full it is. The clip needs an id: draw one of each per page
const liquid = (id, inside, color, top, bottom) => `<clipPath id="${id}"><path d="${inside}"/></clipPath><g clip-path="url(#${id})"><g class="level" style="--top:${top}px;--depth:${bottom - top}px">
  ${['back', 'front'].map(c => `<path class="wave ${c}" d="M-100 0q25-9 50 0t50 0t50 0t50 0V140H-100Z" fill="${color}"/>`).join('')}</g></g>`;

const DROP = 'M50 6C61 30 87 52 87 79A37 37 0 0 1 13 79C13 52 39 30 50 6Z', CUP = 'M14 14H86L77 104Q76 113 67 113H33Q24 113 23 104Z';
const drop = (fill, inside = '') => `<path d="${DROP}" fill="${fill}"/>${inside}<path d="${DROP}" fill="none" ${line(4.5)}/>${shine('M26 68Q28 58 34 50')}${face(50, 80)}`;
const cup = inside => `<path d="${CUP}" fill="#fff" fill-opacity=".85"/>${inside}<path d="${CUP}" fill="none" ${line(4.5)}/>${shine('M27 52L30 78')}
    <circle cx="82" cy="17" r="14" fill="#a8d84e" ${line(4)}/><circle cx="82" cy="17" r="8.5" fill="#eef9c0"/><path d="M82 9v16M75 13l14 8M89 13l-14 8" stroke="#a8d84e" stroke-width="2"/>${face(50, 76)}`;

const SHAPES = {
  gota: c => drop(c),
  vaso: c => cup(`<path d="M17 42Q34 35 50 42T83 42L76 104Q75 111 67 111H33Q25 111 24 104Z" fill="${c}"/>`),
  taza: c => `<path class="steam" d="M34 24q-6-7 0-14M54 24q-6-7 0-14" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" opacity=".6"/>
    ${limb('M74 56Q92 56 92 70T72 86', '#fff', 6)}<path d="M12 40H76V84Q76 111 52 111H36Q12 111 12 84Z" fill="#fff" ${line(4.5)}/>
    <ellipse cx="44" cy="40" rx="32" ry="10" fill="${c}" ${line(4.5)}/>${face(44, 74)}`,
  lata: c => `<rect x="28" y="6" width="44" height="16" rx="6" fill="#dde3f2" ${line(4.5)}/><rect x="20" y="15" width="60" height="98" rx="12" fill="${c}" ${line(4.5)}/>
    <path d="M22.5 48Q36 40 50 48T77.5 48V88Q64 96 50 88T22.5 88Z" fill="#fff"/>${shine('M31 26V34')}${face(50, 66)}`,
  caja: c => `${limb('M60 24V13L72 9', '#fff', 5)}<path d="M20 40L32 22H68L80 40Z" fill="#fff" ${line(4.5)}/>
    <rect x="20" y="40" width="60" height="73" rx="6" fill="${c}" ${line(4.5)}/><rect x="26" y="54" width="48" height="42" rx="14" fill="#fff"/><g transform="translate(50 72) scale(.86)">${face(0, 0)}</g>`,
};
export const SHAPE_NAMES = { vaso: 'Vaso', taza: 'Taza', lata: 'Lata', caja: 'Cajita' };
const LIVE = { gota: c => drop('#e8f4fd', liquid('drop', DROP, c, 2, 118)), vaso: c => cup(liquid('cup', CUP, c, 32, 116)) };
export const drink = (shape, color, live = false) => svg('0 0 100 120', 'drink', (live && LIVE[shape] || SHAPES[shape])(color));

// ---------- Glup the cat (200 x 170, cut flat at the bottom) ----------
const CREAM = '#ffe8c6', CARAMEL = '#f0a860', COCOA = '#a8705b', PINK = '#ffaea6', TONGUE = '#ff8fa0', WATER = '#7cc4f5';
const stroke = (color, d, w, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${more}/>`;
const catLine = (d, w = 4.5, more) => stroke(INK, d, w, more);
const outlined = (color, d, w = 4.5) => `<path d="${d}" fill="${color}" stroke="${INK}" stroke-width="${w}"/>`;
const flip = shapes => `<g transform="matrix(-1 0 0 1 200 0)">${shapes}</g>`;
// Merged shapes: everything once in ink with a thick stroke, then again in its own color, so no inner line is left
const merged = draw => `<g stroke="${INK}" stroke-width="9">${draw(() => INK, 9)}</g>${draw(color => color, 0)}`;

// Head: both ears are the same drawing. The caramel patch and its ear make one big drop around the eye
const ear = (side, color, low) => `<g transform="rotate(${low ? -15 : 0} 62 50)"><g class="ear-${side}"><path d="M53 75C44 56 40 33 45 20Q47.6 14.2 53.6 17.6C66 24 79 33 90 48Z" fill="${color}"/>
  <path d="M55 64C50 50 48.5 37 51.5 29Q53 25.4 56.4 27.4C65 32.5 74 39 80 49Z" fill="${PINK}" stroke="none"/></g></g>`;
const LOCK = 'M89 36C89 27 94 20.5 104 18.5C102 23 103 26 107.5 26.5C110.5 26.8 113 25.5 114.5 24C115 29.5 113 33 110 36Z';
const HEAD = 'M100 31C126 31 144 41 150 60C153.5 71 165 74 165 88C165 103 140 112 100 112C60 112 35 103 35 88C35 74 46.5 71 50 60C56 41 74 31 100 31Z';
const skull = low => `${merged(p => `${ear('l', p(CARAMEL), low)}${flip(ear('r', p(COCOA), low))}<path d="${LOCK}${HEAD}" fill="${p(CREAM)}"/>`)}
  <path d="M77.7 34C63 35.5 52.5 45 49.2 57.5L48.4 63.7C45.4 69.1 40.6 72.6 37.6 77.9C45.5 88 56 94.8 68 94.8C81.5 94.8 91 85.5 91 73C91 58.5 84.5 48.5 77.7 34Z" fill="${CARAMEL}"/>
  <path d="M122.3 34C137 35.5 147.5 45 150.8 57.5L151.6 63.7C138 65 127 54 122.3 34Z" fill="${COCOA}"/>
  <g fill="#ff8fab" opacity=".75"><ellipse cx="50" cy="97" rx="8.5" ry="5.4"/><ellipse cx="150" cy="97" rx="8.5" ry="5.4"/></g>`;

const eye = (side, x, lid = '', brow = '') => `<g class="eye ${side}"><g class="open"><ellipse cx="${x}" cy="80.5" rx="11" ry="13" fill="${INK}"/>
  <g class="glint" fill="#fff"><circle cx="${x + 3.6}" cy="${lid ? 79 : 75.4}" r="4.8"/><circle cx="${x - 3.8}" cy="86.8" r="${lid ? 2.7 : 2.3}"/></g>${lid}</g>
  ${catLine(`M${x - 10.5} 85.5Q${x} 71.5 ${x + 10.5} 85.5`, 5, 'class="shut"')}${brow}</g>`;
const lid = color => `<path d="M56 64H82V66.6L56 77.6Z" fill="${color}"/>`, BROW = catLine('M59 65.5Q64.5 60 73.5 59.5', 3.8);
const EYES = eye('l', 69) + eye('r', 131), DROOPY = eye('l', 69, lid(CARAMEL), BROW) + eye('r', 131, flip(lid(CREAM)), flip(BROW));

// Every mouth is drawn, the css shows the one that fits the mood or the action
const JAW = 'M89.5 93Q94.5 97 100 92.4Q105.5 97 110.5 93Q111 107 100 107Q89 107 89.5 93Z';
const MOUTH = `${catLine('M87.8 90.4C88.6 95.4 97.6 98.2 100 92C102.4 98.2 111.4 95.4 112.2 90.4', 4, 'class="lips"')}
  <g class="grin"><path d="${JAW}" fill="#a8335c"/><path d="M92.6 102.4Q100 95.4 107.4 102.4Q105 107 100 107Q95 107 92.6 102.4Z" fill="${TONGUE}"/><path d="M103.4 95.5L106 101.6L108.6 95Z" fill="#fff"/>${catLine(JAW, 4)}</g>
  <path d="M96.4 85.6Q100 84.4 103.6 85.6Q104.2 88 100 90Q95.8 88 96.4 85.6Z" fill="#e2687c" stroke="#e2687c" stroke-width="2.8"/>`;
const LICK = `<g class="lick">${outlined(TONGUE, 'M95.5 94V100.8A6.9 6.9 0 0 0 109.3 100.8V94', 4)}${stroke('#d9506e', 'M102.4 97.8V101.4', 2.6)}</g>`;
const SWEAT = '<g class="sweat">' + outlined('#b5e1ff', 'M161.5 60C165 66.5 169 70 169 75.5A7.5 7.5 0 0 1 154 75.5C154 70 158 66.5 161.5 60Z', 4) + '</g>';

// Tail: its upper half turns on the lower one, so it bends. The rings are dashes, so they follow the curve
const tube = (p, w, d, rings, end) => stroke(p(CARAMEL), d, 15 + w, `stroke-linecap="${w ? 'round' : end}"`) + (w ? '' : stroke(CREAM, d, 15, `stroke-linecap="butt" stroke-dasharray="${rings}"`));
const TAIL = `<g class="tail">${merged((p, w) => `<g class="tail-tip">${tube(p, w, 'M19 142C17 129 23.5 121 18.5 106', '0 4.5 9 9 9 99', 'round')}</g>${tube(p, w, 'M66 164C46 169 23 163 19 142', '20.7 9 9 9 9 99', 'butt')}`)}</g>`;

// Body: the forearms come up from below the frame and the paws cup the drop
const forearm = color => outlined(color, 'M48 200C48 177 53 161 65.5 152.2C69.5 149 72.5 145.6 78 145.4C82 145.2 85 146.6 86 148.8C90 148 93.2 151.4 92 155C95.4 157.2 94.8 162.4 91.4 163.6C90.4 167.4 86.6 169.2 82 168.8C76.5 168.4 73 173 73 184L74 200Z')
  + catLine('M92 155L86.4 156.4M91.4 163.6L86.2 162.8', 3.4);
const torso = glass => `<g class="torso">${outlined(CREAM, 'M64 100C57 122 52 146 51 200H149C148 146 143 122 136 100Z')}
  <path class="collar" d="M64 102L58.5 121Q100 136 141.5 121L136 102Z" style="fill:var(--collar)"/>${catLine('M58.5 121Q100 136 141.5 121', 4.5, 'class="collar"')}
  <g class="hands"><g class="drop">${outlined(WATER, 'M100 129.5C104.3 136.4 110.3 140.6 110.3 147A10.3 10 0 0 1 89.7 147C89.7 140.6 95.7 136.4 100 129.5Z')}${stroke('#fff', 'M98.6 137.6Q95.4 141.4 94.8 145', 2.6)}</g>
  ${forearm(COCOA)}${glass ? '' : flip(forearm(CREAM))}</g></g>`;

// Arm with the glass: it turns on the elbow, below the frame, while the paw and the glass turn back on the wrist
const inGlass = shapes => `<g class="glass">${shapes}</g>`;
const ARM = `<g class="arm">${inGlass(`<g transform="translate(138 96) scale(.58)">${SHAPES.vaso('#7cc4f5')}</g>`)}${merged((p, w) => stroke(p(CREAM), 'M133 190C131 170 138 161 150 158', 17 + w)
  + inGlass(`<path d="M142 157A9.5 9.5 0 0 1 154 147.5A5 5 0 0 1 161 153A5 5 0 0 1 161.5 161A5 5 0 0 1 155 167A9.5 9.5 0 0 1 142 157Z" fill="${p(CREAM)}"/>`))}${inGlass(catLine('M161 153L155.5 154.5M161.5 161L156 160.5', 3.4))}</g>`;

const paw = (x, color) => `<g transform="translate(${x} 0)">${outlined(color, 'M-17 14C-17 0 17 0 17 14V19.5C17 25.5 11 27.5 6 25.2Q0 27.8 -6 25.2C-11 27.5 -17 25.5 -17 19.5Z')}${catLine('M-6 24.5V19M6 24.5V19', 3.5)}</g>`;
export const paws = `<svg viewBox="0 0 200 30" class="paws" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round">${paw(56, COCOA)}${paw(144, CREAM)}</g></svg>`;

// The wink leans to one side and thirst to the other, a little lower so the ears keep their room for the hop
const LEAN = { calm: 'rotate(-2.5 100 112)', wink: 'translate(-1 3) rotate(-4 100 112)', thirsty: 'translate(-1 2.5) rotate(-4 100 112)' };
export function cat({ mood = 'calm', glass = false } = {}) {
  const low = mood === 'thirsty';
  return `<svg viewBox="0 0 200 170" class="cat ${mood}" aria-hidden="true"><g class="all" stroke-linecap="round" stroke-linejoin="round">${TAIL}${torso(glass)}
    <g class="head"><g transform="${LEAN[mood] ?? 'rotate(0)'}">${skull(low)}${low ? DROOPY + LICK : EYES}${MOUTH}${low ? SWEAT : ''}</g></g>${glass ? ARM : ''}</g></svg>`;
}

// Each theme brings its backgrounds and the accent it starts with (Glup's collar wears it)
export const THEMES = {
  lila: { name: 'Lila', accent: 'morado', bg: '#faf6ff', hero: '#d9c8ff' },
  rosa: { name: 'Rosa', accent: 'rosa', bg: '#fff5f9', hero: '#ffcbdf' },
  verde: { name: 'Verde', accent: 'verde', bg: '#f4fbf1', hero: '#c9ecc2' },
  amarillo: { name: 'Amarillo', accent: 'ambar', bg: '#fffaed', hero: '#ffe7a6' },
  azul: { name: 'Azul', accent: 'azul', bg: '#f2f9ff', hero: '#c3e2ff' },
  noche: { name: 'Noche', accent: 'morado', bg: '#171a35', hero: '#363c78', dark: true },
};
export const ACCENTS = { morado: '#7446c7', rosa: '#c2357a', azul: '#2467c4', verde: '#2b7a3d', ambar: '#94600a', tinta: '#3d3560' };

// Stars and bubbles around Glup
const star = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="star" d="M0-10Q1.5-1.5 10 0 1.5 1.5 0 10-1.5 1.5-10 0-1.5-1.5 0-10Z" fill="${c}"/></g>`;
const bubble = (x, y, r) => `<g><g class="float"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".45" stroke="#5fa8e8" stroke-width="2"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 5}" fill="#fff"/></g></g>`;
export const sparkles = svg('0 0 320 180', 'sparkles', star(38, 48, 1, '#8fb8ff') + star(286, 78, .8, '#ffc94d') + star(24, 122, .7, '#ffc94d')
  + star(262, 30, .7, '#ff9dbd') + star(300, 138, 1, '#8fb8ff') + bubble(56, 88, 9) + bubble(40, 160, 6) + bubble(276, 112, 7) + bubble(70, 26, 5));

// Water in front of Glup, where the drawing is cut. The front wave has the color of the page
export const sea = svg('0 0 400 24', 'sea', ['back', 'front'].map(c => `<path class="wave ${c}" d="M-100 ${c === 'back' ? 6 : 16}q25-9 50 0${'t50 0'.repeat(9)}V30H-100Z"/>`).join(''));

// Shapes that fly in the effects
const bit = d => `<svg viewBox="0 0 24 24"><path d="${d}" fill="currentColor"/></svg>`;
export const BITS = {
  heart: bit('M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7-10 13z'), drop: bit('M12 2c3 5 7 8 7 13a7 7 0 0 1-14 0c0-5 4-8 7-13z'),
  star: bit('M12 1Q13.5 10.5 23 12 13.5 13.5 12 23 10.5 13.5 1 12 10.5 10.5 12 1z'),
};

// ---------- Icons (24 x 24) ----------

const CIRCLE = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z';
const ICONS = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', bars: 'M5 20v-8M12 20V5M19 20V9', goal: CIRCLE + 'M8 12l3 3 5-6',
  settings: 'M4 7h8M18 7h2M4 17h2M12 17h8M15 4.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM9 14.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', ruler: 'M3 8h18v8H3zM7 8v3M12 8v4M17 8v3',
  palette: 'M12 3a9 9 0 1 0 0 18c2 0 2-1.5 1.5-2.5-.7-1.5.3-3 2-3H18a3 3 0 0 0 3-3C21 7 17 3 12 3zM7.5 11h.01M11 7.500h.01M15.5 8.500h.01',
  cup: 'M5 4h14l-2 16H7zM6 10h12', download: 'M12 4v11M7 11l5 5 5-5M5 20h14', info: CIRCLE + 'M12 11v5M12 8h.01', clock: CIRCLE + 'M12 7v5l3 2',
  pencil: 'M4 20l1-4L16 5l3 3L8 19z', next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', check: 'M5 12l5 5 9-10', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
};
export const icon = name => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
