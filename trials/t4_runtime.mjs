// t4：在 Node 里用模拟的 Figma API 运行编译后的 plugin/code.js，期望值按示例文件手算（写在运行之前）
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const ROOT = path.join(HERE, '..');
const G = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'sim/mock-figma.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'sim/sample-doc.js'), 'utf8'), G);
const CODE = fs.readFileSync(path.join(ROOT, 'plugin/code.js'), 'utf8');
const checks = []; const ok = (name, pass, info = '') => { checks.push({ name, pass: !!pass, info: String(info).slice(0, 400) }); };
async function boot(env = {}) {
  const msgs = []; const m = G.createMockFigma(JSON.parse(JSON.stringify(G.SAMPLE_DOC)), { fonts: env.fonts || ['Inter|Regular'], command: env.command || '', onUIMessage: x => msgs.push(x) });
  if (env.select) m.select(env.select);
  const ctx = { figma: m.figma, __html__: '<html></html>', console }; vm.runInNewContext(CODE, ctx);
  await new Promise(r => setTimeout(r, 20)); return { m, msgs, last: t => msgs.filter(x => x.type === t).slice(-1)[0] };
}
const count = (arr, k) => arr.filter(x => x.rule === k).length;
// 1 首次扫描（整页）
let s = await boot(); let rep = s.last('report');
const by = rep.by; const want = { 'naming/default': 17, 'layer/hidden': 1, 'layout/grid': 2, 'color/unbound': 8, 'type/scale': 2, 'state/missing': 2, 'state/no-property': 1, 'layer/empty': 1 };
ok('整页扫描：8 类问题条数与手算一致（共 34 条）', Object.keys(want).every(k => by[k] === want[k]) && rep.issues.length === 34, JSON.stringify(by) + ' 共 ' + rep.issues.length);
ok('重命名计划：16 个默认名图层（锁定的 1 个、实例内部 1 个不动）', rep.renames.length === 16 && !rep.renames.some(r => r.id === '1:13' || r.id === '1:15'), rep.renames.length);
const map = Object.fromEntries(rep.renames.map(r => [r.id, r.to]));
ok('角色推断：屏幕 / 输入框 / 按钮 / 分隔线 / 隐藏组', map['1:1'] === 'screen/欢迎回来' && map['1:4'] === 'input/手机号' && map['1:6'] === 'btn/登录' && map['1:9'] === 'divider' && map['1:10'] === 'group/旧版提示' && map['2:1'] === 'screen/首页', JSON.stringify(map));
// 2 三种命名风格
await s.m.send({ type: 'scan', style: 'kebab' }); const k = Object.fromEntries(s.last('report').renames.map(r => [r.id, r.to]));
await s.m.send({ type: 'scan', style: 'bem' }); const b = Object.fromEntries(s.last('report').renames.map(r => [r.id, r.to]));
ok('命名风格：slash / kebab / BEM', k['1:6'] === 'btn-登录' && b['1:6'] === '欢迎回来__btn--登录' && b['1:1'] === '欢迎回来', k['1:6'] + ' | ' + b['1:6'] + ' | ' + b['1:1']);
// 3 应用重命名
await s.m.send({ type: 'scan', style: 'slash' }); await s.m.send({ type: 'rename-apply' });
const P = s.m.byId; const after = s.last('report');
ok('应用后：16 个改名，锁定图层、实例内部、自定义名都没变', s.last('done').count === 16 && P['1:13'].name === 'Rectangle 8' && P['1:15'].name === 'Text 9' && P['1:8'].name === 'link/忘记密码' && P['1:3'].name === 'title/副标题' && P['1:6'].name === 'btn/登录', s.last('done').count);
ok('应用后重扫：默认名只剩锁定的 1 个；commitUndo 被调用', count(after.issues, 'naming/default') === 1 && s.m.log.undo >= 1, count(after.issues, 'naming/default'));
// 4 网格改成 8
await s.m.send({ type: 'scan', grid: 8 }); const g8 = count(s.last('report').issues, 'layout/grid');
ok('网格改为 8：越界条数（手算 11）', g8 === 11, g8);
await s.m.send({ type: 'scan', grid: 4 });
// 5 状态表
const nBefore = s.m.page.children.length; await s.m.send({ type: 'state-table' }); const st = s.last('done');
const tables = s.m.page.children.filter(n => /^状态表\//.test(n.name)); const tb = tables[0];
const ph = tb ? tb.children.filter(n => /^缺失\//.test(n.name)) : []; const inst = tb ? tb.children.filter(n => n.type === 'INSTANCE') : [];
ok('状态表：只给有 State 属性的组件集生成 1 张；5 个已有状态做成实例、5 个缺失状态做成橙色虚线占位', tables.length === 1 && st.count === 1 && st.missing === 5 && ph.length === 5 && inst.length === 5 && ph.every(p => p.dashPattern.length === 2), JSON.stringify({ tables: tables.length, missing: st.missing, ph: ph.length, inst: inst.length }));
ok('状态表放在组件集右侧 80 px，不压住原图层', tb && tb.x === 0 + 420 + 80 && tb.y === 960, tb && tb.x + ',' + tb.y);
ok('中文字体加载失败时退回 Inter，不报错', s.m.log.fontsRejected.includes('Noto Sans SC|Regular') && s.m.log.fontsLoaded.includes('Inter|Regular') && !s.msgs.some(x => x.type === 'error'), JSON.stringify(s.m.log.fontsRejected));
// 6 交互标注
await s.m.send({ type: 'annotate' }); const an = s.last('done');
const cards = s.m.page.children.filter(n => /^交互标注\//.test(n.name)); const marks = s.m.page.children.filter(n => /^标注点\//.test(n.name));
const txt = cards.map(c => c.children.map(t => t.characters).join('\n')).join('\n');
ok('交互标注：2 张卡（登录页、首页）、3 个标注点', cards.length === 2 && marks.length === 3 && an.count === 3, cards.length + '/' + marks.length);
ok('标注文字：触发、目标（用改名后的名字）、过渡、时长、缓动', /点击 → 跳转到「screen\/首页」 · 智能动画 300 ms · 缓出/.test(txt) && /点击 → 打开浮层「box\/找回密码」 · 溶解 200 ms · 缓入缓出/.test(txt) && /点击 → 返回上一页/.test(txt), txt.replace(/\n/g, ' ｜ ').slice(0, 300));
ok('标注点落在触发图层的绝对坐标上', (() => { const m1 = marks[0]; return m1 && m1.x === 24 + 0 - 10 && m1.y === 276 - 10; })(), marks[0] && marks[0].x + ',' + marks[0].y);
// 7 反向场景
let s2 = await boot({ select: ['2:1'] }); let r2 = s2.last('report');
ok('只选「首页」：重命名范围缩到 3 个，扫描范围是选区', r2.renames.length === 3 && r2.scope === 'selection', r2.renames.length + ' ' + r2.scope);
let s3 = await boot({ select: ['5:1'] }); await s3.m.send({ type: 'state-table' }); const d3 = s3.last('done');
ok('只选没有 State 属性的组件集：不生成状态表，给出原因', d3.count === 0 && /State/.test(d3.msg) && !s3.m.page.children.some(n => /^状态表/.test(n.name)), d3.msg);
let s4 = await boot({ select: ['6:1'] }); await s4.m.send({ type: 'annotate' }); const d4 = s4.last('done');
ok('选区里没有原型交互：不生成标注', d4.count === 0 && /没有/.test(d4.msg), d4.msg);
let s5 = await boot({ fonts: [] }); await s5.m.send({ type: 'state-table' });
ok('一个字体都加载不了：报错消息回到面板，插件不崩', s5.msgs.some(x => x.type === 'error' && /could not be loaded/.test(x.message)), JSON.stringify(s5.msgs.filter(x => x.type === 'error')).slice(0, 160));
// 8 模拟器本身的反向对照：不加载字体直接写文字，模拟器应抛错（和 Figma 一致）
let threw = false; try { const m = G.createMockFigma({ nodes: [] }, {}); const t = m.figma.createText(); t.characters = 'x'; } catch (e) { threw = /unloaded font/.test(String(e)); }
ok('模拟器反向对照：未加载字体就写 characters 会抛错', threw);
let noSync = false; try { const m = G.createMockFigma({ nodes: [] }, {}); m.figma.getNodeById('1:1'); } catch (e) { noSync = true; }
ok('模拟器不提供已废弃的同步 getNodeById（dynamic-page 下不可用）', noSync);
// 9 命令入口
let s6 = await boot({ command: 'state-table' }); await new Promise(r => setTimeout(r, 30));
ok('菜单命令 state-table 直接生成状态表', s6.m.page.children.some(n => /^状态表\//.test(n.name)) && s6.m.log.notify.some(x => /状态表/.test(x)), s6.m.log.notify.join(' | '));
const summary = { checks: checks.length, passed: checks.filter(c => c.pass).length, issues: rep.issues.length, renames: rep.renames.length, missingStates: st.missing, annotations: an.count };
fs.writeFileSync(path.join(HERE, 't4_out.json'), JSON.stringify({ at: new Date().toISOString(), summary, checks, firstReportBy: by, renames: rep.renames }, null, 1));
console.log(JSON.stringify(summary)); for (const c of checks) if (!c.pass) console.log('FAIL', c.name, '→', c.info);
