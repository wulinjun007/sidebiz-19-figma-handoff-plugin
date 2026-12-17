/* 方向 19 · Figma Plugin API 的最小模拟（只实现本插件用到的部分），浏览器和 Node 共用 */
(function (G) {
  'use strict';
  var MIXED = typeof Symbol === 'function' ? Symbol('figma.mixed') : { mixed: true };
  var CONTAINER = { FRAME: 1, GROUP: 1, COMPONENT: 1, COMPONENT_SET: 1, INSTANCE: 1, SECTION: 1 };
  var HAS_FILLS = { FRAME: 1, COMPONENT: 1, COMPONENT_SET: 1, INSTANCE: 1, RECTANGLE: 1, ELLIPSE: 1, TEXT: 1, VECTOR: 1, POLYGON: 1, STAR: 1, LINE: 1 };
  function createMockFigma(spec, env) {
    env = env || {};
    var seq = 0, byId = {}, log = { notify: [], ui: [], undo: 0, viewport: 0, closed: false, fontsLoaded: [], fontsRejected: [] };
    var fonts = env.fonts || ['Inter|Regular'], loaded = {};
    var selectionCbs = [], uiHandler = null;
    function nid() { seq++; return '9:' + seq; }
    function parseVariant(name) { var o = {}; String(name).split(',').forEach(function (p) { var kv = p.split('='); if (kv.length === 2) o[kv[0].trim()] = kv[1].trim(); }); return Object.keys(o).length ? o : null; }
    function make(type, init) {
      var n = { id: (init && init.id) || nid(), type: type, name: type.charAt(0) + type.slice(1).toLowerCase() + ' ' + (seq), x: 0, y: 0, width: 100, height: 100, visible: true, locked: false, parent: null, reactions: [] };
      if (HAS_FILLS[type]) { n.fills = type === 'FRAME' || type === 'COMPONENT' ? [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, visible: true }] : (type === 'TEXT' ? [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, visible: true }] : [{ type: 'SOLID', color: { r: 0.85, g: 0.85, b: 0.85 }, visible: true }]); n.fillStyleId = ''; n.strokes = []; n.strokeWeight = 1; n.dashPattern = []; }
      if (type === 'FRAME' || type === 'COMPONENT' || type === 'COMPONENT_SET' || type === 'INSTANCE') { n.layoutMode = 'NONE'; n.cornerRadius = 0; }
      if (CONTAINER[type]) n.children = [];
      if (type === 'TEXT') {
        var chars = '', fsz = 12, fname = { family: 'Inter', style: 'Regular' };
        Object.defineProperty(n, 'characters', { enumerable: true, get: function () { return chars; }, set: function (v) { if (!loaded[fname.family + '|' + fname.style] && !n.__init) throw new Error('in set_characters: Cannot write to node with unloaded font "' + fname.family + ' ' + fname.style + '". Please call figma.loadFontAsync'); chars = String(v); n.width = Math.max(8, chars.length * fsz * 0.6); n.height = Math.round(fsz * 1.4 * (chars.split('\n').length)); } });
        Object.defineProperty(n, 'fontSize', { enumerable: true, get: function () { return fsz; }, set: function (v) { if (!loaded[fname.family + '|' + fname.style] && !n.__init) throw new Error('in set_fontSize: Cannot write to node with unloaded font'); fsz = v; } });
        Object.defineProperty(n, 'fontName', { enumerable: true, get: function () { return fname; }, set: function (v) { if (!loaded[v.family + '|' + v.style] && !n.__init) throw new Error('in set_fontName: font not loaded'); fname = v; } });
      }
      Object.defineProperty(n, 'absoluteTransform', { get: function () { var x = n.x, y = n.y, p = n.parent; while (p && p.type !== 'PAGE') { if (p.type !== 'GROUP') { x += p.x; y += p.y; } p = p.parent; } return [[1, 0, x], [0, 1, y]]; } });
      n.resize = function (w, h) { n.width = w; n.height = h; };
      var pd = {}; n.setPluginData = function (k, v) { pd[k] = String(v); }; n.getPluginData = function (k) { return pd[k] || ''; }; Object.defineProperty(n, '_pd', { value: pd });
      n.remove = function () { if (n.parent) { var a = n.parent.children, i = a.indexOf(n); if (i >= 0) a.splice(i, 1); } n.parent = null; delete byId[n.id]; };
      if (n.children) {
        n.appendChild = function (c) { if (c.parent) { var a = c.parent.children, i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } c.parent = n; n.children.push(c); };
        n.findAll = function (cb) { var out = []; (function w(ns) { ns.forEach(function (c) { if (!cb || cb(c)) out.push(c); if (c.children) w(c.children); }); })(n.children); return out; };
        n.findOne = function (cb) { return n.findAll(cb)[0] || null; };
      }
      if (type === 'COMPONENT') {
        Object.defineProperty(n, 'variantProperties', { get: function () { return n.parent && n.parent.type === 'COMPONENT_SET' ? parseVariant(n.name) : null; } });
        n.createInstance = function () { var inst = clone(n, 'INSTANCE'); inst.mainComponentId = n.id; page.appendChild(inst); return inst; };
      }
      if (type === 'COMPONENT_SET') Object.defineProperty(n, 'componentPropertyDefinitions', { get: function () { var d = {}; n.children.forEach(function (c) { var v = parseVariant(c.name) || {}; Object.keys(v).forEach(function (k) { d[k] = d[k] || { type: 'VARIANT', defaultValue: v[k], variantOptions: [] }; if (d[k].variantOptions.indexOf(v[k]) < 0) d[k].variantOptions.push(v[k]); }); }); return d; } });
      byId[n.id] = n; return n;
    }
    function clone(src, asType) {
      var c = make(asType || src.type); c.__init = true;
      ['name', 'x', 'y', 'width', 'height', 'visible', 'cornerRadius', 'fillStyleId', 'strokeWeight'].forEach(function (k) { if (k in src) c[k] = src[k]; });
      if (src.fills) c.fills = JSON.parse(JSON.stringify(src.fills)); if (src.strokes) c.strokes = JSON.parse(JSON.stringify(src.strokes));
      if (src.type === 'TEXT') { c.fontName = src.fontName; c.fontSize = src.fontSize; c.characters = src.characters; }
      delete c.__init;
      if (src.children) src.children.forEach(function (k) { c.appendChild(clone(k)); });
      return c;
    }
    function build(s, parent) {
      var n = make(s.type, { id: s.id }); n.__init = true;
      Object.keys(s).forEach(function (k) { if (k === 'children' || k === 'type' || k === 'id') return; if (k === 'pluginData') { Object.keys(s[k]).forEach(function (q) { n.setPluginData(q, s[k][q]); }); return; } if (k === 'fills' || k === 'strokes' || k === 'reactions') n[k] = JSON.parse(JSON.stringify(s[k])); else n[k] = s[k]; });
      if (n.type === 'TEXT' && !('width' in s)) n.characters = n.characters;
      if ('width' in s) n.width = s.width; if ('height' in s) n.height = s.height;
      delete n.__init;
      if (parent) parent.appendChild(n);
      (s.children || []).forEach(function (c) { build(c, n); });
      return n;
    }
    var root = { id: '0:0', type: 'DOCUMENT', name: spec.file || '示例文件', parent: null, children: [] };
    var page = make('PAGE', { id: '0:1' }); page.name = spec.page || '第 1 页'; page.parent = root; root.children.push(page);
    page.children = []; page.appendChild = function (c) { if (c.parent && c.parent.children) { var a = c.parent.children, i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } c.parent = page; page.children.push(c); };
    page.findAll = function (cb) { var out = []; (function w(ns) { ns.forEach(function (c) { if (!cb || cb(c)) out.push(c); if (c.children) w(c.children); }); })(page.children); return out; };
    page.findOne = function (cb) { return page.findAll(cb)[0] || null; };
    delete page.fills; delete page.resize;
    var selection = [];
    Object.defineProperty(page, 'selection', { get: function () { return selection.slice(); }, set: function (v) { selection = v.slice(); selectionCbs.forEach(function (f) { f(); }); } });
    (spec.nodes || []).forEach(function (s) { build(s, page); });
    // 新建的节点像 Figma 一样先放进当前页
    function created(type) { var n = make(type); page.appendChild(n); return n; }
    var figma = {
      mixed: MIXED, root: root, currentPage: page, command: env.command || '',
      showUI: function (html, opts) { log.ui.push({ show: true, opts: opts || {} }); if (env.onShowUI) env.onShowUI(html, opts); },
      ui: { postMessage: function (m) { log.ui.push(m); if (env.onUIMessage) env.onUIMessage(m); }, resize: function () {}, set onmessage(f) { uiHandler = f; }, get onmessage() { return uiHandler; } },
      notify: function (m) { log.notify.push(String(m)); if (env.onNotify) env.onNotify(String(m)); return { cancel: function () {} }; },
      closePlugin: function () { log.closed = true; if (env.onClose) env.onClose(); },
      on: function (ev, cb) { if (ev === 'selectionchange') selectionCbs.push(cb); },
      getNodeByIdAsync: function (id) { return Promise.resolve(id === page.id ? page : (byId[id] || null)); },
      loadFontAsync: function (f) { var k = f.family + '|' + f.style; if (fonts.indexOf(k) >= 0) { loaded[k] = 1; log.fontsLoaded.push(k); return Promise.resolve(); } log.fontsRejected.push(k); return Promise.reject(new Error('The font "' + f.family + ' ' + f.style + '" could not be loaded')); },
      createFrame: function () { return created('FRAME'); }, createText: function () { return created('TEXT'); }, createEllipse: function () { return created('ELLIPSE'); }, createRectangle: function () { return created('RECTANGLE'); },
      commitUndo: function () { log.undo++; }, viewport: { scrollAndZoomIntoView: function () { log.viewport++; } }
    };
    return { figma: figma, log: log, page: page, byId: byId, send: function (msg) { return Promise.resolve(uiHandler && uiHandler(msg)); }, select: function (ids) { page.selection = ids.map(function (i) { return byId[i]; }).filter(Boolean); } };
  }
  function serialize(page) {
    function s(n) { var o = { id: n.id, type: n.type, name: n.name, x: n.x, y: n.y, width: n.width, height: n.height, visible: n.visible, locked: n.locked, fillStyleId: n.fillStyleId, fills: n.fills, strokes: n.strokes, dashPattern: n.dashPattern, cornerRadius: n.cornerRadius, reactions: n.reactions }; if (n.type === 'TEXT') { o.characters = n.characters; o.fontSize = n.fontSize; } if (n._pd && Object.keys(n._pd).length) o.pluginData = Object.assign({}, n._pd); if (n.children) o.children = n.children.map(s); return o; }
    return page.children.map(s);
  }
  G.createMockFigma = createMockFigma; G.serializeMockPage = serialize;
})(typeof window !== 'undefined' ? window : globalThis);
