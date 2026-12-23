import { createSharePalette, DEFAULT_SHARE_CARD_BACKGROUND } from '../core/share-card-palette.js';
import { presetFont, SHARE_CARD_FONTS } from './share-card-fonts.js';
import { SHARE_CARD_WIDTH } from './share-card-template.js';

export function createShareCardView({
    root,
    idPrefix = 'tavern-notes',
    classPrefix = 'tn',
    getSettings,
    renderSavedFonts = () => {},
    onEvent = () => {},
}) {
    let mounted = false;
    let menu = null;
    let resizeObserver = null;
    const listeners = [];

    // Short cards are shown whole. Long cards keep a readable size and scroll inside the stage.
    function fitPreview() {
        const host = menu?.querySelector(`#${idPrefix}-share-preview`);
        const card = host?.shadowRoot?.querySelector('.card');
        const stage = host?.parentElement;
        if (!card || !stage?.clientWidth) return;
        const byWidth = (stage.clientWidth - 32) / SHARE_CARD_WIDTH;
        const byHeight = (stage.clientHeight - 32) / card.offsetHeight;
        host.style.zoom = String(Math.min(1, byWidth, Math.max(byHeight, 0.62)));
    }

    function bind(target, type, handler) {
        if (!target) return;
        target.addEventListener(type, handler);
        listeners.push(() => target.removeEventListener(type, handler));
    }

    function emit(type, value) {
        Promise.resolve(onEvent(type, value)).catch(error => onEvent('error', error));
    }

    return {
        mount() {
            if (mounted) return;
            menu = root();
            if (!menu) return;
            bind(menu, 'click', event => {
                if (event.target === menu || event.target.closest?.(`.${classPrefix}-share-close`)) emit('close');
                const theme = event.target.closest?.('.tn-share-choice');
                const background = event.target.closest?.('.tn-share-bg');
                if (theme) emit('settings', { theme: theme.dataset.shareTheme || 'calendar' });
                const font = event.target.closest?.(`.${classPrefix}-share-font-choice`);
                // A swatch brings its own ink, so an earlier custom text colour no longer applies.
                if (background) emit('settings', { background: background.dataset.shareBg || DEFAULT_SHARE_CARD_BACKGROUND, textColor: '' });
                if (font) emit('settings', { fontFamily: `"${SHARE_CARD_FONTS.find(item => item.id === font.dataset.shareFont).family}"`, fontImport: '' });
            });
            const query = selector => menu.querySelector(selector);
            bind(query(`#${idPrefix}-share-font`), 'input', event => emit('settings', { fontFamily: event.target.value || 'system-ui' }));
            bind(query(`#${idPrefix}-share-saved-fonts`), 'change', event => emit('saved-font', event.target.value));
            bind(query(`#${idPrefix}-share-font-size`), 'input', event => emit('settings', { fontScale: Number(event.target.value || 80) / 100 }));
            bind(query(`#${idPrefix}-share-font-import`), 'input', event => emit('font-import-input', event.target.value || ''));
            bind(query(`#${idPrefix}-share-custom-background`), 'change', event => emit('settings', { background: event.target.value || DEFAULT_SHARE_CARD_BACKGROUND }));
            bind(query(`#${idPrefix}-share-custom-text-color`), 'change', event => emit('settings', { textColor: event.target.value || '' }));
            bind(query(`#${idPrefix}-share-show-character`), 'change', event => emit('settings', { showCharacter: event.target.checked }));
            bind(query(`#${idPrefix}-share-show-user`), 'change', event => emit('settings', { showUser: event.target.checked }));
            bind(query(`#${idPrefix}-share-show-date`), 'change', event => emit('settings', { showDate: event.target.checked }));
            bind(query(`#${idPrefix}-share-import-font`), 'click', () => emit('import-font'));
            bind(query(`#${idPrefix}-share-import-local-font`), 'click', () => query(`#${idPrefix}-share-local-font-file`)?.click());
            bind(query(`#${idPrefix}-share-local-font-file`), 'change', event => emit('import-local-font', event));
            bind(query(`#${idPrefix}-share-download`), 'click', () => emit('export'));
            const stage = query(`.${classPrefix}-share-stage`);
            if (stage && globalThis.ResizeObserver) {
                resizeObserver = new ResizeObserver(fitPreview);
                resizeObserver.observe(stage);
            }
            mounted = true;
        },
        getPreviewHost() {
            return menu?.querySelector(`#${idPrefix}-share-preview`) || null;
        },
        fitPreview,
        setBusy(busy) {
            const button = menu?.querySelector(`#${idPrefix}-share-download`);
            if (button) button.disabled = busy;
        },
        open() {
            this.sync();
            menu?.classList.add('open');
            menu?.setAttribute('aria-hidden', 'false');
        },
        close() {
            menu?.classList.remove('open');
            menu?.setAttribute('aria-hidden', 'true');
        },
        sync() {
            const settings = getSettings();
            menu?.querySelectorAll('.tn-share-choice').forEach(button => button.classList.toggle('active', button.dataset.shareTheme === settings.theme));
            menu?.querySelectorAll('.tn-share-bg').forEach(button => button.classList.toggle('active', button.dataset.shareBg === settings.background));
            const preset = presetFont(settings.fontFamily);
            menu?.querySelectorAll(`.${classPrefix}-share-font-choice`).forEach(button => button.classList.toggle('active', button.dataset.shareFont === preset?.id));
            const set = (selector, key, value) => { const node = menu?.querySelector(selector); if (node) node[key] = value; };
            set(`#${idPrefix}-share-font`, 'value', preset ? '' : settings.fontFamily);
            renderSavedFonts(menu?.querySelector(`#${idPrefix}-share-saved-fonts`) || null, settings);
            const percent = Math.round(settings.fontScale * 100);
            set(`#${idPrefix}-share-font-size`, 'value', String(percent));
            const value = menu?.querySelector(`#${idPrefix}-share-font-size-value`);
            if (value) value.textContent = `${percent}%`;
            set(`#${idPrefix}-share-font-import`, 'value', settings.fontImport || '');
            set(`#${idPrefix}-share-custom-background`, 'value', /^#[0-9a-f]{6}$/i.test(settings.background || '') ? settings.background : DEFAULT_SHARE_CARD_BACKGROUND);
            set(`#${idPrefix}-share-custom-text-color`, 'value', /^#[0-9a-f]{6}$/i.test(settings.textColor || '') ? settings.textColor : createSharePalette(settings.background).ink);
            set(`#${idPrefix}-share-show-character`, 'checked', settings.showCharacter);
            set(`#${idPrefix}-share-show-user`, 'checked', settings.showUser);
            set(`#${idPrefix}-share-show-date`, 'checked', settings.showDate);
        },
        destroy() {
            listeners.splice(0).forEach(remove => remove());
            resizeObserver?.disconnect();
            resizeObserver = null;
            this.close();
            mounted = false;
            menu = null;
        },
    };
}
