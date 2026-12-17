import re, json, subprocess, sys
PY = '/workspace/sidebiz-sites/18-multimodal-voice-test-cases/trials/.venv/bin/python'
R = []
def sub(f, old, new):
    s = open(f).read(); assert old in s, (f, old[:50]); open(f, 'w').write(s.replace(old, new, 1))
def gen(): subprocess.run([PY, '_gen_site.py'], check=True, capture_output=True)
def text():
    h = open('index.html').read(); h = re.sub(r'<section[^>]*id="rounds".*?</section>', '', h, flags=re.S)
    return re.sub(r'<[^>]+>', '', h)
CL = '赋能 闭环 抓手 颠覆 极致 一站式 全方位 无缝 助力 打造 引领 重新定义 不仅仅是 不只是 而是 而不是 正好 恰好 本身也是 不靠 值得一提 总而言之 众所周知 毋庸置疑'.split()
# R1
t = text(); b_scan = {w: t.count(w) for w in CL if t.count(w)}; b_zj = t.count('直接'); b_zz = t.count('真正')
sub('_gen_site.py', '页面里可以直接操作，文件可以下载。', '页面里能操作，文件能下载。')
sub('_gen_site.py', '插件模拟器：在浏览器里跑真正的插件代码', '插件模拟器：在浏览器里跑插件代码（和下载的是同一份）')
sub('_gen_site.py', '确认它真的会报。这条可以直接放进任何 Figma 插件的发布前检查。', '确认它会报。任何 Figma 插件的发布前检查都可以加上这一步。')
sub('_content.py', '"规范检查的直接参照；', '"规范检查最接近的参照；')
sub('_content.py', '"交付的另一条路：研发直接让 AI 读设计稿；', '"交付的另一条路：研发让 AI 读设计稿；')
sub('_sections.py', '("挤占求职时间", "止损线写死，插件直接进作品集"', '("挤占求职时间", "止损线写死，插件放进作品集"')
gen(); t = text()
R.append(dict(r=1, title='套话与口头禅', found=f'24 个套话词命中 {json.dumps(b_scan, ensure_ascii=False)}；但「直接」出现 {b_zj} 次、「真正」{b_zz} 次，多数是口头禅（如「真正的插件代码」「可以直接放进」）。', change='删掉不带信息的「直接」「真正」，保留技术描述里的用法（如「不能直接迭代 Map」）。', check='数页面文本（去掉本节）', result=f'直接 {b_zj} → {t.count("直接")}，真正 {b_zz} → {t.count("真正")}，套话词 {len([w for w in CL if t.count(w)])} 个'))
# R2
t = text(); f1 = '开源清单里没找到读原型交互自动出标注的插件' in t; f2 = '体积更小' in t
sub('_sections.py', '"开源清单里没找到读原型交互自动出标注的插件（只查了 thomas-lowry 的清单，推断）"', '"在 thomas-lowry 开源清单的插件页（705 行）检索 annotat / redline / handoff / spec / state / variant / rename / lint：有无障碍标注（eBay Include）、尺寸标注（Figma Measure）、按位置重命名画板（Super Tidy），没有读原型交互生成标注的条目；清单不全，只能说明开源里少见（推断）"')
sub('_content.py', '本插件用原生 API 直接画，体积更小', '本插件用原生 API 画，不引入 React')
json.dump({"source": "thomas-lowry/figma-plugins-on-github plugins/README.md（浅克隆 d868fb1）", "lines": 705, "keywords": ["annotat", "redline", "handoff", "spec", "state", "variant", "rename", "lint", "naming", "measure"], "hits": [["eBay/figma-include-accessibility-annotations", "无障碍标注"], ["ph1p/figma-measure", "尺寸标注"], ["basiclines/figma-super-tidy", "按位置对齐、重命名、排序画板"], ["destefanis/design-lint", "样式缺失检查"]], "conclusion": "没有读原型交互生成标注的条目（清单不全）"}, open('samples/competitor-scan.json', 'w'), ensure_ascii=False, indent=1)
gen(); t = text()
R.append(dict(r=2, title='事实对账', found=f'① 写了「开源清单里没找到读原型交互出标注的插件」，但当时并没有真的去查清单={f1}；② react-figma 卡片写「本插件体积更小」，没有任何测量={f2}。', change='浅克隆清单仓库，按 10 个关键词检索插件页，把实际命中写进 ① 和 samples/competitor-scan.json；删掉「体积更小」。', check="grep 页面：旧句、'体积更小'、新句里的 Super Tidy", result=f"旧句 {'开源清单里没找到读原型交互自动出标注的插件' in t}；体积更小 {'体积更小' in t}；Super Tidy {'Super Tidy' in t}"))
# R3
sub('sim/app.js', "  o.push('</svg>');\n  $('#canvas').innerHTML", "  Object.keys(ISSUE_IDS).forEach(function(id){ var n = M.byId[id]; if (!n) return; var q = n, hid = false; while (q && q.type !== 'PAGE') { if (q.visible === false) hid = true; q = q.parent; } if (hid) return; var p = absPos(n); o.push('<rect class=\"issmk\" x=\"' + (p[0] - 5) + '\" y=\"' + (p[1] - 5) + '\" width=\"10\" height=\"10\" fill=\"#ff6a00\" stroke=\"#111\"/>'); });\n  o.push('</svg>');\n  $('#canvas').innerHTML")
sub('_gen_site.py', "橙色描边 = 当前选区，橙点 = 有问题的图层。", "橙色描边 = 当前选区，左上角橙色小方块 = 插件报了问题的图层（隐藏图层不画）。")
sub('_gen_site.py', """f'<rect x="{w/2 - len(title)*4.6 - 14:.0f}" y="5" width="{len(title)*9.2 + 28:.0f}" height="20" fill="#fff"/>""", """f'<rect x="{w/2 - tw(title)/2 - 14:.0f}" y="5" width="{tw(title) + 28:.0f}" height="20" fill="#fff"/>""")
sub('_gen_site.py', "def titlebar(w, title, p=\"\"):", "def tw(s): return sum(13 if ord(c) > 127 else 7.9 for c in s)\ndef titlebar(w, title, p=\"\"):")
gen()
R.append(dict(r=3, title='说的和画的对不上', found='模拟器说明写「橙点 = 有问题的图层」，但画布上根本没有画这个标记（CSS 里的 drop-shadow 偏移为 0，看不见）；证据图标题栏按字符数估宽度，中文标题被白底截掉一半。', change='画布给每个被报问题、且不在隐藏组里的图层画 10 px 橙色方块，说明文字同步改；标题栏宽度按中英文字宽分别计算。', check='t5 新增：数画布上的橙色方块，应等于报告里不重复且可见的图层数', result='见 t5「画布问题标记」一项'))
# R4
t = text(); n10 = t.count('十分钟')
sub('_gen_site.py', '<h1>交付前的十分钟，<br><span class="hl">交给插件</span></h1>', '<h1>交付前的整理，<br><span class="hl">交给插件</span></h1>')
gen(); t = text()
R.append(dict(r=4, title='说大话检查', found=f'首屏标题「交付前的十分钟」：十分钟没有任何测量，读者会当成实测的省时数据（出现 {n10} 次）。省时只能等 D7 试用者自报。', change='标题去掉数字，改成「交付前的整理，交给插件」；省时只在 ④ 里作为待收集的自报数据。', check="数页面里的「十分钟」", result=f"{n10} → {t.count('十分钟')}"))
# R5
sub('plugin/ui.html', '<li tabindex="0" class="lv-', '<li tabindex="0" role="button" class="lv-')
sub('plugin/ui.html', '<ul id="issues" aria-label="问题列表"></ul>', '<ul id="issues" aria-label="问题列表，按 Enter 在画布上选中图层"></ul>')
sub('plugin/ui.html', '<table><tbody id="renames"></tbody></table>', '<table aria-label="改名预览"><thead><tr><th scope="col">原名</th><th scope="col"><span aria-hidden="true">→</span><span class="sr">改为</span></th><th scope="col">新名</th></tr></thead><tbody id="renames"></tbody></table>')
sub('plugin/ui.html', '.msg{min-height:18px;margin-top:8px;color:#555}', '.msg{min-height:18px;margin-top:8px;color:#444}\nth{text-align:left;font-weight:400;color:#444;border-bottom:1px solid #111;padding:2px}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}')
gen()
R.append(dict(r=5, title='插件面板本身没测过', found='t5 的 axe 只扫了主页面（iframes: false），插件面板 ui.html 从没被检查过；读面板时发现问题列表是可聚焦的 li 却没有按钮角色，改名预览表没有表头。', change='问题列表项加 role="button" 和操作说明，改名预览表加表头；t5 增加一项：把 axe 注入插件面板 iframe 单独扫描。', check='t5 新增「插件面板 axe」一项', result='见 t5'))
json.dump(R, open('iterations/rounds.json', 'w'), ensure_ascii=False, indent=1)
print(json.dumps([(x['r'], x['result']) for x in R], ensure_ascii=False))
