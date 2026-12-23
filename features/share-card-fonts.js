// Open-source web fonts, split into small files by character range. Only the files a card needs are
// downloaded, and they are embedded as data so the exported picture matches the preview exactly.
const REGISTRY = 'https://registry.npmmirror.com';
const TIMEOUT = 12000;

export const SHARE_CARD_FONTS = Object.freeze([
    { id: 'song', labelKey: 'fontSong', family: 'TN Card Song', stylesheets: [
        `${REGISTRY}/@fontsource/noto-serif-sc/5.3.2/files/400.css`,
        `${REGISTRY}/@fontsource/noto-serif-sc/5.3.2/files/600.css`,
    ] },
    { id: 'kai', labelKey: 'fontKai', family: 'TN Card Kai', stylesheets: [
        `${REGISTRY}/lxgw-wenkai-webfont/1.7.0/files/lxgwwenkai-regular.css`,
    ] },
    { id: 'hei', labelKey: 'fontHei', family: 'TN Card Hei', stylesheets: [] },
]);

const FALLBACKS = {
    'TN Card Song': '"Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, serif',
    'TN Card Kai': '"LXGW WenKai", "Kaiti SC", STKaiti, KaiTi, serif',
    'TN Card Hei': '"PingFang SC", "HarmonyOS Sans SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
};

export function presetFont(fontFamily) {
    const name = String(fontFamily || '').split(',')[0].trim().replace(/^['"]|['"]$/g, '');
    if (!name || name === 'system-ui') return SHARE_CARD_FONTS[0];
    return SHARE_CARD_FONTS.find(font => font.family === name) || null;
}

export function shareFontStack(fontFamily, content = '') {
    const preset = presetFont(fontFamily);
    if (!preset) return `${fontFamily}, ${FALLBACKS['TN Card Song']}`;
    // Chinese fonts draw curly quotes full-width, which leaves holes in Latin text.
    const latin = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(content) ? '' : (preset.id === 'hei' ? 'system-ui, ' : 'Georgia, ');
    return `${latin}"${preset.family}", ${FALLBACKS[preset.family]}`;
}

export function rangeCovers(range, codePoints) {
    if (!range) return true;
    return range.split(',').some(part => {
        const [start, end = start] = part.trim().replace(/^u\+/i, '').split('-');
        const from = parseInt(start.replaceAll('?', '0'), 16);
        const to = parseInt(end.replaceAll('?', 'f'), 16);
        return codePoints.some(code => code >= from && code <= to);
    });
}

export function selectFontFaces(css, text, baseUrl, family = '') {
    const codePoints = [...new Set(Array.from(text, char => char.codePointAt(0)))];
    return (String(css || '').replace(/\/\*[\s\S]*?\*\//g, '').match(/@font-face\s*\{[^{}]*\}/gi) || []).flatMap(rule => {
        const range = rule.match(/unicode-range\s*:\s*([^;}]+)/i)?.[1] || '';
        const urls = [...rule.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)].map(match => match[2]);
        const source = urls.find(url => url.startsWith('data:') || /\.woff2(?:$|\?)/i.test(url)) || urls[0];
        if (!source || !rangeCovers(range, codePoints)) return [];
        const get = name => rule.match(new RegExp(`${name}\\s*:\\s*([^;}]+)`, 'i'))?.[1]?.trim() || '';
        return [{
            family: family ? `"${family}"` : get('font-family'),
            weight: get('font-weight') || '400',
            style: get('font-style') || 'normal',
            range,
            url: source.startsWith('data:') ? source : new URL(source, baseUrl).href,
        }];
    });
}

export function createShareCardFontLoader({ fetchImpl = (...args) => fetch(...args), baseUrl = globalThis.location?.href || 'http://localhost/' } = {}) {
    const cache = new Map();

    function once(url, read) {
        if (!cache.has(url)) {
            const task = fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT) }).then(response => {
                if (!response.ok) throw new Error(`font-http-${response.status}`);
                return read(response);
            });
            task.catch(() => cache.delete(url));
            cache.set(url, task);
        }
        return cache.get(url);
    }

    const readDataUrl = async response => {
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
        });
    };

    async function collect(css, url, text, family, depth = 0) {
        const faces = selectFontFaces(css, text, url, family);
        if (depth > 2) return faces;
        const imports = [...String(css || '').matchAll(/@import\s+(?:url\(\s*)?['"]?([^'"\s;)]+)/gi)].map(match => new URL(match[1], url).href);
        const nested = await Promise.all(imports.map(async href => collect(await once(href, response => response.text()), href, text, family, depth + 1)));
        return [...faces, ...nested.flat()];
    }

    // Returns the CSS for this text. `complete` is false when a download failed and a system font will be used.
    return async function load({ fontFamily, customCss = '', text }) {
        const preset = presetFont(fontFamily);
        try {
            const css = preset ? preset.stylesheets.map(url => `@import url("${url}");`).join('\n') : customCss;
            const faces = await collect(css, baseUrl, text, preset?.family || '');
            const rules = await Promise.all(faces.map(async face => {
                const data = face.url.startsWith('data:') ? face.url : await once(face.url, readDataUrl);
                return `@font-face{font-family:${face.family};font-weight:${face.weight};font-style:${face.style};src:url(${data});${face.range ? `unicode-range:${face.range};` : ''}}`;
            }));
            return { css: rules.join('\n'), complete: true };
        } catch (error) {
            console.warn('[Tavern Notes] share card font unavailable', error);
            return { css: '', complete: false };
        }
    };
}
