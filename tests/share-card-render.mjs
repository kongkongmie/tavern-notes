import assert from 'node:assert/strict';
import { createSharePalette, SHARE_CARD_BACKGROUNDS } from '../core/share-card-palette.js';
import { normalizeSettings } from '../core/settings-model.js';
import { createShareCardFontLoader, presetFont, rangeCovers, selectFontFaces, SHARE_CARD_FONTS, shareFontStack } from '../features/share-card-fonts.js';
import { exportScale } from '../features/share-card-renderer.js';
import { bodySize, chineseDate, SHARE_CARD_LAYOUTS } from '../features/share-card-template.js';

// Every built-in colour pair stays readable (WCAG AA), and a custom background still gets a contrasting ink.
const luminance = hex => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255)
    .map(value => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
for (const color of [...SHARE_CARD_BACKGROUNDS, '#808080', '#123456', '#ffee00']) {
    const { background, ink } = createSharePalette(color);
    const [low, high] = [luminance(background), luminance(ink)].sort((a, b) => a - b);
    assert.ok((high + 0.05) / (low + 0.05) >= (SHARE_CARD_BACKGROUNDS.includes(color) ? 4.5 : 3), color);
}
assert.equal(createSharePalette('#ffffff', '#ff0000').ink, '#ff0000');

// All layouts can be saved, and each visibility switch is stored on its own.
for (const theme of SHARE_CARD_LAYOUTS) assert.equal(normalizeSettings({ shareCard: { theme } }).shareCard.theme, theme);
const visibility = normalizeSettings({ shareCard: { showUser: false } }).shareCard;
assert.deepEqual([visibility.showCharacter, visibility.showUser, visibility.showDate], [true, false, true]);

assert.equal(chineseDate(new Date(2026, 11, 23)), '二〇二六年十二月二十三日');
assert.equal(chineseDate(new Date(2026, 9, 10)), '二〇二六年十月十日');
assert.equal(chineseDate(new Date(2026, 0, 30)), '二〇二六年一月三十日');
// Type size depends on the slider alone, never on how much text there is.
assert.equal(bodySize.length, 0);
assert.equal(bodySize(), 20);
assert.equal(bodySize(1.1), 22);

assert.equal(exportScale(600), 3);
assert.ok(390 * 40000 * exportScale(40000) ** 2 <= 16_000_001);

// Fonts: only the parts that contain the card's characters are downloaded, then embedded.
assert.ok(rangeCovers('U+4e00-4e10, U+30??', ['一'.codePointAt(0)]));
assert.ok(!rangeCovers('U+4e01-4e10', [0x4e00]));
const css = '@font-face{font-family:X;font-weight:400;src:url(./a.woff2) format("woff2"),url(./a.woff);unicode-range:U+4e00}@font-face{font-family:X;src:url(./b.woff2);unicode-range:U+5000}';
assert.deepEqual(selectFontFaces(css, '一', 'https://f.test/x/s.css', 'Card').map(face => [face.family, face.url]), [['"Card"', 'https://f.test/x/a.woff2']]);

globalThis.FileReader ||= class { async readAsDataURL(blob) { this.result = `data:font/woff2;base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`; this.onload(); } };
const requested = [];
const load = createShareCardFontLoader({ baseUrl: 'https://st.test/', fetchImpl: async url => {
    requested.push(url);
    return url.endsWith('.css') ? new Response(css) : new Response('font');
} });
const custom = { fontFamily: '"X"', customCss: '@import url("https://f.test/x/s.css");', text: '一' };
const loaded = await load(custom);
assert.match(loaded.css, /src:url\(data:font\/woff2;base64,/);
assert.deepEqual(requested, ['https://f.test/x/s.css', 'https://f.test/x/a.woff2']);
await load(custom);
assert.equal(requested.length, 2, 'downloads are reused');

const warn = console.warn;
console.warn = () => {};
assert.deepEqual(await createShareCardFontLoader({ fetchImpl: async () => { throw new Error('offline'); } })({ fontFamily: 'system-ui', text: '一' }), { css: '', complete: false });
console.warn = warn;
assert.equal(presetFont('system-ui').id, 'song');
assert.equal(presetFont('"My Font"'), null);
for (const font of SHARE_CARD_FONTS) assert.match(shareFontStack(`"${font.family}"`, '中'), /serif$/);

console.log('share-card render tests passed');
