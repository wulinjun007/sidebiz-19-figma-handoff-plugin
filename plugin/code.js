"use strict";
// Handoff Tidy · 交付整理（示例插件，方向 19）
// 功能：规范检查 / 批量规范命名 / 组件状态表 / 交互标注。只读写当前文件里的图层，不联网、不收集文件数据。
// 源文件：code.ts；code.js 由 tsc 编译得到。
const DEFAULT_NAME = /^(Frame|Group|Rectangle|Ellipse|Vector|Line|Text|Polygon|Star|Component|Instance|Section|Image) \d+$/;
const REQUIRED_STATES = ['Default', 'Hover', 'Pressed', 'Focused', 'Disabled'];
const STATE_KEY = /^(state|states|状态)$/i;
const TRIGGER = { ON_CLICK: '点击', ON_HOVER: '悬停', ON_PRESS: '按下', ON_DRAG: '拖拽', AFTER_TIMEOUT: '延时', MOUSE_ENTER: '鼠标移入', MOUSE_LEAVE: '鼠标移出', MOUSE_UP: '松开', MOUSE_DOWN: '按下鼠标', ON_KEY_DOWN: '按键', ON_MEDIA_END: '媒体播完' };
const NAV = { NAVIGATE: '跳转到', OVERLAY: '打开浮层', SWAP: '浮层替换为', SCROLL_TO: '滚动到', CHANGE_TO: '切换为' };
const TRANS = { DISSOLVE: '溶解', SMART_ANIMATE: '智能动画', SCROLL_ANIMATE: '滚动动画', MOVE_IN: '移入', MOVE_OUT: '移出', PUSH: '推入', SLIDE_IN: '滑入', SLIDE_OUT: '滑出' };
const EASE = { LINEAR: '线性', EASE_IN: '缓入', EASE_OUT: '缓出', EASE_IN_AND_OUT: '缓入缓出', EASE_IN_BACK: '缓入回弹', EASE_OUT_BACK: '缓出回弹', EASE_IN_AND_OUT_BACK: '缓入缓出回弹', CUSTOM_CUBIC_BEZIER: '自定义曲线', GENTLE: '弹簧·柔和', QUICK: '弹簧·快速', BOUNCY: '弹簧·弹跳', SLOW: '弹簧·慢', CUSTOM_SPRING: '自定义弹簧' };
const GEN = 'handoffTidyGenerated';
const DEF_OPTS = { grid: 4, scale: [12, 14, 16, 20, 24, 32], style: 'slash' };
function scopeNodes() {
    const sel = figma.currentPage.selection;
    return sel.length ? sel.slice() : figma.currentPage.children.slice();
}
function walk(nodes, fn, inInst = false) {
    for (const n of nodes) {
        if (n.getPluginData(GEN) === '1')
            continue; // 插件自己生成的状态表和标注不参与检查与重命名
        fn(n, inInst);
        if ('children' in n)
            walk(n.children, fn, inInst || n.type === 'INSTANCE');
    }
}
function firstText(n) {
    if (n.type === 'TEXT')
        return n.characters;
    if ('children' in n)
        for (const c of n.children) {
            const t = firstText(c);
            if (t)
                return t;
        }
    return '';
}
function label(s) {
    return s.replace(/[\r\n]+/g, ' ').trim().replace(/[\/\\]+/g, '-').slice(0, 12).trim();
}
function hasSolidFill(n) {
    if (!('fills' in n) || n.fills === figma.mixed)
        return false;
    return n.fills.some(p => p.type === 'SOLID' && p.visible !== false);
}
function hasImageFill(n) {
    if (!('fills' in n) || n.fills === figma.mixed)
        return false;
    return n.fills.some(p => p.type === 'IMAGE');
}
function hasStroke(n) {
    if ('strokes' in n && n.strokes.length)
        return true;
    if ('children' in n)
        return n.children.some(c => c.type === 'RECTANGLE' && c.strokes.length > 0);
    return false;
}
function role(n) {
    const w = n.width, h = n.height;
    switch (n.type) {
        case 'TEXT': return 'text';
        case 'RECTANGLE': return (h <= 2 || w <= 2) ? 'divider' : hasImageFill(n) ? 'img' : 'bg';
        case 'ELLIPSE': return 'dot';
        case 'LINE': return 'divider';
        case 'VECTOR':
        case 'STAR':
        case 'POLYGON':
        case 'BOOLEAN_OPERATION': return 'icon';
        case 'FRAME':
        case 'GROUP':
        case 'COMPONENT':
        case 'INSTANCE': {
            const txt = firstText(n);
            if (n.parent && n.parent.type === 'PAGE' && w >= 320 && h >= 560)
                return 'screen';
            if (txt && h >= 32 && h <= 64 && w <= 400 && hasSolidFill(n) && !hasStroke(n))
                return 'btn';
            if (txt && h >= 40 && h <= 64 && hasStroke(n))
                return 'input';
            return n.type === 'GROUP' ? 'group' : 'box';
        }
        default: return 'layer';
    }
}
function compose(r, lab, block, style) {
    const l = lab || '';
    if (style === 'kebab')
        return [r, l.replace(/\s+/g, '-')].filter(Boolean).join('-');
    if (style === 'bem')
        return r === 'screen' ? (l || 'screen').replace(/\s+/g, '-') : (block || 'page') + '__' + r + (l ? '--' + l.replace(/\s+/g, '-') : '');
    return [r, l].filter(Boolean).join('/');
}
function topScreen(n) {
    let cur = n;
    while (cur.parent && cur.parent.type !== 'PAGE' && cur.parent.type !== 'DOCUMENT')
        cur = cur.parent;
    return cur;
}
function planRenames(opts) {
    const out = [];
    const taken = new Map();
    walk(scopeNodes(), (n, inInst) => {
        if (inInst || n.locked || !DEFAULT_NAME.test(n.name))
            return;
        const r = role(n);
        const lab = r === 'divider' || r === 'bg' || r === 'dot' ? '' : label(firstText(n));
        const top = topScreen(n);
        const block = label(firstText(top) || top.name).replace(/\s+/g, '-');
        let name = compose(r, lab, block, opts.style);
        const pid = n.parent ? n.parent.id : '';
        const set = taken.get(pid) || new Set();
        if (n.parent && 'children' in n.parent)
            for (const s of n.parent.children)
                if (s !== n && !DEFAULT_NAME.test(s.name))
                    set.add(s.name);
        let k = 2;
        const base = name;
        while (set.has(name))
            name = base + '-' + k++;
        set.add(name);
        taken.set(pid, set);
        out.push({ id: n.id, from: n.name, to: name, role: r });
    });
    return out;
}
function offGrid(v, g) { const r = Math.round(v * 100) / 100; return Math.abs(r / g - Math.round(r / g)) > 1e-6; }
function variantMatrix(set) {
    const defs = set.componentPropertyDefinitions;
    let stateKey = null;
    for (const k of Object.keys(defs))
        if (defs[k].type === 'VARIANT' && STATE_KEY.test(k))
            stateKey = k;
    const have = new Map();
    const rows = [];
    const extra = stateKey ? (defs[stateKey].variantOptions || []) : [];
    const states = REQUIRED_STATES.concat(extra.filter(s => !REQUIRED_STATES.some(r => r.toLowerCase() === s.toLowerCase())));
    for (const c of set.children) {
        if (c.type !== 'COMPONENT' || !c.variantProperties)
            continue;
        const vp = c.variantProperties;
        const row = Object.keys(vp).filter(k => k !== stateKey).sort().map(k => k + '=' + vp[k]).join(', ') || '（无其他属性）';
        const st = stateKey ? vp[stateKey] : 'Default';
        if (rows.indexOf(row) < 0)
            rows.push(row);
        const canon = states.find(s => s.toLowerCase() === String(st).toLowerCase()) || st;
        have.set(row + '|' + canon, c);
    }
    return { stateKey, rows, have, states };
}
function check(opts) {
    const out = [];
    const add = (n, rule, level, msg) => out.push({ id: n.id, name: n.name, rule, level, msg });
    walk(scopeNodes(), (n, inInst) => {
        if (inInst)
            return;
        if (DEFAULT_NAME.test(n.name))
            add(n, 'naming/default', 'warn', '默认图层名，交付时看不出用途');
        if (n.visible === false)
            add(n, 'layer/hidden', 'warn', '隐藏图层，确认是否该删掉或单独说明');
        const p = n.parent;
        const inAuto = p && 'layoutMode' in p && p.layoutMode !== 'NONE';
        if (!inAuto && n.type !== 'TEXT' && n.type !== 'LINE' && n.type !== 'VECTOR') {
            // 宽度不查的两种情况：顶层画板（设备宽度如 390 本来就不在网格上）；左右等边距撑满父级（如 390 − 2×24 = 342）
            let ref = p;
            while (ref && ref.type === 'GROUP')
                ref = ref.parent; // 组里的子图层坐标相对外层容器
            const top = !ref || ref.type === 'PAGE';
            const stretched = !!ref && 'width' in ref && Math.abs(n.x + n.width - (ref.width - n.x)) < 0.01;
            const dims = [['x', n.x], ['y', n.y], ['高', n.height]];
            if (!top && !stretched)
                dims.push(['宽', n.width]);
            const bad = dims.filter(a => offGrid(a[1], opts.grid)).map(a => a[0] + ' ' + Math.round(a[1] * 100) / 100);
            if (bad.length)
                add(n, 'layout/grid', 'warn', '不在 ' + opts.grid + ' 的倍数上：' + bad.join('、'));
        }
        if ('fills' in n && n.fills !== figma.mixed && n.type !== 'COMPONENT_SET') {
            const fills = n.fills;
            const styled = 'fillStyleId' in n && n.fillStyleId !== '';
            const unbound = fills.filter(f => f.type === 'SOLID' && f.visible !== false && !(f.boundVariables && f.boundVariables.color));
            if (unbound.length && !styled)
                add(n, 'color/unbound', 'error', '颜色没有绑定样式或变量：' + unbound.map(f => hex(f.color)).join('、'));
        }
        if (n.type === 'TEXT') {
            if (n.fontSize === figma.mixed)
                add(n, 'type/mixed', 'warn', '同一文本里有多个字号');
            else if (opts.scale.indexOf(n.fontSize) < 0)
                add(n, 'type/scale', 'error', '字号 ' + n.fontSize + ' 不在字号阶梯 ' + opts.scale.join('/') + ' 里');
        }
        if (n.type === 'COMPONENT_SET') {
            const m = variantMatrix(n);
            if (!m.stateKey)
                add(n, 'state/no-property', 'error', '组件集没有 State / 状态 属性，状态表无法按列展开');
            else
                for (const r of m.rows) {
                    const miss = REQUIRED_STATES.filter(s => !m.have.has(r + '|' + s));
                    if (miss.length)
                        add(n, 'state/missing', 'error', r + ' 缺少状态：' + miss.join('、'));
                }
        }
        if (n.type === 'FRAME' && n.children.length === 0 && !hasSolidFill(n) && !hasStroke(n))
            add(n, 'layer/empty', 'warn', '空 Frame');
    });
    return out;
}
function hex(c) { const h = (v) => Math.round(v * 255).toString(16).padStart(2, '0'); return ('#' + h(c.r) + h(c.g) + h(c.b)).toUpperCase(); }
const INK = { type: 'SOLID', color: { r: 0.07, g: 0.07, b: 0.07 } };
const ORANGE = { type: 'SOLID', color: { r: 1, g: 0.42, b: 0 } };
const WHITE = { type: 'SOLID', color: { r: 1, g: 1, b: 1 } };
let FONT = { family: 'Inter', style: 'Regular' };
async function loadFont() {
    try {
        await figma.loadFontAsync({ family: 'Noto Sans SC', style: 'Regular' });
        FONT = { family: 'Noto Sans SC', style: 'Regular' };
    }
    catch (e) {
        await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
        FONT = { family: 'Inter', style: 'Regular' };
    }
}
function text(chars, size, fill = INK, name) {
    const t = figma.createText();
    t.name = name || ('文字/' + chars.split('\n')[0].slice(0, 16));
    t.setPluginData(GEN, '1');
    t.fontName = FONT;
    t.fontSize = size;
    t.characters = chars;
    t.fills = [fill];
    return t;
}
function absXY(n) { return [n.absoluteTransform[0][2], n.absoluteTransform[1][2]]; }
async function stateTable() {
    const sets = [];
    walk(scopeNodes(), n => { if (n.type === 'COMPONENT_SET')
        sets.push(n); });
    if (!sets.length)
        return { count: 0, missing: 0, msg: '选区和当前页都没有组件集（Component Set）' };
    await loadFont();
    let missing = 0;
    const made = [];
    for (const set of sets) {
        const m = variantMatrix(set);
        if (!m.stateKey)
            continue;
        const cw = Math.max(...set.children.map(c => c.width)) + 32, ch = Math.max(...set.children.map(c => c.height)) + 40, hw = 180, hh = 36;
        const f = figma.createFrame();
        f.setPluginData(GEN, '1');
        f.name = '状态表/' + set.name;
        f.fills = [WHITE];
        f.strokes = [INK];
        f.strokeWeight = 1;
        f.resize(hw + cw * m.states.length + 16, hh + ch * m.rows.length + 16);
        const [sx, sy] = absXY(set);
        f.x = sx + set.width + 80;
        f.y = sy;
        figma.currentPage.appendChild(f);
        m.states.forEach((s, j) => { const t = text(s, 12); t.x = hw + cw * j + 8; t.y = 10; f.appendChild(t); });
        m.rows.forEach((r, i) => {
            const t = text(r, 11);
            t.x = 8;
            t.y = hh + ch * i + 12;
            f.appendChild(t);
            m.states.forEach((s, j) => {
                const comp = m.have.get(r + '|' + s);
                const x = hw + cw * j + 8, y = hh + ch * i + 8;
                if (comp) {
                    const inst = comp.createInstance();
                    inst.setPluginData(GEN, '1');
                    inst.x = x;
                    inst.y = y;
                    f.appendChild(inst);
                }
                else if (REQUIRED_STATES.indexOf(s) >= 0) {
                    missing++;
                    const ph = figma.createFrame();
                    ph.setPluginData(GEN, '1');
                    ph.name = '缺失/' + s;
                    ph.resize(cw - 16, ch - 16);
                    ph.x = x;
                    ph.y = y;
                    ph.fills = [];
                    ph.strokes = [ORANGE];
                    ph.dashPattern = [4, 4];
                    const t2 = text('缺 ' + s, 11, ORANGE);
                    t2.x = 8;
                    t2.y = 8;
                    ph.appendChild(t2);
                    f.appendChild(ph);
                }
            });
        });
        made.push(f);
    }
    if (made.length)
        figma.viewport.scrollAndZoomIntoView(made); // 不改选区：下一步操作的范围保持用户原来的选择
    figma.commitUndo();
    return { count: made.length, missing, msg: made.length ? '生成 ' + made.length + ' 张状态表，标出 ' + missing + ' 个缺失状态' : '组件集都没有 State / 状态 属性，先补属性再生成' };
}
async function describe(a) {
    if (a.type === 'BACK')
        return '返回上一页';
    if (a.type === 'CLOSE')
        return '关闭浮层';
    if (a.type === 'URL')
        return '打开链接 ' + a.url;
    if (a.type === 'NODE') {
        const dest = a.destinationId ? await figma.getNodeByIdAsync(a.destinationId) : null;
        let s = (NAV[a.navigation] || a.navigation) + '「' + (dest ? dest.name.slice(0, 24) : '未找到目标') + '」';
        const tr = a.transition;
        if (tr) {
            s += ' · ' + (TRANS[tr.type] || tr.type) + ' ' + Math.round(tr.duration * 1000) + ' ms';
            if (tr.easing)
                s += ' · ' + (EASE[tr.easing.type] || tr.easing.type);
        }
        else
            s += ' · 无过渡';
        return s;
    }
    return a.type;
}
async function annotate() {
    const items = [];
    const nodes = [];
    walk(scopeNodes(), n => { if ('reactions' in n && n.reactions.length)
        nodes.push(n); });
    for (const n of nodes) {
        const lines = [];
        for (const r of n.reactions) {
            const trg = r.trigger ? (TRIGGER[r.trigger.type] || r.trigger.type) + (r.trigger.type === 'AFTER_TIMEOUT' ? ' ' + Math.round(r.trigger.timeout * 1000) + ' ms' : '') : '无触发';
            const acts = r.actions || [];
            for (const a of acts)
                lines.push(trg + ' → ' + await describe(a));
        }
        if (lines.length)
            items.push({ n, lines });
    }
    if (!items.length)
        return { count: 0, msg: '范围内没有设置原型交互（Prototype）的图层' };
    await loadFont();
    const groups = new Map();
    for (const it of items) {
        const top = topScreen(it.n);
        const g = groups.get(top.id) || { top, list: [] };
        g.list.push(it);
        groups.set(top.id, g);
    }
    const made = [];
    let no = 0;
    for (const g of Array.from(groups.values())) { // 用 Array.from：create-figma-plugin 的 tsconfig 目标较低，直接迭代 Map 会编译失败（t3 发现）
        const card = figma.createFrame();
        card.setPluginData(GEN, '1');
        card.name = '交互标注/' + g.top.name;
        card.fills = [WHITE];
        card.strokes = [INK];
        card.strokeWeight = 1;
        let y = 12;
        const head = text('交互标注 · ' + label(firstText(g.top) || g.top.name), 14);
        head.x = 12;
        head.y = y;
        card.appendChild(head);
        y += 30;
        for (const it of g.list) {
            no++;
            const [ax, ay] = absXY(it.n);
            const mk = figma.createEllipse();
            mk.setPluginData(GEN, '1');
            mk.name = '标注点/' + no;
            mk.resize(20, 20);
            mk.x = ax - 10;
            mk.y = ay - 10;
            mk.fills = [ORANGE];
            figma.currentPage.appendChild(mk);
            const t = text(no + '  ' + it.n.name.slice(0, 24) + '\n' + it.lines.join('\n'), 12);
            t.x = 12;
            t.y = y;
            card.appendChild(t);
            y += 20 + 18 * it.lines.length;
        }
        const [tx, ty] = absXY(g.top);
        card.resize(360, y + 8);
        card.x = tx + g.top.width + 40;
        card.y = ty;
        figma.currentPage.appendChild(card);
        made.push(card);
    }
    figma.viewport.scrollAndZoomIntoView(made);
    figma.commitUndo();
    return { count: no, msg: '生成 ' + made.length + ' 张标注卡、' + no + ' 个标注点' };
}
function report(opts) {
    const issues = check(opts), renames = planRenames(opts);
    const by = {};
    issues.forEach(i => { by[i.rule] = (by[i.rule] || 0) + 1; });
    figma.ui.postMessage({ type: 'report', scope: figma.currentPage.selection.length ? 'selection' : 'page', issues, renames, by });
}
let OPTS = DEF_OPTS;
figma.showUI(__html__, { width: 360, height: 560, themeColors: false });
figma.ui.onmessage = async (msg) => {
    try {
        if (msg.grid || msg.style || msg.scale)
            OPTS = { grid: msg.grid || OPTS.grid, style: msg.style || OPTS.style, scale: msg.scale || OPTS.scale };
        if (msg.type === 'scan')
            report(OPTS);
        else if (msg.type === 'rename-apply') {
            const plan = planRenames(OPTS);
            let n = 0;
            for (const r of plan) {
                const node = await figma.getNodeByIdAsync(r.id);
                if (node && 'locked' in node && !node.locked) {
                    node.name = r.to;
                    n++;
                }
            }
            figma.commitUndo();
            figma.notify('已重命名 ' + n + ' 个图层（可用 Ctrl/Cmd+Z 撤销）');
            figma.ui.postMessage({ type: 'done', what: 'rename', count: n });
            report(OPTS);
        }
        else if (msg.type === 'state-table') {
            const r = await stateTable();
            figma.notify(r.msg);
            figma.ui.postMessage({ type: 'done', what: 'state-table', count: r.count, missing: r.missing, msg: r.msg });
        }
        else if (msg.type === 'annotate') {
            const r = await annotate();
            figma.notify(r.msg);
            figma.ui.postMessage({ type: 'done', what: 'annotate', count: r.count, msg: r.msg });
        }
        else if (msg.type === 'select' && msg.id) {
            const node = await figma.getNodeByIdAsync(msg.id);
            if (node && node.type !== 'PAGE' && node.type !== 'DOCUMENT') {
                figma.currentPage.selection = [node];
                figma.viewport.scrollAndZoomIntoView([node]);
            }
        }
        else if (msg.type === 'close')
            figma.closePlugin();
    }
    catch (e) {
        figma.ui.postMessage({ type: 'error', message: String(e) });
    }
};
figma.on('selectionchange', () => report(OPTS));
if (figma.command === 'state-table')
    stateTable().then(r => figma.notify(r.msg));
else if (figma.command === 'annotate')
    annotate().then(r => figma.notify(r.msg));
else
    report(OPTS);
