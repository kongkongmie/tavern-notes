import assert from 'node:assert/strict';
import { renderAppShellMarkup } from '../features/app-shell-markup.js';
import { renderThemeStudioMarkup } from '../features/theme-studio.js';

const html = renderAppShellMarkup({
    state: {
        launcherMode: 'toolbar',
        language: 'auto',
        showSelectionCaptureButton: true,
        showFloorCaptureButton: true,
        autoCaptureUserInput: true,
        collapseRepeatedUserInput: true,
    },
    translate: key => key,
    escapeHtml: value => String(value),
    languageOptions: [{ id: 'auto', label: 'auto' }],
    getVisibleFilters: () => [{ id: 'all', icon: 'fa-book', label: 'all', hint: 'allHint' }],
    getFloorCaptureTagName: () => 'floor',
    extensionVersion: 'test',
    renderThemeViewMarkup: options => `<div data-theme-view="${options.idPrefix}">${options.studioMarkup}</div>`,
    renderThemeStudioMarkup: options => `<div data-theme-studio="${options.idPrefix}:${options.classPrefix}"></div>`,
    themeCapabilities: {},
    shareCardThemes: [{ id: 'test-theme', labelKey: 'testTheme' }],
    shareCardBackgrounds: [{ id: 'test-background', labelKey: 'testBackground', value: '#fff' }],
    shareCardFonts: [{ id: 'test-font', labelKey: 'testFont' }],
    idPrefix: 'tavern-notes',
    classPrefix: 'tn',
    brandIconMarkup: '<i class="fa-solid fa-book-open"></i>',
});

assert.match(html, /id="tavern-notes-panel"/);
assert.match(html, /class="tn-header"/);
assert.match(html, /class="tn-brand-mark"><i class="fa-solid fa-book-open"><\/i>/);
assert.doesNotMatch(html, /soft notes · character memory/);
assert.match(html, /id="tavern-notes-notice"/);
assert.match(html, /id="tavern-notes-share-custom-background"/);
assert.match(html, /id="tavern-notes-share-custom-text-color"/);
assert.match(html, /id="tavern-notes-backups-open"/);
assert.match(html, /id="tavern-notes-migrate-open"/);
assert.match(html, /data-theme-view="tavern-notes"/);
assert.match(html, /data-theme-studio="tavern-notes:tn"/);
for (const slot of ['panel-background', 'header-decoration', 'footer-decoration']) {
    assert.match(html, new RegExp(`data-tn-theme-slot="${slot}"`));
}
assert.match(html, /id="tavern-notes-input-dedupe-scan"[\s\S]*?<span>scanDuplicates<\/span>/);
assert.ok(html.indexOf('id="tavern-notes-search"') < html.indexOf('id="tavern-notes-list"'));
assert.ok(html.indexOf('id="tavern-notes-list"') < html.indexOf('class="tn-footer"'));
for (const name of ['dedupe-preview-list', 'dedupe-preview-summary', 'edit-save', 'export-choice', 'export-scope-choice', 'new-note-save', 'share-bg', 'share-choice']) {
    assert.match(html, new RegExp(`\\btn-${name}\\b`), `app shell must emit the canonical class for ${name}`);
}
for (const classValue of html.matchAll(/class="([^"]*)"/g)) {
    const tokens = classValue[1].split(/\s+/).filter(Boolean);
    assert.equal(new Set(tokens).size, tokens.length, `duplicate class token in: ${classValue[0]}`);
}

console.log('App shell markup test passed.');

const themeStudio = renderThemeStudioMarkup({
    translate: key => key,
    escapeHtml: value => String(value),
    uiFontScale: 0.9,
});
assert.match(themeStudio, /id="tavern-notes-ui-font-scale"[^>]*min="80"[^>]*max="120"[^>]*value="90"/);
assert.match(themeStudio, /id="tavern-notes-ui-font-scale-value">90%/);
assert.match(themeStudio, /id="tavern-notes-floating-button-scale"[^>]*min="40"[^>]*max="150"/);
assert.match(themeStudio, /id="tavern-notes-floating-button-opacity"[^>]*min="30"[^>]*max="100"/);
assert.match(themeStudio, /id="tavern-notes-theme-animations"[^>]*checked/);
