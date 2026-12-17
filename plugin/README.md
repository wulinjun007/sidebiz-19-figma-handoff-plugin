# Handoff Tidy（交付整理 · 示例插件）

方向 19 的示例 Figma 插件。包含四个功能：规范检查、批量命名、生成组件状态表、生成交互标注。

## 文件

- manifest.json：插件清单。documentAccess 为 dynamic-page，networkAccess 为 none（不联网）
- code.ts：TypeScript 源码
- code.js：由 code.ts 编译得到（`npx tsc -p tsconfig.json`）
- ui.html：插件面板
- tsconfig.json：编译配置（需要 @figma/plugin-typings）

## 在 Figma 里导入（还没在真实 Figma 里验证）

1. 打开 Figma 桌面端里的一个设计文件
2. 菜单：Plugins → Development → Import plugin from manifest…，选这个文件夹里的 manifest.json
3. manifest 里的 `id` 是占位值。如果导入时报错，在 Figma 里新建一个插件（Plugins → Development → New plugin），把它生成的 id 填进来
4. 运行：Plugins → Development → Handoff Tidy

## 不会做什么

- 不联网，不收集或上传文件内容
- 不改锁定的图层、组件实例内部、已经有自定义名字的图层
- 生成的状态表和标注会打上 pluginData 标记，插件自己的检查会跳过它们

## 已知限制

- 中文字体先尝试 Noto Sans SC，加载不到时用 Inter，中文显示效果需要在 Figma 里确认
- 已经在本机跑过：类型检查、官方 eslint 规则、create-figma-plugin 构建、模拟 API 运行。和真实 Figma 的差异要等实际导入后才能知道
