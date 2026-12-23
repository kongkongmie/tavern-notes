// Builds one share card as ordinary HTML. The type size is fixed and the card grows with the text.
export const SHARE_CARD_WIDTH = 390;

const BODY_SIZE = 20;

const CARD_CSS = `
.card{box-sizing:border-box;position:relative;display:flex;flex-direction:column;width:${SHARE_CARD_WIDTH}px;min-height:440px;padding:34px 32px 30px;overflow:hidden;
 background:var(--bg);color:var(--ink);font-family:var(--font);font-size:14px;line-height:1.6;font-weight:400;font-style:normal;text-align:left;letter-spacing:normal;
 -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;text-shadow:none;font-synthesis:none;font-variant-numeric:lining-nums}
.card *{box-sizing:border-box;margin:0;padding:0}
.card>*{flex:none}
.body{font-size:var(--size);line-height:1.9;letter-spacing:.01em;line-break:strict;overflow-wrap:anywhere}
.body p+p{margin-top:.7em}
.latin .body{line-height:1.7;letter-spacing:0}
.soft{color:color-mix(in srgb,var(--ink) 66%,var(--bg))}
.brand{font-size:13px;color:color-mix(in srgb,var(--ink) 46%,var(--bg))}
.head{display:flex;align-items:center;gap:12px;margin-bottom:26px}
.head>div:last-child{min-width:0}
.avatar{flex:none;width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 18%;display:block}
.initial{display:grid;place-items:center;font-size:19px;background:color-mix(in srgb,var(--ink) 12%,var(--bg))}
.name{font-size:16px;line-height:1.5;font-weight:600;overflow-wrap:anywhere}
.when{font-size:12.5px;line-height:1.6}
.title{font-size:29px;line-height:1.4;font-weight:600;overflow-wrap:anywhere;text-wrap:balance}
.source{margin-top:22px;font-size:13.5px;line-height:1.7;overflow-wrap:anywhere}
.foot{margin-top:auto;padding-top:24px}
.line{height:1px;margin-bottom:16px;background:color-mix(in srgb,var(--ink) 16%,var(--bg))}

.calendar{padding-top:44px;text-align:center}
.calendar .day{font-size:104px;line-height:.95;font-weight:600;letter-spacing:-.02em}
.calendar .month{margin-top:10px;font-size:24px;line-height:1.4;font-weight:600;letter-spacing:.14em;text-indent:.14em}
.calendar .week{margin-top:10px;font-size:14px;letter-spacing:.1em;text-indent:.1em}
.calendar .short{width:44px;height:2px;margin:20px auto 30px;background:color-mix(in srgb,var(--ink) 50%,var(--bg))}
.calendar .body{text-align:left}
.calendar .source{font-weight:600;color:var(--ink)}
.calendar .when{margin-top:5px;font-size:13.5px}
.calendar .foot{padding-top:30px}

.jianshu .title{margin-bottom:24px}
.jianshu .when{margin-bottom:6px;line-height:1.7}

.mobai{padding:36px 34px}
.mobai .bar{height:9px;border-radius:1px;background:color-mix(in srgb,var(--ink) 50%,var(--bg))}
.mobai .bar:first-child{margin-bottom:24px}
.mobai .bar:last-child{margin-top:24px}
.mobai .title{margin-bottom:20px}
.mobai .head{display:block}
.mobai .name{font-size:17px}
.mobai .line{height:0;background:none;border-top:1px dashed color-mix(in srgb,var(--ink) 34%,var(--bg))}

.letter{padding:44px 40px}
.letter::before{content:"";position:absolute;inset:16px;border:1px solid color-mix(in srgb,var(--ink) 28%,var(--bg));border-radius:12px}
.letter .head{margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid color-mix(in srgb,var(--ink) 18%,var(--bg))}
`;

const DIGITS = '〇一二三四五六七八九';
function chineseNumber(value) {
    if (value <= 10) return value === 10 ? '十' : DIGITS[value];
    const ten = Math.floor(value / 10);
    return `${ten > 1 ? DIGITS[ten] : ''}十${value % 10 ? DIGITS[value % 10] : ''}`;
}

export function chineseDate(date) {
    const year = Array.from(String(date.getFullYear()), digit => DIGITS[digit]).join('');
    return `${year}年${chineseNumber(date.getMonth() + 1)}月${chineseNumber(date.getDate())}日`;
}

// One reading size for every note. Only the font-size slider changes it; the card gets taller instead.
export function bodySize(scale = 1) {
    return Math.round(BODY_SIZE * scale * 10) / 10;
}

function el(tag, className = '', ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children.filter(child => child !== null && child !== undefined && child !== ''));
    return node;
}

function avatar(url, name) {
    if (!url) return el('div', 'avatar initial', Array.from(String(name || '').trim())[0] || '·');
    const image = el('img', 'avatar');
    image.src = url;
    image.alt = '';
    return image;
}

function body(card) {
    return el('div', 'body', ...card.content.split(/\n+/).map(line => line.trim()).filter(Boolean).map(line => el('p', '', line)));
}

function head(card, when, withAvatar = true) {
    if (!card.user && !when) return null;
    return el('div', 'head',
        card.user && withAvatar ? avatar(card.userAvatar, card.user) : null,
        el('div', '', card.user ? el('div', 'name', card.user) : null, when ? el('div', 'when soft', when) : null));
}

const title = card => (card.character ? el('div', 'title', card.character) : null);
const source = card => (card.character ? el('div', 'source soft', `/ ${card.character}`) : null);
const foot = (card, ...lines) => el('div', 'foot', el('div', 'line'), ...lines, el('div', 'brand', card.brand));

// The five layouts and their proportions follow WeRead's excerpt cards: the character stands in for the book, the user for the reader.
const LAYOUTS = {
    classic: card => [head(card, card.excerpted), body(card), source(card), foot(card)],
    calendar: card => [
        ...(card.date ? [
            el('div', 'day', String(card.date.getDate())),
            el('div', 'month', card.date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase()),
            el('div', 'week', card.date.toLocaleDateString(card.locale, { weekday: 'long' })),
            el('div', 'short'),
        ] : []),
        body(card),
        card.character ? el('div', 'source', card.locale.startsWith('zh') ? `《${card.character}》` : card.character) : null,
        card.user ? el('div', 'when soft', card.user) : null,
        el('div', 'foot', el('div', 'brand', card.brand)),
    ],
    jianshu: card => {
        const credit = [card.user, card.excerpted].filter(Boolean).join(' · ');
        return [title(card), body(card), foot(card, credit ? el('div', 'when soft', credit) : null)];
    },
    mobai: card => [el('div', 'bar'), title(card), head(card, card.excerptedLong, false), body(card), foot(card), el('div', 'bar')],
    letter: card => [head(card, card.excerpted), body(card), source(card), foot(card)],
};

export const SHARE_CARD_LAYOUTS = Object.freeze(Object.keys(LAYOUTS));

export function buildShareCard(card) {
    const theme = LAYOUTS[card.theme] ? card.theme : 'calendar';
    const node = el('div', `card ${theme}${/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(card.content) ? '' : ' latin'}`, ...LAYOUTS[theme](card));
    node.style.setProperty('--bg', card.palette.background);
    node.style.setProperty('--ink', card.palette.ink);
    node.style.setProperty('--font', card.font);
    node.style.setProperty('--size', `${bodySize(card.scale)}px`);
    return node;
}

// A shadow root keeps SillyTavern and theme styles away from the card.
export function mountShareCard(host, card) {
    const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = CARD_CSS;
    const node = buildShareCard(card);
    root.replaceChildren(style, node);
    return node;
}
