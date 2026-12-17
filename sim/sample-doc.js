/* 方向 19 · 示例设计文件（虚构的登录流程，用来演示和测试插件；不是任何真实产品） */
(function (G) {
  function c(hex) { var n = parseInt(hex.slice(1), 16); return [{ type: 'SOLID', visible: true, color: { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 } }]; }
  function T(id, name, chars, x, y, size, hex, style) { return { id: id, type: 'TEXT', name: name, characters: chars, fontSize: size, x: x, y: y, fills: c(hex), fillStyleId: style || '' }; }
  var tapGo = function (dest, nav, tr, dur, ease, trig) { return [{ trigger: { type: trig || 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: dest, navigation: nav, transition: tr ? { type: tr, duration: dur, easing: { type: ease } } : null, preserveScrollPosition: false }] }]; };
  G.SAMPLE_DOC = {
    file: '示例：登录流程（虚构）', page: '登录流程',
    nodes: [
      { id: '1:1', type: 'FRAME', name: 'Frame 1', x: 0, y: 0, width: 390, height: 844, fills: c('#FFFFFF'), fillStyleId: 'S:surface', children: [
        T('1:2', 'Text 1', '欢迎回来', 24, 96, 28, '#111111'),
        T('1:3', 'title/副标题', '用手机号登录', 24, 140, 14, '#555555', 'S:ink-2'),
        { id: '1:4', type: 'FRAME', name: 'Frame 2', x: 24, y: 203, width: 342, height: 48, cornerRadius: 8, fills: c('#FFFFFF'), fillStyleId: 'S:surface', strokes: c('#CCCCCC'), children: [T('1:5', 'Text 3', '手机号', 16, 14, 16, '#999999')] },
        { id: '1:6', type: 'FRAME', name: 'Frame 3', x: 24, y: 276, width: 342, height: 48, cornerRadius: 8, fills: c('#FF6A00'), reactions: tapGo('2:1', 'NAVIGATE', 'SMART_ANIMATE', 0.3, 'EASE_OUT'), children: [T('1:7', 'Text 4', '登录', 155, 14, 16, '#FFFFFF', 'S:on-accent')] },
        Object.assign(T('1:8', 'link/忘记密码', '忘记密码？', 24, 340, 13, '#555555', 'S:ink-2'), { reactions: tapGo('3:1', 'OVERLAY', 'DISSOLVE', 0.2, 'EASE_IN_AND_OUT') }),
        { id: '1:9', type: 'RECTANGLE', name: 'Rectangle 4', x: 24, y: 400, width: 342, height: 1, fills: c('#E5E5E5') },
        { id: '1:10', type: 'GROUP', name: 'Group 7', visible: false, x: 24, y: 420, width: 342, height: 40, children: [
          { id: '1:11', type: 'RECTANGLE', name: 'Rectangle 5', x: 24, y: 420, width: 342, height: 40, fills: c('#FFF4E5') },
          T('1:12', 'Text 6', '旧版提示', 36, 432, 14, '#555555', 'S:ink-2')] },
        { id: '1:13', type: 'RECTANGLE', name: 'Rectangle 8', locked: true, x: 0, y: 780, width: 390, height: 64, fills: c('#F2F2F2'), fillStyleId: 'S:surface-2' },
        { id: '1:14', type: 'INSTANCE', name: 'Button', x: 24, y: 700, width: 120, height: 48, cornerRadius: 8, fills: c('#FF6A00'), fillStyleId: 'S:accent', children: [T('1:15', 'Text 9', '按钮', 40, 14, 14, '#FFFFFF', 'S:on-accent')] }
      ] },
      { id: '2:1', type: 'FRAME', name: 'Frame 9', x: 480, y: 0, width: 390, height: 844, fills: c('#FFFFFF'), fillStyleId: 'S:surface', children: [
        T('2:2', 'Text 10', '首页', 24, 64, 24, '#111111', 'S:ink'),
        { id: '2:3', type: 'FRAME', name: 'Frame 11', x: 24, y: 120, width: 342, height: 160, cornerRadius: 12, fills: c('#F5F5F5'), reactions: [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }], children: [] }
      ] },
      { id: '3:1', type: 'FRAME', name: 'Frame 10', x: 960, y: 500, width: 390, height: 344, cornerRadius: 16, fills: c('#FFFFFF'), fillStyleId: 'S:surface', children: [T('3:2', 'Text 12', '找回密码', 24, 24, 20, '#111111', 'S:ink')] },
      { id: '4:1', type: 'COMPONENT_SET', name: 'Button', x: 0, y: 960, width: 420, height: 128, fills: [], children: [
        { id: '4:2', type: 'COMPONENT', name: 'Type=Primary, State=Default', x: 16, y: 16, width: 120, height: 48, cornerRadius: 8, fills: c('#FF6A00'), fillStyleId: 'S:accent', children: [T('4:3', 'Label', '按钮', 40, 14, 14, '#FFFFFF', 'S:on-accent')] },
        { id: '4:4', type: 'COMPONENT', name: 'Type=Primary, State=Hover', x: 152, y: 16, width: 120, height: 48, cornerRadius: 8, fills: c('#E65F00'), fillStyleId: 'S:accent-hover', children: [T('4:5', 'Label', '按钮', 40, 14, 14, '#FFFFFF', 'S:on-accent')] },
        { id: '4:6', type: 'COMPONENT', name: 'Type=Primary, State=Disabled', x: 288, y: 16, width: 120, height: 48, cornerRadius: 8, fills: c('#CCCCCC'), fillStyleId: 'S:disabled', children: [T('4:7', 'Label', '按钮', 40, 14, 14, '#FFFFFF', 'S:on-accent')] },
        { id: '4:8', type: 'COMPONENT', name: 'Type=Secondary, State=Default', x: 16, y: 72, width: 120, height: 48, cornerRadius: 8, fills: c('#FFFFFF'), fillStyleId: 'S:surface', strokes: c('#111111'), children: [T('4:9', 'Label', '按钮', 40, 14, 14, '#111111', 'S:ink')] },
        { id: '4:10', type: 'COMPONENT', name: 'Type=Secondary, State=Pressed', x: 152, y: 72, width: 120, height: 48, cornerRadius: 8, fills: c('#EEEEEE'), fillStyleId: 'S:surface-2', strokes: c('#111111'), children: [T('4:11', 'Label', '按钮', 40, 14, 14, '#111111', 'S:ink')] }
      ] },
      { id: '5:1', type: 'COMPONENT_SET', name: 'Tag', x: 480, y: 960, width: 200, height: 64, fills: [], children: [
        { id: '5:2', type: 'COMPONENT', name: 'Size=S', x: 16, y: 16, width: 48, height: 24, cornerRadius: 12, fills: c('#EEEEEE'), children: [T('5:3', 'Label', '标签', 12, 4, 12, '#111111', 'S:ink')] },
        { id: '5:4', type: 'COMPONENT', name: 'Size=M', x: 80, y: 16, width: 64, height: 32, cornerRadius: 16, fills: c('#EEEEEE'), children: [T('5:5', 'Label', '标签', 16, 8, 12, '#111111', 'S:ink')] }
      ] },
      { id: '6:1', type: 'FRAME', name: 'Frame 13', x: 1400, y: 0, width: 100, height: 100, fills: [], children: [] }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
