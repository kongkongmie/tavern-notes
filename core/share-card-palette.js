// Curated pairs: a background and the ink that belongs to it. Custom colours get a derived ink.
const PAIRS = Object.freeze([
    ['#f3ecdc', '#463a2a'], ['#ffffff', '#2a2a2a'], ['#f4e3df', '#5c3a38'], ['#e2e9df', '#2f4236'],
    ['#dfe7ee', '#2b3c4c'], ['#e8e2ee', '#43394f'], ['#1d1e1f', '#e4dbc6'], ['#28282d', '#d8d0bf'],
    ['#1c2340', '#dde2ec'], ['#20382d', '#dfe5d2'], ['#3c2529', '#ecd9cd'], ['#4a3b2c', '#efe2c9'],
]);

export const DEFAULT_SHARE_CARD_BACKGROUND = PAIRS[0][0];
export const SHARE_CARD_BACKGROUNDS = Object.freeze(PAIRS.map(([background]) => background));

export function createSharePalette(background, textColor = '') {
    const value = /^#[0-9a-f]{6}$/i.test(background || '') ? background.toLowerCase() : DEFAULT_SHARE_CARD_BACKGROUND;
    const [r, g, b] = [1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16));
    const dark = (r * 299 + g * 587 + b * 114) / 1000 < 140;
    const paired = PAIRS.find(([color]) => color === value)?.[1];
    return { background: value, ink: textColor || paired || (dark ? '#e9e3d6' : '#33302b'), dark };
}
