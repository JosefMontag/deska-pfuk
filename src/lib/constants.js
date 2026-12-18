export const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Brygada+1918:wght@400&family=Cormorant+Garamond:wght@400&family=Crimson+Pro:wght@200;300&family=IBM+Plex+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,300&family=Petrona:wght@200..600&family=Spectral:wght@200;300&display=swap&subset=latin-ext';

export const FONTS = [
  { id: 'Petrona-245', label: 'Petrona (245)', family: '"Petrona", serif', weight: '245', note: 'nejbližší tvar i rovné R' },
  { id: 'Brygada-400', label: 'Brygada 1918', family: '"Brygada 1918", serif', weight: '400', note: 'nejpřesnější šířka písmen' },
  { id: 'Spectral-300', label: 'Spectral (300)', family: '"Spectral", serif', weight: '300', note: 'jemný tiskový řez' },
  { id: 'CrimsonPro-200', label: 'Crimson Pro (200)', family: '"Crimson Pro", serif', weight: '200', note: 'tenký s rovným R' },
  { id: 'Newsreader-300', label: 'Newsreader (300)', family: '"Newsreader", serif', weight: '300', note: 'čistá antikva' },
  { id: 'Cormorant-400', label: 'Cormorant Garamond', family: '"Cormorant Garamond", serif', weight: '400', note: 'užší s vyšším kontrastem' }
];

export const REACTIONS = [
  { id: 'like', label: 'Líbí' },
  { id: 'funny', label: 'Vtipné' },
  { id: 'wall', label: 'Vytesat' },
  { id: 'neoliberal', label: 'Neoliberální' },
  { id: 'academic', label: 'Akademické' }
];

export const STONE_SWATCHES = [
  { hex: '#222426', label: 'Černý mramor' },
  { hex: '#d6d0c4', label: 'Světlý kámen' },
  { hex: '#233b30', label: 'Tmavě zelená' },
  { hex: '#4a2228', label: 'Bordó' }
];

export const TEXT_SWATCHES = [
  { hex: '#edcf87', label: 'Původní zlato' },
  { hex: '#d2d6dc', label: 'Stříbro' },
  { hex: '#f0f0ec', label: 'Bílá' },
  { hex: '#1d1d1b', label: 'Černá' }
];

export const ORIG_GOLD_HEX = '#edcf87';

export const ORIG_GOLD_STOPS = [
  [0.00, [102, 82, 42]],
  [0.15, [175, 148, 86]],
  [0.35, [216, 185, 114]],
  [0.55, [238, 209, 137]],
  [0.78, [253, 236, 162]],
  [0.92, [255, 250, 186]],
  [1.00, [255, 255, 214]]
];

export const BASE_GRANITE_L0 = 0.3605;

export const LIMITS = {
  maxText: 160,
  maxNote: 650,
  maxAuthor: 48,
  maxReportReason: 300
};

export const PRESETS = {
  original: "LA PROPRIÉTÉ,\nC'EST LE VOL!",
  proposal: "LA PROPRIÉTÉ,\nJE LIDSKÝ PRÁVO VOLE!",
  clear: ''
};

export const DEFAULT_CONFIG = {
  text: PRESETS.proposal,
  font_id: 'Petrona-245',
  scale: 1.0,
  tracking: 0.065,
  per_line_fit: true,
  uppercase: true,
  stone_color: null,
  text_color: ORIG_GOLD_HEX
};
