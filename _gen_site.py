# -*- coding: utf-8 -*-
import json, html, base64, sys, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from _content import R as RAW_REPOS, EXCLUDED
from _sections import S, RISKS, MODELS, EXTRA
E = html.escape
C = dict(ink="#111111", paper="#ffffff", g1="#e6e6e6", g2="#bdbdbd", muted="#555555", orange="#ff6a00")
MONO = "JetBrains Mono,DejaVu Sans Mono,Consolas,ui-monospace,monospace"
SANS = "PingFang SC,Noto Sans SC,Noto Sans CJK SC,Microsoft YaHei,sans-serif"
def J(p):
    f = ROOT/p
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
RAWJ = J("samples/raw-info.json"); RAWI = {x["name"]: x for x in RAWJ["repos"]}
T12 = J("trials/t1t2_out.json"); T3 = J("trials/t3_out.json"); T4 = J("trials/t4_out.json"); T5 = J("trials/t5_out.json"); FR = J("trials/first_run_findings.json")
T12S, T3S, T4S, T5S = T12.get("summary", {}), T3.get("summary", {}), T4.get("summary", {}), T5.get("summary", {})
ROUNDS = J("iterations/rounds.json") or []
MAN = json.loads((ROOT/"plugin/manifest.json").read_text(encoding="utf-8"))
def sh(t):  # 上海时间
    from datetime import datetime, timedelta, timezone
    try: return datetime.fromisoformat(t.replace("Z", "+00:00")).astimezone(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M:%S")
    except Exception: return t
repos = []
for r in RAW_REPOS:
    name, fit, collab, track, maint, status, mech, borrow, where, ev, cmd, ctrl, lic_note = r
    ri = RAWI[name]; info = ri["info"]; cm = ri["commit"]
    lic = info.get("license") or "未声明"
    if lic.startswith("其他") or lic == "未查到": lic = "未查到" if lic == "未查到" else lic
    repos.append(dict(name=name, sha=cm["sha"][:7], date=sh(cm["date"])[:10], stars=info["stars"], lic=lic, lic_note=lic_note, archived=info.get("archived"),
                      fit=fit, collab=collab, track=track, maint=maint, score=fit+collab+track+maint, status=status, mech=mech, borrow=borrow, where=where, ev=ev, cmd=cmd, ctrl=ctrl))
repos.sort(key=lambda x: (-x["score"], -x["stars"]))
for i, r in enumerate(repos, 1): r["rank"] = i
QF, QT = sh(RAWJ.get("queriedFrom", "")), sh((RAWJ.get("retry") or {}).get("to", RAWJ.get("queriedTo", "")))
(ROOT/"samples"/"ranked-repos.json").write_text(json.dumps(repos, ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT/"samples"/"verified-repos.json").write_text(json.dumps({"queried": QF + " – " + QT[11:], "tz": "Asia/Shanghai", "included": [{k: r[k] for k in ("rank", "name", "stars", "lic", "sha", "date", "score", "status")} for r in repos], "excluded": EXCLUDED}, ensure_ascii=False, indent=1), encoding="utf-8")

def wrap(t, n):
    toks = re.findall(r'[A-Za-z0-9_.\-/+:()=×@]+ ?|.', t); out, cur, w = [], "", 0.0
    for tk in toks:
        tw = sum(0.56 if ord(c) < 128 else 1 for c in tk)
        if w + tw > n and cur: out.append(cur.rstrip()); cur, w = "", 0.0
        cur += tk; w += tw
    if cur: out.append(cur.rstrip())
    return out
def DEFS(p=""):
    return (f'<defs><pattern id="{p}d1" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff"/><rect width="1" height="1" fill="#111"/></pattern>'
            f'<pattern id="{p}d2" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#fff"/><rect width="1" height="1" fill="#111"/></pattern>'
            f'<pattern id="{p}d3" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#111"/><rect width="1" height="1" fill="#fff"/></pattern>'
            f'<pattern id="{p}st" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff"/><rect width="4" height="1" fill="#111"/></pattern></defs>')
def chip(status):
    if status == "实测通过": return ("#111", "#fff", "#111")
    if status == "实测受限": return (C["orange"], "#111", "#111")
    return ("#fff", "#111", "#111")
def tw(s): return sum(13 if ord(c) > 127 else 7.9 for c in s)
def titlebar(w, title, p=""):
    return (f'<rect x="0" y="0" width="{w}" height="30" fill="url(#{p}st)" stroke="#111" stroke-width="2"/><rect x="10" y="8" width="14" height="14" fill="#fff" stroke="#111" stroke-width="2"/>'
            f'<rect x="{w/2 - tw(title)/2 - 14:.0f}" y="5" width="{tw(title) + 28:.0f}" height="20" fill="#fff"/><text x="{w/2}" y="20" text-anchor="middle" font-size="13" font-weight="700" fill="#111" font-family="{MONO}">{E(title)}</text>')
def repo_svg(r):
    lanes = [x.split("：", 1)[-1] for x in r["where"].split(" / ")]; heads = ["插件开发", "规范检查", "状态与标注", "交付研发"]
    bg, fg, bd = chip(r["status"])
    g = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 300" role="img" aria-label="{E(r["name"])} 在插件流程中的位置" font-family="{SANS}">', DEFS(),
         '<rect width="720" height="300" fill="#fff" stroke="#111" stroke-width="2"/>', titlebar(720, f'{r["rank"]:02d} {r["name"]}'),
         f'<text x="706" y="50" fill="{C["muted"]}" font-size="12" text-anchor="end" font-family="{MONO}">{r["sha"]} · {r["date"]}</text>']
    for k in range(4):
        x = 16 + k * 176; on = lanes[k] != "—"
        g.append(f'<rect x="{x+3}" y="67" width="160" height="104" fill="#111"/><rect x="{x}" y="64" width="160" height="104" fill="{"#fff" if on else "url(#d1)"}" stroke="#111" stroke-width="2"/>')
        g.append(f'<rect x="{x}" y="64" width="160" height="22" fill="{C["orange"] if on else "#fff"}" stroke="#111" stroke-width="2"/><text x="{x+10}" y="80" fill="#111" font-size="12" font-weight="700">{k+1} {heads[k]}</text>')
        for j, ln in enumerate(wrap(lanes[k], 11.5)[:4]):
            g.append(f'<text x="{x+10}" y="{104+j*16}" fill="#111" font-size="12">{E(ln)}</text>')
    cx = 16
    for c in r["ctrl"]:
        w = 16 + sum(7.4 if ord(ch) < 128 else 12 for ch in c)
        g.append(f'<rect x="{cx}" y="184" width="{w:.0f}" height="22" fill="#fff" stroke="#111" stroke-width="1.5" stroke-dasharray="2 2"/><text x="{cx+8}" y="199" fill="#111" font-size="12" font-family="{MONO}">{E(c)}</text>'); cx += w + 8
    bx = 16
    for lab, v, mx in [("适配", r["fit"], 40), ("协同", r["collab"], 30), ("追踪", r["track"], 20), ("维护", r["maint"], 10)]:
        cells = 12; on = round(cells * v / mx)
        g.append(f'<text x="{bx}" y="232" fill="#111" font-size="11">{lab} {v}/{mx}</text>')
        for q in range(cells): g.append(f'<rect x="{bx + q*10}" y="238" width="8" height="10" fill="{"#111" if q < on else "url(#d1)"}"/>')
        bx += 136
    g.append(f'<text x="592" y="250" fill="#111" font-size="28" font-weight="700" font-family="{MONO}">{r["score"]}</text><rect x="562" y="262" width="142" height="26" fill="{bg}" stroke="{bd}" stroke-width="2"/><text x="633" y="280" fill="{fg}" font-size="13" font-weight="700" text-anchor="middle">{E(r["status"])}</text>')
    g.append(f'<text x="16" y="284" fill="{C["muted"]}" font-size="11">★{r["stars"]:,} · {E(r["lic"])}</text></svg>')
    return "\n".join(g)
(ROOT/"diagrams").mkdir(exist_ok=True)
for f in (ROOT/"diagrams").glob("repo-*.svg"): f.unlink()
for r in repos: (ROOT/"diagrams"/f"repo-{r['rank']:02d}.svg").write_text(repo_svg(r), encoding="utf-8")

# 证据图：每条规则的条数——运行前手算 / 首轮运行 / 修复后
RULES = [("naming/default", "默认名"), ("layout/grid", "网格"), ("color/unbound", "颜色未绑定"), ("type/scale", "字号阶梯"), ("layer/hidden", "隐藏"), ("state/missing", "缺状态"), ("state/no-property", "无状态属性"), ("layer/empty", "空 Frame")]
HAND = {"naming/default": 17, "layer/hidden": 1, "layout/grid": 2, "color/unbound": 8, "type/scale": 2, "state/missing": 2, "state/no-property": 1, "layer/empty": 1}
FIRST = {"naming/default": 17, "layout/grid": 10, "color/unbound": 8, "type/scale": 2, "layer/hidden": 1, "state/missing": 2, "state/no-property": 1, "layer/empty": 1}
def evidence_svg():
    AFTER = T4.get("firstReportBy", {})
    W, H, L, T, PW, PH = 760, 360, 130, 56, 600, 240; mx = 18
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="示例文件 8 类规则的问题条数：运行前手算、首轮运行、修复后。首轮网格规则多报 8 条，修复后与手算一致" font-family="{SANS}">', DEFS("e"),
         f'<rect width="{W}" height="{H}" fill="#fff" stroke="#111" stroke-width="2"/>', titlebar(W, "t4 规则条数：手算 / 首轮 / 修复后", "e")]
    bh = PH / len(RULES)
    for i, (k, lab) in enumerate(RULES):
        y = T + i * bh
        o.append(f'<text x="{L-10}" y="{y+bh/2+4:.0f}" text-anchor="end" font-size="12" fill="#111">{E(lab)}</text>')
        for j, (src, fill) in enumerate([(HAND, "url(#ed1)"), (FIRST, "#111"), (AFTER, C["orange"])]):
            v = src.get(k, 0); w = PW * v / mx
            o.append(f'<rect x="{L}" y="{y+3+j*8:.0f}" width="{max(w,1):.0f}" height="7" fill="{fill}" stroke="#111" stroke-width="1"/><text x="{L+w+6:.0f}" y="{y+10+j*8:.0f}" font-size="9" fill="#111" font-family="{MONO}">{v}</text>')
    ly = H - 22
    for j, (lab, fill) in enumerate([("运行前手算", "url(#ed1)"), ("首轮运行", "#111"), ("修复后", C["orange"])]):
        o.append(f'<rect x="{L + j*150}" y="{ly-10}" width="14" height="10" fill="{fill}" stroke="#111"/><text x="{L + j*150 + 20}" y="{ly}" font-size="12" fill="#111">{lab}</text>')
    o.append(f'<text x="{W-14}" y="{ly}" text-anchor="end" font-size="11" fill="{C["muted"]}">合计 34 / 42 / {sum(AFTER.values()) if AFTER else "-"}</text></svg>')
    return "".join(o)
(ROOT/"media"/"rule-counts.svg").write_text(evidence_svg(), encoding="utf-8")

NODES = {"sel":(20,150,"选范围|选区或整页"),"scan":(170,150,"跑规则|8 类检查"),"pre":(320,150,"预览|改名 / 缺状态"),"app":(470,150,"写入图层|命名·状态表·标注"),
         "undo":(620,150,"可撤销|commitUndo"),"out":(800,150,"交付研发|规范名 + 标注"),
         "fp":(320,40,"发现误报|如 390 宽画板"),"tune":(470,40,"调规则|网格·字号·例外"),
         "err":(470,270,"真实导入报错|你截图给我"),"fix":(620,270,"模拟器复现|tsc + eslint 回归")}
EDGES = [("sel","scan","n t r"),("scan","pre","n r"),("pre","app","n t"),("app","undo","n t"),("undo","out","n t r"),
         ("scan","fp","t"),("fp","tune","t"),("tune","app","t"),("pre","err","r"),("err","fix","r"),("fix","undo","r")]
NOTE = {"n":"正常执行：选范围（选区或整页）→ 跑 8 类规则 → 预览改名和缺失状态 → 写入图层（命名、状态表、标注）→ 每步都能撤销 → 交付研发。",
        "t":"规则误报：扫描结果里出现明显不该报的（t4 首轮把 390 宽的手机画板报成不在网格上）→ 调规则或加例外 → 再写入。",
        "r":"真实导入报错：模拟器通过但你在 Figma 里报错 → 截图给我 → 在模拟器里复现、改代码 → tsc + eslint + 模拟器回归 → 再交给你。"}
(ROOT/"sim"/"branch-note.js").write_text("window.BRANCH_NOTE=" + json.dumps(NOTE, ensure_ascii=False) + ";\n", encoding="utf-8")
def branch_svg():
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 340" role="img" aria-label="正常执行 / 规则误报 / 真实导入报错 三分支总图" class="branch-svg" font-family="{SANS}">', DEFS("b"), '<rect width="960" height="340" fill="url(#bd1)"/>']
    for a, b, cls in EDGES:
        x1, y1, _ = NODES[a]; x2, y2, _ = NODES[b]
        if y1 == y2: X1, Y1, X2, Y2 = x1+120, y1+20, x2, y2+20
        elif y2 < y1: X1, Y1, X2, Y2 = x1+60, y1, x2+60, y2+40
        else:
            if y1 < 150: X1, Y1, X2, Y2 = x1+60, y1+40, x2+60, y2
            elif y1 == 150: X1, Y1, X2, Y2 = x1+60, y1+40, x2+60, y2
            else: X1, Y1, X2, Y2 = x1+60, y1, x2+60, y2+40
        if a == "tune": X1, Y1, X2, Y2 = x1+60, y1+40, x2+60, y2
        if a == "fix": X1, Y1, X2, Y2 = x1+60, y1, x2+60, y2+40
        o.append(f'<line class="e {cls}" data-a="{a}" data-b="{b}" x1="{X1}" y1="{Y1}" x2="{X2}" y2="{Y2}" stroke="#111" stroke-width="2" stroke-dasharray="4 3"/>')
    for k, (x, y, t) in NODES.items():
        o.append(f'<g class="nd" data-n="{k}"><rect x="{x+4}" y="{y+4}" width="120" height="40" fill="#111"/><rect x="{x}" y="{y}" width="120" height="40" fill="#fff" stroke="#111" stroke-width="2"/>')
        for j, ln in enumerate(t.split("|")[:2]):
            o.append(f'<text x="{x+60}" y="{y+17+j*15}" font-size="11.5" text-anchor="middle" fill="#111" font-weight="{700 if j == 0 else 400}">{E(ln)}</text>')
        o.append('</g>')
    o.append('</svg>'); return "".join(o)
def score_chart():
    h = 26 * len(repos) + 40
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 {h}" role="img" aria-label="20 个项目加权得分" font-family="{SANS}">', DEFS("s"), f'<rect width="760" height="{h}" fill="#fff"/>']
    for i, r in enumerate(repos):
        y = 12 + i * 26; bg, fg, bd = chip(r["status"]); n = round(r["score"] / 2)
        o.append(f'<text x="270" y="{y+13}" font-size="12" text-anchor="end" fill="#111" font-family="{MONO}">{E(r["name"])}</text>')
        for q in range(n): o.append(f'<rect x="{280 + q*8}" y="{y+3}" width="7" height="13" fill="{"#111" if r["status"] == "实测通过" else ("url(#sd2)" if r["status"] == "文档核验" else C["orange"])}"/>')
        o.append(f'<text x="{288 + n*8}" y="{y+14}" font-size="12" font-weight="700" fill="#111" font-family="{MONO}">{r["score"]}</text>')
    ly = h - 12
    o.append(f'<rect x="280" y="{ly-10}" width="12" height="12" fill="#111"/><text x="298" y="{ly}" font-size="11" fill="#111">实测通过</text><rect x="370" y="{ly-10}" width="12" height="12" fill="url(#sd2)" stroke="#111"/><text x="388" y="{ly}" font-size="11" fill="#111">文档核验</text></svg>')
    return "".join(o)
for k, f in [("hero", "assets/hero-sm.jpg"), ("states", "assets/states-sm.jpg"), ("annot", "assets/annot-sm.jpg")]:
    if (ROOT/f).exists():
        (ROOT/f"assets-data-{k}.js").write_text("window.IMG=window.IMG||{};window.IMG[" + json.dumps(k) + "]='data:image/jpeg;base64," + base64.b64encode((ROOT/f).read_bytes()).decode() + "';\n", encoding="utf-8")

def blocks(bs):
    o = []
    for b in bs:
        t = b[0]
        if t == "h3": o.append(f"<h3>{E(b[1])}</h3>")
        elif t == "p": o.append(f"<p>{E(b[1])}</p>")
        elif t == "note": o.append(f'<p class="note">{E(b[1])}</p>')
        elif t in ("ul", "ol"): o.append(f"<{t}>" + "".join(f"<li>{E(x)}</li>" for x in b[1]) + f"</{t}>")
        elif t == "table": o.append('<div class="tw"><table class="ledger"><thead><tr>' + "".join(f"<th>{E(h)}</th>" for h in b[1]) + "</tr></thead><tbody>" + "".join("<tr>" + "".join(f"<td>{E(c)}</td>" for c in row) + "</tr>" for row in b[2]) + "</tbody></table></div>")
    return "".join(o)
def H(s): return f'<header class="sh"><span class="no">{s["no"]}</span><div><h2>{E(s["title"])}</h2><p class="lead">{E(s["lead"])}</p></div></header>'
def stcls(s): return {"实测通过": "ok", "实测受限": "lim"}.get(s, "doc")
def pg(inner, sid): return f'<section class="pg" id="{sid}">{inner}</section>'
UNIFIED = dict(task="给一份设计文件做交付前整理：选范围 → 跑规范检查 → 预览并应用批量命名 → 给组件集生成状态表、给原型生成交互标注 → 每步可撤销 → 交给研发。",
    deliver=["可导入 Figma 的插件（manifest.json + code.js + ui.html）", "TypeScript 源码 code.ts", "类型检查、lint、构建、模拟运行四组测试", "浏览器里可操作的模拟器", "首轮失败与修复记录"],
    passc=["tsc 与官方 eslint 规则 0 问题，且各自能拦下反向对照", "锁定图层、实例内部、自定义名不被改动", "示例文件的检查条数与运行前手算一致", "不联网、不收集文件数据", "真实导入 Figma 由你验证（本页标受限）"])
DL = [("manifest.json", "清单"), ("code.js", "插件代码（编译后）"), ("code.ts", "TypeScript 源码"), ("ui.html", "插件面板"), ("tsconfig.json", "编译配置"), ("README.md", "导入说明")]
def verify_html():
    t1, t2 = T12.get("t1", {}), T12.get("t2", {})
    rows = [
        ["GitHub 20 个项目", f"首轮 user-github-xai（repo: 精确检索 + listCommits）触发限流，其余用 cursor-github 补查；{QF} – {QT[11:]}（上海时间）；5 个仓库另做了浅克隆，commit 与查询一致", "samples/raw-info.json、verified-repos.json"],
        ["类型检查（t1）", f"{t1.get('tool','')}：code.ts {T12S.get('tscErrors','-')} 个错误；反向对照 {T12S.get('tscNegErrors','-')} 个（nmae 拼写）", "trials/t1t2_out.json"],
        ["官方 lint（t2）", f"{t2.get('tool','')}：code.ts {T12S.get('lintProblems','-')} 个问题；反向对照命中 " + "、".join(x.split('/')[-1] for x in T12S.get('lintNegRules', [])), "trials/t1t2_out.json"],
        ["create-figma-plugin 构建（t3）", f"{T3.get('tool','')}：首轮 TS2802 失败，修复后构建成功，main.js {T3S.get('mainBytes','-')} 字节、用时 {T3S.get('ms','-')} ms；反向对照构建失败（exit {T3S.get('negExit','-')}）", "trials/t3_out.json、first_run_findings.json"],
        ["模拟运行（t4）", f"Node + 模拟 Figma API 运行 code.js：{T4S.get('passed','-')}/{T4S.get('checks','-')} 项通过；整页 {T4S.get('issues','-')} 条问题、{T4S.get('renames','-')} 个改名、{T4S.get('missingStates','-')} 个缺失状态、{T4S.get('annotations','-')} 个标注点", "trials/t4_out.json"],
        ["模拟器（t5）", f"浏览器里加载真实 code.js 与 ui.html：{T5S.get('passed','-')}/{T5S.get('checks','-')} 项通过；axe：" + "、".join(f"{k} {v}" for k, v in (T5S.get('axe') or {}).items()), "trials/t5_out.json"],
        ["真实导入 Figma", "受限：本机没有 Figma 桌面端，也不登录你的账号；等你在自己的 Figma 里导入验证", "plugin/README.md"],
    ]
    return ('<div class="tw"><table class="ledger"><thead><tr><th>检查</th><th>结果</th><th>文件</th></tr></thead><tbody>' + "".join("<tr>" + "".join(f"<td>{E(c)}</td>" for c in r) + "</tr>" for r in rows) + "</tbody></table></div>" +
        "<h3>证据口径</h3><ul>" + "".join(f"<li>{E(x)}</li>" for x in [
            "「实测通过」只指在本机跑过（t1–t5）；模拟器只实现了插件用到的那部分 Figma API，不能代替真实 Figma。",
            "示例设计文件是虚构的登录流程，用来演示和测试，不是任何真实产品。",
            "期望值在运行 t4 前按示例文件手算；首轮不一致的地方和修复写在 trials/first_run_findings.json。",
            "价格、阈值、成功线和止损线是建议值或假设；年薪区间是推断；5,642 / 28 元来自任务书，是第三方榜单的累计已售，不是插件数据。",
            "Figma 插件收费、审核规则以 Figma 官方说明为准，本页未逐条核对。",
            "3 张像素风示意图为 AI 生成；仓库图、证据图和三分支图是脚本画的。",
            "没有发帖、上架、私信或联系任何人；没有读取或展示凭据；没有打开小红书。",
        ]) + "</ul>")
def page():
    sec = {s["id"]: s for s in S}
    rows = "".join(f'<tr class="{"hot" if r["rank"]<=3 else ""}"><td class="n">{r["rank"]:02d}</td><td><a href="#r{r["rank"]:02d}">{E(r["name"])}</a><br><span class="small">★{r["stars"]:,} · {E(r["lic"])}</span></td><td class="mono">{r["sha"]}<br><span class="small">{r["date"]}</span></td><td class="mono"><b>{r["score"]}</b></td><td><span class="st st-{stcls(r["status"])}">{E(r["status"])}</span></td><td>{E(r["mech"])}</td></tr>' for r in repos)
    cards = "".join(f'<article class="card" id="r{r["rank"]:02d}"><img src="diagrams/repo-{r["rank"]:02d}.svg" alt="{E(r["name"])} 在插件流程中的位置：{E(r["where"])}" width="720" height="300" loading="lazy"><dl><dt>仓库</dt><dd><a href="https://github.com/{r["name"]}">github.com/{E(r["name"])}</a> · commit {r["sha"]}（{r["date"]}）</dd><dt>核心机制</dt><dd>{E(r["mech"])}</dd><dt>能借给插件什么</dt><dd>{E(r["borrow"])}</dd><dt>证据</dt><dd>{E(r["ev"])}</dd>' + (f'<dt>许可</dt><dd>{E(r["lic_note"])}</dd>' if r["lic_note"] else '') + f'<dt>试跑指令</dt><dd><code>{E(r["cmd"])}</code></dd></dl></article>' for r in repos)
    t1, t2 = T12.get("t1", {}), T12.get("t2", {})
    top3 = [
        ("01", "figma/plugin-typings", f"用 {t1.get('tool','')} 对 plugin/code.ts 做严格模式类型检查；另做一份故意写错属性名的反向对照", f"<span class='st st-ok'>实测通过</span> 0 个错误；反向对照被拦下（TS2339：nmae 不存在）"),
        ("02", "figma/eslint-plugin-figma-plugins", f"用 {t2.get('tool','')} 检查 code.ts；反向对照里放了 getNodeById、figma.root.findAll、同步读 mainComponent", "<span class='st st-ok'>实测通过</span> 0 个问题；反向对照命中 3 条规则：" + E("、".join(x.split('/')[-1] for x in T12S.get('lintNegRules', [])))),
        ("03", "yuanqing/create-figma-plugin", f"用 {T3.get('tool','')} 的 build-figma-plugin --typecheck --minify 构建同一份源码，对照它生成的 manifest", f"<span class='st st-ok'>实测通过</span>（首轮失败）首轮 TS2802：它的 tsconfig 目标较低，不能直接迭代 Map；改成 Array.from 后构建成功，main.js {T3S.get('mainBytes','-')} 字节。生成的 manifest 中 3 个菜单命令都是 src/main.ts--default，按 figma.command 分支的写法搬过去会失效"),
        ("+", "本页插件 · 模拟运行（t4）", "Node 里用模拟的 Figma API 运行编译后的 code.js；期望值运行前手算", f"<span class='st st-ok'>实测通过</span> {T4S.get('passed','-')}/{T4S.get('checks','-')}；首轮 16/21，查出 5 个问题（见下方）"),
        ("+", "真实 Figma 导入", "Plugins → Development → Import plugin from manifest", "<span class='st st-lim'>受限</span> 本机没有 Figma 桌面端，也不登录你的账号；等你验证"),
    ]
    global TOP3; TOP3 = top3
    top3_html = '<div class="tw"><table class="ledger"><thead><tr><th class="n">#</th><th>项目</th><th>做了什么</th><th>结果</th></tr></thead><tbody>' + "".join(f'<tr><td class="n">{a}</td><td>{E(b)}</td><td>{E(c)}</td><td>{d}</td></tr>' for a, b, c, d in top3) + '</tbody></table></div>'
    fr_html = '<div class="tw"><table class="ledger"><thead><tr><th>测试</th><th>首轮发现</th><th>处理</th><th>类型</th></tr></thead><tbody>' + "".join(f'<tr><td>{E(x["test"])}</td><td>{E(x["first"])}</td><td>{E(x["fix"])}</td><td>{E(x["kind"])}</td></tr>' for x in FR.get("items", [])) + '</tbody></table></div>'
    gh_html = H(sec["github"]) + f'''
<div class="unified"><h3>统一样题</h3><p>{E(UNIFIED["task"])}</p>
<div class="two"><div><h4>交付物</h4><ul>{"".join(f"<li>{E(x)}</li>" for x in UNIFIED["deliver"])}</ul></div>
<div><h4>通过标准</h4><ol>{"".join(f"<li>{E(x)}</li>" for x in UNIFIED["passc"])}</ol></div></div>
<ul class="small"><li>查询方式：按插件开发（官方 typings / lint / 示例、create-figma-plugin、模板与 UI 库）、规范检查（design-lint、令牌插件、命名插件）、状态与标注（组件映射、开源清单）、交付（MCP、导出工具、REST 规范）列候选，用 repo: 精确核验 Stars、许可证和归档状态，再取最新 commit。</li><li>候选 30 个，实纳 20 个。排除 10 个：<ul>{"".join(f"<li>{E(k)}：{E(v)}</li>" for k, v in EXCLUDED.items())}</ul></li><li>评分：业务适配 40 + 协同 30 + 运行追踪恢复 20 + 维护许可 10；Stars 只在同分时排序。「协同」指能不能直接用在本插件的代码或流程里；「追踪恢复」指能不能重跑、能不能定位问题。</li></ul></div>
<h3>加权得分</h3><div class="chart">{score_chart()}</div>
<h3>排名总表</h3>
<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>项目</th><th>commit</th><th>得分</th><th>状态</th><th>核心机制</th></tr></thead><tbody>{rows}</tbody></table></div>
<h3>三分支总图：整理一份设计文件</h3>
<div class="branch" id="branch"><div class="tabs" role="tablist" aria-label="分支">
<button class="on" data-b="n" role="tab" aria-selected="true">正常执行</button><button data-b="t" role="tab" aria-selected="false">规则误报</button><button data-b="r" role="tab" aria-selected="false">真实导入报错</button></div>
<div class="tabs"><button class="step" id="stepBtn" type="button">逐步播放 ▸</button></div>
<div class="svgwrap">{branch_svg()}</div>
<p id="branchNote" class="note" aria-live="polite"></p></div>
<h3>Top 3 试跑结果（另补本页插件的模拟运行）</h3>
{top3_html}
<figure class="evfig"><img src="media/rule-counts.svg" alt="t4 规则条数：运行前手算、首轮运行、修复后。首轮网格规则报了 10 条，手算 2 条；修复后与手算一致" width="760" height="360" loading="lazy"><figcaption>证据图（脚本画的）：首轮网格规则多报 8 条，原因是把 390 宽画板和撑满元素也算进去了。</figcaption></figure>
<h3>首轮失败与修复</h3>
{fr_html}
<p class="note"><b>最值得移植的一项机制：</b>官方 eslint 规则 + 反向对照。figma/eslint-plugin-figma-plugins 把「dynamic-page 下不能用的同步 API」写成了可执行的规则；本页每次改代码都先跑它，再故意塞一段错误代码确认它会报。任何 Figma 插件的发布前检查都可以加上这一步。</p>
<h3>20 个项目卡片</h3><div class="cards">{cards}</div>'''
    man_txt = json.dumps(MAN, ensure_ascii=False, indent=2)
    tool_html = f'''<header class="sh"><span class="no">05</span><div><h2>插件模拟器：在浏览器里跑插件代码（和下载的是同一份）</h2><p class="lead">左边是一份虚构的示例设计文件，右边的插件面板就是 plugin/ui.html。页面用模拟的 Figma API 运行 plugin/code.js，和下载的是同一份文件。导入真实 Figma 标为受限，等你验证。</p></div></header>
<div class="sim">
<div class="win canvaswin"><div class="tb"><span class="tb-box" aria-hidden="true"></span><span class="tb-t">画布 · 示例：登录流程（虚构）</span><span id="layerCount" class="tb-r"></span></div>
<div class="toolbar"><button type="button" id="clearSel" class="btn">清空选区</button><button type="button" id="undo" class="btn" disabled>撤销</button><button type="button" id="reset" class="btn">重置示例文件</button><span id="selInfo" class="selinfo"></span></div>
<div id="canvas" class="canvas" tabindex="0" role="region" aria-label="画布，可横向滚动"></div>
<p class="small hint">点图层选中整块画板（Shift 多选，按住 Alt 选里面的子图层）；不选时插件按整页处理。橙色描边 = 当前选区，左上角橙色小方块 = 插件报了问题的图层（隐藏图层不画）。</p></div>
<div class="win pluginwin"><div class="tb"><span class="tb-box" aria-hidden="true"></span><span class="tb-t">插件 · Handoff Tidy</span></div>
<iframe id="pluginFrame" title="插件面板（plugin/ui.html 原文件）" sandbox="allow-scripts"></iframe>
<div id="toast" class="toast" role="status" hidden></div>
<p class="mlh"><b>消息记录（pluginMessage）</b></p><ol id="msglog" class="msglog"></ol></div>
</div>
<div class="dlbar"><b>下载插件文件：</b>{"".join(f'<a class="btn" href="plugin/{f}" download="{f}">{f}<span class="small"> · {E(d)}</span></a>' for f, d in DL)}</div>
<details class="man"><summary>manifest.json 内容</summary><pre>{E(man_txt)}</pre></details>
<p class="note">真实导入：<b>受限</b>。manifest 里的 id 是占位值，导入时如报错请换成 Figma 新建插件时生成的 id。中文字体先试 Noto Sans SC，失败退回 Inter。</p>'''
    brief_html = H(sec["brief"]) + blocks(sec["brief"]["blocks"][:12]) + '<figure class="inline"><img data-img="states" alt="AI 生成示意图：像素风组件状态表，两格缺失状态用橙色虚线框出" width="720" height="540" loading="lazy"><figcaption>示意图（AI 生成）：状态表里缺的状态用虚线框出</figcaption></figure>' + blocks(sec["brief"]["blocks"][12:])
    salary_html = H(sec["salary"]) + blocks(sec["salary"]["blocks"])
    pr_html = H(sec["principles"]) + blocks(sec["principles"]["blocks"]) + '<figure class="inline"><img data-img="annot" alt="AI 生成示意图：像素风手机界面旁的交互标注卡，橙色序号点连到下一屏" width="720" height="405" loading="lazy"><figcaption>示意图（AI 生成）：交互标注卡和序号点</figcaption></figure>'
    scale_html = H(sec["scale"]) + blocks(sec["scale"]["blocks"])
    risks_html = H(dict(no="07", title="20 项风险：方向 19 × HMI 主线", lead="每一项写本方向的做法，以及在 HMI 主线工作里的对应。")) + '<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>风险</th><th>本方向做法</th><th>HMI 主线对照</th></tr></thead><tbody>' + "".join(f"<tr><td class='n'>{i+1:02d}</td><td>{E(a)}</td><td>{E(b)}</td><td>{E(c)}</td></tr>" for i, (a, b, c) in enumerate(RISKS)) + "</tbody></table></div>"
    models_html = H(dict(no="08", title="20 个思维模型核对", lead="逐项对照网站内容；补充 6 个原清单没有的。")) + '<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>模型</th><th>在方向 19 的落点</th><th>在哪里看</th></tr></thead><tbody>' + "".join(f"<tr><td class='n'>{i+1:02d}</td><td>{E(a)}</td><td>{E(b)}</td><td>{E(c)}</td></tr>" for i, (a, b, c) in enumerate(MODELS)) + "</tbody></table></div><h3>补充模型</h3><ul>" + "".join(f"<li><b>{E(a)}</b>：{E(b)}</li>" for a, b in EXTRA) + "</ul>"
    rounds_html = H(dict(no="09", title="去 AI 味：5 轮迭代记录", lead="每轮写发现、改动和检查结果。原始记录见 iterations/ROUND_LOG.md。")) + '<ol class="rounds">' + "".join(f'<li><b>R{x["r"]} · {E(x["title"])}</b><p>发现：{E(x["found"])}</p><p>改动：{E(x["change"])}</p><p class="mono small">检查：{E(x["check"])} → {E(x["result"])}</p></li>' for x in ROUNDS) + '</ol>'
    toc = "".join(f'<a href="#{a}">{b}</a>' for a, b in [("tool","05 模拟器"),("brief","01 需求"),("salary","02 年薪"),("github","03 GitHub"),("principles","04 七问"),("scale","06 百倍"),("risks","07 风险"),("models","08 模型"),("rounds","09 迭代"),("verify","10 验证")])
    hero = f'''<header class="hero" id="top"><div class="hero-txt">
<p class="kicker"><span>SIDEBIZ · 19</span>FIGMA PLUGIN · HANDOFF</p>
<h1>交付前的整理，<br><span class="hl">交给插件</span></h1>
<p>一个 Figma 小插件：规范检查、批量命名、一键生成组件状态表和交互标注。代码过了 Figma 官方的类型定义和 lint 规则，在模拟的 Figma API 上跑通了 {T4S.get('checks','-')} 项测试；页面里能操作，文件能下载。导入真实 Figma 还等你验证。</p>
<ul class="facts"><li><b>{T4S.get('issues','-')}</b><span>条问题<br>示例文件整页扫描（t4）</span></li><li><b>{T4S.get('missingStates','-')}</b><span>个缺失状态<br>被状态表标出</span></li><li><b>0</b><span>个 lint 问题<br>官方规则（t2）</span></li></ul>
<nav class="toc" aria-label="目录">{toc}</nav></div>
<figure class="hero-img"><img data-img="hero" alt="AI 生成示意图：像素风复古桌面，设计软件窗口里有图层面板和一个带橙色按钮的插件窗口" width="1280" height="720"><figcaption>示意图（AI 生成）</figcaption></figure></header>'''
    body = [hero, pg(tool_html, "tool"), pg(brief_html, "brief"), pg(salary_html, "salary"), pg(gh_html, "github"), pg(pr_html, "principles"), pg(scale_html, "scale"),
            pg(risks_html, "risks"), pg(models_html, "models"), pg(rounds_html, "rounds"),
            pg(H(dict(no="10", title="验证与证据口径", lead="本页所有数字的出处和检查方式。")) + verify_html(), "verify")]
    return f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>19 · Figma 提效小插件：检查、命名、状态表、交互标注</title>
<meta name="description" content="Figma 小插件：规范检查、批量命名、组件状态表、交互标注；浏览器模拟器运行真实插件代码；官方 typings 与 eslint 规则实测；20 个 GitHub 项目核验。">
<link rel="icon" href="data:,"><link rel="stylesheet" href="styles.css"></head><body>
<a class="skip" href="#tool">跳到模拟器</a>
<main>
{"".join(body)}
</main>
<footer><span>方向 19 · 2026-12-17 · 示例设计文件为虚构 · 证据口径见 #verify</span><a href="#top">回到顶部 ↑</a></footer>
<script src="sim/mock-figma.js"></script><script src="sim/sample-doc.js"></script><script src="sim/branch-note.js"></script><script src="assets-data-hero.js"></script><script src="assets-data-states.js"></script><script src="assets-data-annot.js"></script><script src="sim/app.js"></script></body></html>'''
def a11y(h):
    n = iter(range(1, 999))
    h = re.sub(r'<div class="tw">', lambda m: f'<div class="tw" tabindex="0" role="region" aria-label="表格 {next(n)}，可横向滚动">', h)
    return h.replace('<div class="svgwrap">', '<div class="svgwrap" tabindex="0" role="region" aria-label="三分支图，可横向滚动">')
(ROOT/"index.html").write_text(a11y(page()), encoding="utf-8")

def md_blocks(bs):
    o = []
    for b in bs:
        t = b[0]
        if t == "h3": o += ["", "### " + b[1], ""]
        elif t in ("p", "note"): o += [b[1], ""]
        elif t in ("ul", "ol"): o += [("- " if t == "ul" else f"{i+1}. ") + x for i, x in enumerate(b[1])] + [""]
        elif t == "table": o += ["| " + " | ".join(b[1]) + " |", "|" + "---|" * len(b[1])] + ["| " + " | ".join(str(c) for c in r) + " |" for r in b[2]] + [""]
    return o
md = ["# 方向 19｜Figma 提效小插件（状态表、批量命名、交互标注）— 完整报告", "", "在线：https://wulinjun007.github.io/sidebiz-19-figma-handoff-plugin/", "", "> 「实测通过」只指在本机跑过（t1–t5）。真实导入 Figma 受限，等你验证。价格与阈值为建议值或假设。", ""]
for s in S:
    md += ["", f"## {s['no']} {s['title']}", "", s["lead"], ""] + md_blocks(s["blocks"])
md += ["", "## 03 GitHub 项目（20 个）", "", f"查询：{QF} – {QT[11:]}（上海时间）", "", "| # | 项目 | Stars | 许可 | commit | 日期 | 分 | 状态 |", "|---|---|---|---|---|---|---|---|"] + [f"| {r['rank']} | {r['name']} | {r['stars']} | {r['lic']} | {r['sha']} | {r['date']} | {r['score']} | {r['status']} |" for r in repos]
md += ["", "排除：" + "；".join(f"{k}（{v}）" for k, v in EXCLUDED.items()), "", "### Top 3 试跑"] + [f"- {b}：{c} → " + re.sub(r"<[^>]+>", "", d) for a_, b, c, d in TOP3]
md += ["", "### 首轮失败与修复"] + [f"- {x['test']}：{x['first']} → {x['fix']}" for x in FR.get("items", [])]
md += ["", "最值得移植：官方 eslint 规则 + 反向对照。", "", "## 05 插件模拟器", "见在线页面；插件文件在 plugin/（manifest.json、code.js、code.ts、ui.html）。", "", "## 07 风险", "", "| # | 风险 | 做法 | HMI 对照 |", "|---|---|---|---|"] + [f"| {i+1} | {a} | {b} | {c} |" for i, (a, b, c) in enumerate(RISKS)]
md += ["", "## 08 思维模型", ""] + [f"{i+1}. **{a}**：{b}（{c}）" for i, (a, b, c) in enumerate(MODELS)] + [""] + [f"- 补充 · **{a}**：{b}" for a, b in EXTRA]
md += ["", "## 09 去 AI 味", ""] + [f"- R{x['r']} {x['title']}：{x['found']} → {x['change']}（{x['result']}）" for x in ROUNDS]
md += ["", "## 10 验证", "", f"- t1/t2：{json.dumps(T12S, ensure_ascii=False)}", f"- t3：{json.dumps(T3S, ensure_ascii=False)}", f"- t4：{json.dumps(T4S, ensure_ascii=False)}", f"- t5：{json.dumps(T5S, ensure_ascii=False)}", "", "所有时间为上海时间。"]
(ROOT/"report.md").write_text("\n".join(md), encoding="utf-8")
print("built", len(repos), "top3", [r["name"] for r in repos[:3]], len((ROOT/"index.html").read_text()), "rounds", len(ROUNDS))
