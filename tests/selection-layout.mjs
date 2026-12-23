import assert from 'node:assert/strict';
import { createCaptureView, createSelectionSnapshotReader } from '../features/capture-view.js';

// Reading the selection forces a full layout, so it must wait until a frame has been drawn.
const listeners = {};
const documentRef = {
    addEventListener: (type, handler) => { listeners[type] = handler; },
    querySelector: () => null,
    querySelectorAll: () => [],
};
let frame = null;
let reads = 0;
const windowRef = {
    addEventListener() {},
    requestAnimationFrame: callback => { frame = callback; return 1; },
    cancelAnimationFrame: () => { frame = null; },
};
const view = createCaptureView({
    documentRef, windowRef,
    selectors: { selectionButton: '#button', floorButton: '.floor', messages: '.mes' },
    translate: key => key, escapeHtml: text => text,
    isSelectionEnabled: () => true, isFloorEnabled: () => false,
    getSelectionSnapshot: () => { reads += 1; return null; },
});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
view.mount();
listeners.mouseup();
await wait(120);
assert.equal(reads, 0, 'the selection must not be read before the frame');
frame();
await wait(20);
assert.equal(reads, 1);
listeners.mouseup();
await wait(120);
view.destroy();
assert.equal(frame, null, 'destroy cancels a pending read');

// Embedded status bars are only measured when text is selected inside them.
let measured = 0;
let selection = { rangeCount: 1, isCollapsed: true, toString: () => '' };
const iframe = {
    contentDocument: { activeElement: null },
    contentWindow: { getSelection: () => selection },
    getBoundingClientRect: () => { measured += 1; return { left: 10, top: 20 }; },
};
const read = createSelectionSnapshotReader({
    documentRef: { activeElement: null, querySelectorAll: () => [iframe] },
    windowRef: { getSelection: () => null },
    ignoredSelector: '.ignored', inputSelector: '#input',
});
assert.equal(read(), null);
assert.equal(measured, 0);
const rect = { left: 1, right: 5, top: 1, bottom: 5, width: 4, height: 4 };
selection = { rangeCount: 1, isCollapsed: false, toString: () => 'text', getRangeAt: () => ({ getClientRects: () => [rect] }) };
assert.deepEqual([read().rect.right, read().rect.bottom], [15, 25]);

console.log('selection layout tests passed');
