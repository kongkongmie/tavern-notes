# Ticket: 分享卡重新设计

- 状态：已发布
- 创建日期：2026-12-22
- 目标版本：v3.1.0
- 发布权限：用户已批准推送（2026-12-23）

## 目标

重画分享卡的全部版式，做成微信读书那样的书摘卡片，长短内容都能排好。

## 当前证据

- 用户反馈：「酒馆笔记的分享笔记卡也好丑，接下来该重构了」。
- 角色没有头像时，绘制代码调用未传入的 `getCharacterInitial`，分享卡直接报错。

- 第一版（固定 3:4 画布、自动缩放字号）被用户否掉：「好蠢笨」；同时要求能分别隐藏角色名、我的名字、日期，不显示聊天 / 分支名，并指出弹窗滚动时选项会从预览上方露出。
- 第二版（自创七种版式、短句放大字号）也被否掉：「这几个排版都太丑了」；要求完全照微信读书的排版，正文字号固定，不随字数变化。

## 允许修改

- `core/share-card-*.js`、`core/settings-model.js`、`core/blueprint-pixel-theme.js`（弹窗标题栏）
- `features/share-card-*.js`、`features/font-controller.js`、`features/app-shell-markup.js`、`style.css`
- `index.js`、测试、日志、清单

## 明确不做

- 不改已有分享设置的含义，只新增 `showUser`。
- 不在未获授权时提交或推送。

## 实现约束

- 卡片是 Shadow DOM 里的普通 HTML（`features/share-card-template.js`），由浏览器排版，高度跟着文字走；导出用仓库已有的 `vendor/modern-screenshot`。
- 字体（`features/share-card-fonts.js`）只下载卡片用到的分片，并转成 data URL 内嵌，保证预览和导出一致；下载失败时用系统字体。
- 版式和尺寸照微信读书的五种书摘卡，数值取自按原版校准的 MIT 项目 andyhuocom/excerpt-studio，没有复制组件代码。书名对应角色名，摘录人对应我的名字。
- 正文默认 20px，只受字号滑块影响；短句时卡片最低 440px，正文靠上，页脚在底部。

## 验收条件

- [x] 五种版式在短句、长文、英文、无头像时都正常。
- [x] 三个显示开关各自有效，卡片上没有聊天 / 分支名。
- [x] 电脑、小窗口、手机宽度下，预览和选项分开滚动。
- [x] 用户在本地酒馆看过并同意。

## 必须运行的测试

```bash
node --test tests/*.mjs
git diff --check
```
