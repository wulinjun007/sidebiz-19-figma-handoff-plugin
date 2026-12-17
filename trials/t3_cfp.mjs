// t3：用 create-figma-plugin 的 build-figma-plugin（--typecheck --minify）构建同一份插件源码，核对它生成的 manifest
import { execSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const P = path.join(HERE, 'cfp'); fs.mkdirSync(path.join(P, 'src'), { recursive: true });
const hand = JSON.parse(fs.readFileSync(path.join(HERE, '../plugin/manifest.json'), 'utf8'));
const pkg = { name: 'handoff-tidy-cfp', private: true, type: 'module', devDependencies: {}, scripts: { build: 'build-figma-plugin --typecheck --minify' },
  'figma-plugin': { editorType: hand.editorType, id: hand.id, name: hand.name, main: 'src/main.ts', documentAccess: hand.documentAccess, networkAccess: hand.networkAccess, menu: hand.menu.map(m => ({ name: m.name, main: 'src/main.ts' })) } };
// 注：create-figma-plugin 的 menu 写法是每项一个入口；这里三项指向同一入口，入口里仍按 figma.command 分支
fs.writeFileSync(path.join(P, 'package.json'), JSON.stringify(pkg, null, 2));
fs.writeFileSync(path.join(P, 'tsconfig.json'), JSON.stringify({ extends: '@create-figma-plugin/tsconfig', compilerOptions: { typeRoots: ['node_modules/@figma', 'node_modules/@types'] }, include: ['src/**/*.ts'] }, null, 2));
const src = fs.readFileSync(path.join(HERE, '../plugin/code.ts'), 'utf8');
fs.writeFileSync(path.join(P, 'src/main.ts'), 'export default function () {\n' + src + '\n}\n');
const sh = (c) => { try { return { code: 0, out: execSync(c, { cwd: P, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; } catch (e) { return { code: e.status, out: String(e.stdout || '') + String(e.stderr || '') }; } };
const inst = fs.existsSync(path.join(P, 'node_modules/@create-figma-plugin/build')) ? { code: 0, out: 'cached' } : sh('npm i --no-audit --no-fund -D @create-figma-plugin/build@4 @create-figma-plugin/tsconfig@4 @figma/plugin-typings typescript@5');
const t0 = Date.now(); const b = sh('npx build-figma-plugin --typecheck --minify'); const ms = Date.now() - t0;
const man = fs.existsSync(path.join(P, 'manifest.json')) ? JSON.parse(fs.readFileSync(path.join(P, 'manifest.json'), 'utf8')) : null;
const mainJs = man ? path.join(P, man.main) : null; const size = mainJs && fs.existsSync(mainJs) ? fs.statSync(mainJs).size : 0;
const same = man ? ['name', 'id', 'api', 'documentAccess'].map(k => [k, JSON.stringify(man[k]) === JSON.stringify(hand[k]) || (k === 'api' && man[k] === '1.0.0')]) : [];
// 反向对照：在入口里调用一个不存在的 API，--typecheck 应该让构建失败
fs.writeFileSync(path.join(P, 'src/main.ts'), 'export default function () {\n' + src + '\nfigma.currentPage.selectoin;\n}\n');
const bn = sh('npx build-figma-plugin --typecheck --minify');
fs.writeFileSync(path.join(P, 'src/main.ts'), 'export default function () {\n' + src + '\n}\n'); sh('npx build-figma-plugin --typecheck --minify');
const ver = JSON.parse(fs.readFileSync(path.join(P, 'node_modules/@create-figma-plugin/build/package.json'), 'utf8')).version;
const out = { at: new Date().toISOString(), tool: '@create-figma-plugin/build ' + ver, install: inst.code, build: { exit: b.code, ms, log: b.out.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter(Boolean).slice(-6) }, manifest: man, mainBytes: size, sameAsHand: same, negative: { exit: bn.code, log: bn.out.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter(l => /error|Error|selectoin/.test(l)).slice(0, 4) } };
out.summary = { buildExit: b.code, ms, mainBytes: size, menu: man ? (man.menu || []).length : 0, documentAccess: man ? man.documentAccess : null, sameFields: same.filter(x => x[1]).map(x => x[0]), negExit: bn.code };
fs.writeFileSync(path.join(HERE, 't3_out.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary)); console.log(JSON.stringify(out.build.log)); console.log(JSON.stringify(out.negative)); console.log(JSON.stringify(man).slice(0, 600));
