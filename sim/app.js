/* 方向 19 · 浏览器里的插件模拟器：用模拟的 Figma API 运行真正的 plugin/code.js，插件面板就是 plugin/ui.html */
(function(){
'use strict';
var $ = function(s){ return document.querySelector(s); };
var esc = function(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
var CODE = '', UI = '', M = null, frame = null, STACK = [], LOG = [], LAST = null, SEL = null, ISSUE_IDS = {};
var SIM = window.SIM = { ready: false, log: LOG };
function lum(f){ if (!f || !f.length || f[0].type !== 'SOLID' || f[0].visible === false) return null; var c = f[0].color; return { l: 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, orange: c.r > 0.85 && c.g > 0.3 && c.g < 0.55 && c.b < 0.15 }; }
function pat(f){ var v = lum(f); if (!v) return 'none'; if (v.orange) return '#ff6a00'; if (v.l > 0.97) return '#fff'; if (v.l > 0.88) return 'url(#d1)'; if (v.l > 0.7) return 'url(#d2)'; if (v.l > 0.4) return 'url(#d3)'; return '#111'; }
function absPos(n){ var t = n.absoluteTransform; return [t[0][2], t[1][2]]; }
function bounds(){ var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; M.page.children.forEach(function(n){ var p = absPos(n); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0] + n.width); y1 = Math.max(y1, p[1] + n.height); }); return [x0 - 40, y0 - 40, x1 - x0 + 80, y1 - y0 + 80]; }
function draw(){
  var b = bounds(), o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + b.join(' ') + '" class="canvas-svg" role="img" aria-label="示例设计文件的画布：' + M.page.children.length + ' 个顶层图层，点击图层可选中">'];
  o.push('<defs><pattern id="d1" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff"/><rect width="1" height="1" fill="#111"/></pattern><pattern id="d2" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#fff"/><rect width="1" height="1" fill="#111"/></pattern><pattern id="d3" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#111"/><rect width="1" height="1" fill="#fff"/></pattern></defs>');
  o.push('<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" fill="#fff"/>');
  (function w(ns, hidden){ ns.forEach(function(n){
    var p = absPos(n), hid = hidden || n.visible === false, sel = SEL && SEL.indexOf(n.id) >= 0;
    var attrs = ' data-id="' + esc(n.id) + '" class="nd' + (hid ? ' hid' : '') + (sel ? ' sel' : '') + (ISSUE_IDS[n.id] ? ' iss' : '') + '"';
    if (n.type === 'TEXT') o.push('<text' + attrs + ' x="' + p[0] + '" y="' + (p[1] + n.fontSize) + '" font-size="' + n.fontSize + '" fill="' + (lum(n.fills) && lum(n.fills).l > 0.9 ? '#fff' : '#111') + '">' + esc(n.characters.split('\n')[0]) + '</text>');
    else if (n.type === 'ELLIPSE') o.push('<circle' + attrs + ' cx="' + (p[0] + n.width / 2) + '" cy="' + (p[1] + n.height / 2) + '" r="' + n.width / 2 + '" fill="#ff6a00" stroke="#111"/>');
    else if (n.type !== 'GROUP') {
      var st = n.strokes && n.strokes.length ? (lum(n.strokes) && lum(n.strokes).orange ? '#ff6a00' : '#111') : (n.type === 'COMPONENT_SET' ? '#111' : (n.parent && n.parent.type === 'PAGE' ? '#111' : 'none'));
      o.push('<rect' + attrs + ' x="' + p[0] + '" y="' + p[1] + '" width="' + n.width + '" height="' + Math.max(n.height, 1) + '" rx="' + Math.min(n.cornerRadius || 0, 16) + '" fill="' + pat(n.fills) + '" stroke="' + st + '"' + (n.dashPattern && n.dashPattern.length ? ' stroke-dasharray="4 4"' : '') + (n.type === 'COMPONENT_SET' ? ' stroke-dasharray="6 3"' : '') + '/>');
      if (n.parent && n.parent.type === 'PAGE') o.push('<text x="' + p[0] + '" y="' + (p[1] - 8) + '" font-size="13" fill="#111" class="lbl">' + esc(n.name) + '</text>');
    }
    if (n.children) w(n.children, hid);
  }); })(M.page.children, false);
  Object.keys(ISSUE_IDS).forEach(function(id){ var n = M.byId[id]; if (!n) return; var q = n, hid = false; while (q && q.type !== 'PAGE') { if (q.visible === false) hid = true; q = q.parent; } if (hid) return; var p = absPos(n); o.push('<rect class="issmk" x="' + (p[0] - 5) + '" y="' + (p[1] - 5) + '" width="10" height="10" fill="#ff6a00" stroke="#111"/>'); });
  o.push('</svg>');
  $('#canvas').innerHTML = o.join('');
  $('#selInfo').textContent = SEL && SEL.length ? '选区：' + SEL.map(function(id){ var n = M.byId[id]; return n ? n.name : id; }).join('、') : '选区：无（插件按整页处理）';
  $('#layerCount').textContent = M.page.findAll().length + ' 个图层';
}
function logLine(dir, m){ LOG.push({ dir: dir, type: m.type || m.show && 'showUI' || '?', at: Date.now() }); var el = $('#msglog'); var li = document.createElement('li'); li.textContent = (dir === 'up' ? 'UI → code　' : 'code → UI　') + (m.type || 'showUI') + (m.count != null ? '（' + m.count + '）' : '') + (m.issues ? '（问题 ' + m.issues.length + '、改名 ' + m.renames.length + '）' : ''); el.insertBefore(li, el.firstChild); while (el.children.length > 8) el.removeChild(el.lastChild); }
function toast(t){ var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function(){ el.hidden = true; }, 3200); }
function boot(spec){
  M = createMockFigma(spec, {
    fonts: ['Inter|Regular', 'Noto Sans SC|Regular'],
    onShowUI: function(){ frame.srcdoc = UI; },
    onUIMessage: function(m){ if (m.type === 'report') { LAST = m; ISSUE_IDS = {}; m.issues.forEach(function(i){ ISSUE_IDS[i.id] = 1; }); } logLine('down', m); if (frame.contentWindow) frame.contentWindow.postMessage({ pluginMessage: m }, '*'); setTimeout(draw, 0); },
    onNotify: function(t){ toast(t); }, onClose: function(){ toast('插件已关闭（模拟器里点「重置」可重新打开）'); }
  });
  SEL = null; SIM.mock = M; SIM.figma = M.figma;
  var queued = [];
  frame.onload = function(){ var m = M.log.ui.filter(function(x){ return x.type; }); var last = m.filter(function(x){ return x.type === 'report'; }).slice(-1)[0]; if (last) frame.contentWindow.postMessage({ pluginMessage: last }, '*'); SIM.ready = true; };
  new Function('figma', '__html__', CODE + '\n//# sourceURL=plugin/code.js')(M.figma, UI);
  draw();
}
function snapshot(){ STACK.push(JSON.stringify({ file: M.figma.root.name, page: M.page.name, nodes: serializeMockPage(M.page) })); if (STACK.length > 20) STACK.shift(); $('#undo').disabled = false; }
window.addEventListener('message', function(e){
  if (!frame || e.source !== frame.contentWindow || !e.data || !e.data.pluginMessage) return;
  var m = e.data.pluginMessage; logLine('up', m);
  if (/^(rename-apply|state-table|annotate)$/.test(m.type)) snapshot();
  M.send(m).then(function(){ if (m.type === 'select') { SEL = M.page.selection.map(function(n){ return n.id; }); } draw(); });
});
function selectId(id, add){ var cur = add && SEL ? SEL.slice() : []; var i = cur.indexOf(id); if (i >= 0) cur.splice(i, 1); else cur.push(id); M.select(cur); SEL = cur; draw(); }
SIM.select = function(ids){ M.select(ids); SEL = ids.slice(); draw(); };
SIM.send = function(m){ if (/^(rename-apply|state-table|annotate)$/.test(m.type)) snapshot(); return M.send(m).then(draw); };
SIM.reset = function(){ STACK.length = 0; $('#undo').disabled = true; SIM.ready = false; boot(JSON.parse(JSON.stringify(window.SAMPLE_DOC))); };
SIM.undo = function(){ var s = STACK.pop(); if (!s) return; $('#undo').disabled = !STACK.length; SIM.ready = false; boot(JSON.parse(s)); toast('已撤销上一步（插件重新载入）'); };
SIM.last = function(){ return LAST; };
SIM.uiFrame = function(){ return frame; };
function init(){
  frame = $('#pluginFrame');
  $('#canvas').addEventListener('click', function(e){ var t = e.target.closest('[data-id]'); if (!t) { M.select([]); SEL = null; draw(); return; } var n = M.byId[t.dataset.id]; while (n && n.parent && n.parent.type !== 'PAGE' && !e.altKey && n.parent.type !== 'COMPONENT_SET') n = n.parent; selectId(n.id, e.shiftKey); });
  $('#clearSel').onclick = function(){ M.select([]); SEL = null; draw(); };
  $('#reset').onclick = SIM.reset; $('#undo').onclick = SIM.undo;
  Promise.all([fetch('plugin/code.js').then(function(r){ return r.text(); }), fetch('plugin/ui.html').then(function(r){ return r.text(); })]).then(function(a){ CODE = a[0]; UI = a[1]; SIM.codeBytes = CODE.length; boot(JSON.parse(JSON.stringify(window.SAMPLE_DOC))); })
    .catch(function(err){ $('#canvas').innerHTML = '<p class="empty">没能读到 plugin/code.js（' + esc(err) + '）。用本地文件直接打开时浏览器会拦截读取，请用 http 服务打开。</p>'; });
}
var bn = function(){
  var root = $('#branch'); if (!root) return; var btns = root.querySelectorAll('.tabs button[data-b]'), cur = 'n', timer = null, NOTE = window.BRANCH_NOTE || {};
  function show(b){ cur = b; btns.forEach(function(x){ var on = x.dataset.b === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    root.querySelectorAll('.e').forEach(function(e){ e.classList.toggle('on', e.classList.contains(b)); }); root.querySelectorAll('.nd').forEach(function(n){ var k = n.dataset.n, on = [].some.call(root.querySelectorAll('.e.' + b), function(e){ return e.dataset.a === k || e.dataset.b === k; }); n.classList.toggle('on', on); }); $('#branchNote').textContent = NOTE[b] || ''; }
  btns.forEach(function(x){ x.addEventListener('click', function(){ show(x.dataset.b); }); });
  $('#stepBtn').addEventListener('click', function(){ var es = root.querySelectorAll('.e.' + cur), i = 0; clearInterval(timer); root.querySelectorAll('.e').forEach(function(e){ e.classList.remove('on'); }); timer = setInterval(function(){ if (i >= es.length) return clearInterval(timer); es[i++].classList.add('on'); }, 450); });
  show('n');
};
document.querySelectorAll('img[data-img]').forEach(function(im){ var d = (window.IMG || {})[im.dataset.img]; if (d) im.src = d; });
init(); bn();
})();
