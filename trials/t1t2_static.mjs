// t1：@figma/plugin-typings + tsc 类型检查；t2：@figma/eslint-plugin-figma-plugins 规则检查。各带一个反向对照文件。
import { execSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const W = path.join(HERE, 'lint'); fs.mkdirSync(W, { recursive: true });
const run = (cmd) => { try { return { code: 0, out: execSync(cmd, { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; } catch (e) { return { code: e.status, out: String(e.stdout || '') + String(e.stderr || '') }; } };
const src = fs.readFileSync(path.join(HERE, '../plugin/code.ts'), 'utf8');
// 反向对照：故意写错属性名、用已废弃的同步 API、在 dynamic-page 下用 figma.root.findAll、读同步 getter
const neg = src + "\n// ---- 反向对照（故意写错） ----\nasync function badCalls(){\n  const a = figma.currentPage.selection[0];\n  const n1 = a.nmae;\n  const n2 = figma.getNodeById('1:2');\n  const all = figma.root.findAll(n => n.type === 'TEXT');\n  const inst = figma.currentPage.findOne(n => n.type === 'INSTANCE') as InstanceNode;\n  const mc = inst.mainComponent;\n  return [n1, n2, all, mc];\n}\nbadCalls();\n";
fs.writeFileSync(path.join(W, 'code.ts'), src); fs.writeFileSync(path.join(W, 'negative.ts'), neg);
const tsc = (f) => { fs.writeFileSync(path.join(W, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'es2017', lib: ['es2017'], strict: true, noEmit: true, typeRoots: ['../node_modules/@figma'], types: ['plugin-typings'] }, files: [f] })); const r = run('node_modules/.bin/tsc -p lint/tsconfig.json'); return { exit: r.code, errors: (r.out.match(/error TS\d+/g) || []).length, lines: r.out.split('\n').filter(Boolean).slice(0, 8) }; };
const t1 = { pass: tsc('code.ts'), negative: tsc('negative.ts') };
const typingsVer = JSON.parse(fs.readFileSync(path.join(HERE, 'node_modules/@figma/plugin-typings/package.json'), 'utf8')).version;
const lint = (f) => { fs.writeFileSync(path.join(W, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'es2017', lib: ['es2017'], strict: false, noEmit: true, typeRoots: ['../node_modules/@figma'], types: ['plugin-typings'] }, files: [f] })); fs.writeFileSync(path.join(W, 'eslint.config.mjs'), fs.readFileSync(path.join(HERE, 'eslint.config.mjs'), 'utf8').replace("'../plugin/tsconfig.json'", "'./tsconfig.json'").replace("from 'typescript-eslint'", "from '../node_modules/typescript-eslint/dist/index.js'").replace("from '@figma/eslint-plugin-figma-plugins'", "from '../node_modules/@figma/eslint-plugin-figma-plugins/dist/index.js'"));
  const r = run('cd lint && ../node_modules/.bin/eslint --format json ' + f); let j = []; try { j = JSON.parse(r.out.slice(r.out.indexOf('['))); } catch (e) { return { error: r.out.slice(0, 400) }; }
  const m = j[0].messages; return { errors: j[0].errorCount, warnings: j[0].warningCount, rules: m.map(x => (x.ruleId || '-') + ':' + x.line) }; };
const t2 = { pass: lint('code.ts'), negative: lint('negative.ts') };
const eslintVer = JSON.parse(fs.readFileSync(path.join(HERE, 'node_modules/@figma/eslint-plugin-figma-plugins/package.json'), 'utf8')).version;
const out = { at: new Date().toISOString(), t1: { tool: '@figma/plugin-typings ' + typingsVer + ' + typescript ' + JSON.parse(fs.readFileSync(path.join(HERE, 'node_modules/typescript/package.json'), 'utf8')).version, ...t1 }, t2: { tool: '@figma/eslint-plugin-figma-plugins ' + eslintVer + '（recommended）', ...t2 } };
out.summary = { tscErrors: t1.pass.errors, tscNegErrors: t1.negative.errors, lintProblems: (t2.pass.errors || 0) + (t2.pass.warnings || 0), lintNegRules: [...new Set((t2.negative.rules || []).map(x => x.split(':')[0]))] };
fs.writeFileSync(path.join(HERE, 't1t2_out.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary)); console.log(JSON.stringify(t1.negative.lines)); console.log(JSON.stringify(t2));
