# 方向 19 · Figma 提效小插件：Handoff Tidy（交付整理 · 示例）

在线页面：https://wulinjun007.github.io/sidebiz-19-figma-handoff-plugin/

- index.html：调研页 + 浏览器里的插件模拟器（运行的就是 plugin/code.js 和 plugin/ui.html）
- plugin/：manifest.json、code.ts、code.js、ui.html、tsconfig.json、README.md（导入步骤）
- sim/：模拟 Figma API（只覆盖插件用到的部分）和示例文件
- trials/：t1–t5 测试脚本与结果 JSON；samples/：GitHub 核验原始记录
- iterations/ROUND_LOG.md：5 轮去 AI 味记录；report.md：汇报

限制：真实导入 Figma 还没验证（受限）；manifest 里的 id 是占位符，导入前要换掉。插件不联网，也不收集文件数据。价格是建议值，付费触发点和薪资是推断。
