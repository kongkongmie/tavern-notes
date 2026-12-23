import { createSharePalette } from '../core/share-card-palette.js';
import { shareFontStack } from './share-card-fonts.js';
import { chineseDate, mountShareCard, SHARE_CARD_WIDTH } from './share-card-template.js';

const EXPORT_SCALE = 3;
// Phones refuse larger canvases, so extremely long cards are exported at a lower scale.
const MAX_EXPORT_PIXELS = 16_000_000;

export function exportScale(height) {
    return Math.min(EXPORT_SCALE, Math.sqrt(MAX_EXPORT_PIXELS / (SHARE_CARD_WIDTH * Math.max(1, height))), 16_000 / Math.max(1, height));
}

async function imageDataUrl(url) {
    if (!url) return '';
    try {
        const response = await fetch(url);
        if (!response.ok) return '';
        const blob = await response.blob();
        if (!blob.type.startsWith('image/')) return '';
        return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
        });
    } catch {
        return '';
    }
}

export function createShareCardRenderer({
    resolveFont,
    loadFontCss,
    loadLibrary = () => import('../vendor/modern-screenshot/modern-screenshot.esm.js'),
    getUserAvatarUrl,
    getUserName,
    translate,
}) {
    let fontStyle = null;

    async function prepare({ note, settings }) {
        if (!note) throw new Error('share-card-note-unavailable');
        const locale = translate('dateLocale');
        const date = settings.showDate ? new Date(note.createdAt || Date.now()) : null;
        const dateText = date ? date.toLocaleDateString(locale, locale.startsWith('zh') ? {} : { year: 'numeric', month: 'long', day: 'numeric' }) : '';
        const longDate = date && locale.startsWith('zh') ? chineseDate(date) : dateText;
        const excerpted = text => (date && note.type === 'excerpt' ? `${translate('excerptedAt')} ${text}` : text);
        const card = {
            theme: settings.theme,
            locale,
            date,
            excerpted: excerpted(dateText),
            excerptedLong: excerpted(longDate),
            content: String(note.content || '').trim(),
            character: settings.showCharacter ? note.character?.name || translate('unnamedCharacter') : '',
            user: settings.showUser ? getUserName() : '',
            brand: translate('brandForShare'),
            palette: createSharePalette(settings.background, settings.textColor),
            // 80% is the default slider position and means the layout's own size.
            scale: settings.fontScale / 0.8,
        };
        const [font, userAvatar] = await Promise.all([
            resolveFont(settings),
            card.user ? imageDataUrl(getUserAvatarUrl()) : '',
        ]);
        card.font = shareFontStack(settings.fontFamily, card.content);
        const weekday = date ? date.toLocaleDateString(locale, { weekday: 'long' }) : '';
        const text = [card.content, card.character, card.user, card.brand, card.excerpted, card.excerptedLong, weekday, '《》·ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/ '].join('');
        const loaded = await loadFontCss({ fontFamily: settings.fontFamily, customCss: font?.css || '', text });
        return { card: { ...card, userAvatar }, fontCss: loaded.css, text };
    }

    async function applyFonts(css, font, text) {
        if (!fontStyle?.isConnected) {
            fontStyle = document.createElement('style');
            document.head.append(fontStyle);
        }
        if (fontStyle.textContent !== css) fontStyle.textContent = css;
        await Promise.allSettled([document.fonts.load(`400 20px ${font}`, text), document.fonts.load(`600 20px ${font}`, text)]);
    }

    async function decodeImages(node) {
        await Promise.allSettled([...node.querySelectorAll('img')].map(image => image.decode()));
    }

    return {
        async renderPreview({ host, note, settings, isCurrent = () => true }) {
            if (!host) throw new Error('share-card-preview-unavailable');
            const { card, fontCss, text } = await prepare({ note, settings });
            await applyFonts(fontCss, card.font, text);
            if (!isCurrent()) return null;
            const node = mountShareCard(host, card);
            return node;
        },
        async renderExport({ note, settings }) {
            const { card, fontCss, text } = await prepare({ note, settings });
            await applyFonts(fontCss, card.font, text);
            const host = document.createElement('div');
            host.style.cssText = `position:fixed;left:-10000px;top:0;width:${SHARE_CARD_WIDTH}px;pointer-events:none`;
            document.body.append(host);
            try {
                const node = mountShareCard(host, card);
                await decodeImages(node);
                const width = SHARE_CARD_WIDTH;
                const height = Math.ceil(node.getBoundingClientRect().height);
                const { domToBlob } = await loadLibrary();
                const blob = await domToBlob(node, {
                    width, height, scale: exportScale(height), type: 'image/png',
                    backgroundColor: card.palette.background, font: { cssText: fontCss },
                });
                if (!(blob instanceof Blob) || blob.size === 0) throw new Error('share-card-export-empty-result');
                return { blob, mimeType: 'image/png', width, height };
            } finally {
                host.remove();
            }
        },
        destroy() {
            fontStyle?.remove();
            fontStyle = null;
        },
    };
}
