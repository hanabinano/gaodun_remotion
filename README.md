# 高校保研资讯短视频自动生成工具

基于 OpenAI API + Remotion 的竖屏短视频生成项目。AI 只负责把学校数据整理成结构化 `videoScript` JSON；所有文字、卡片、动画和视频画面都由 React/Remotion 渲染，不依赖 AI 生成最终图片或视频。

当前默认模式是“本地手动模板”：不调用 OpenAI，只读取输入字段生成固定短视频模板，适合快速演示和交付。

## 功能

- 支持 JSON / XLSX 输入高校保研数据。
- 默认使用本地手动字段生成 `videoScript`，不请求 OpenAI。
- 可选使用 OpenAI API 生成 `videoScript`，并用 Zod 校验。
- 可选 OpenAI 模式下，校验失败时自动把错误和原始 JSON 发回 OpenAI 修复。
- Remotion 输出 1080x1920、30fps、H.264 MP4。
- 内置页面类型：`overview`、`rankList`、`policy`、`cta`。
- 内置模板组件：`OverviewPage`、`RankListPage`、`CTAPage`。
- 前端页面支持先选择模板，再编辑对应字段、生成脚本、预览 Remotion Player、触发本地渲染。
- 内置 3 个本地模板：红金奖学金、红色两列保研率榜、校园三列保研率榜。
- 支持本地中文字体配置，默认回退系统中文字体。

## 快速开始

```bash
npm install
```

改 [`examples/university.json`](examples/university.json) 里的学校名、标题、奖学金项目、CTA 文案，然后运行：

```bash
npm run generate-script
npm run render
```

渲染两个新增榜单模板：

```bash
npm run generate-script -- --input examples/rate-ranking-red.json --output outputs/rate-ranking-red.json
npm run render -- --script outputs/rate-ranking-red.json --output outputs/rate-ranking-red.mp4

npm run generate-script -- --input examples/rate-ranking-campus.json --output outputs/rate-ranking-campus.json
npm run render -- --script outputs/rate-ranking-campus.json --output outputs/rate-ranking-campus.mp4
```

视频会输出到：

```text
outputs/university-info.mp4
```

启动前端操作台：

```bash
npm run dev
```

默认前端地址是 `http://localhost:5173`，API 服务是 `http://localhost:8787`。前端里点“渲染 MP4”成功后，会出现“下载视频”按钮。

前端支持 BGM 音乐库和试听：

- `public/audio/library/` 下的音频会自动出现在 BGM 下拉框中，当前内置为 `音乐1` 到 `音乐21`。
- 选择 BGM 时会自动试听，也可以点“试听 / 停止试听”手动控制。
- 渲染完成后可点“保存到文件夹”选择本地目录保存；若浏览器不支持文件夹选择，仍可使用“下载视频”。

## 可选 OpenAI 模式

默认不走 OpenAI。需要启用时再创建 `.env`：

```bash
OPENAI_API_KEY=sk-your-key
OPENAI_MODEL=gpt-4.1-mini
```

命令行显式启用：

```bash
npm run generate-script -- --openai
npm run render
```

也可以直接渲染示例脚本：

```bash
npm run render:sample
```

## 输入数据

JSON 示例：[`examples/university.json`](examples/university.json)

```json
{
  "templateId": "redGoldScholarship",
  "collegeList": [{"name": "化工学院", "count": 168}],
  "policyKeywords": ["推免名额", "夏令营", "预推免"],
  "ctaText": "评论你的学院，领取保研政策白皮书和三年规划表",
  "titleText": "华南理工大学\n研究生奖学金有哪些",
  "ctaTitleText": "评论区留下你的 “学院”",
  "footerText": "欢迎转发给有需要的人",
  "scholarshipList": [
    {"project": "国家助学金", "amount": "6000元/年"},
    {"project": "学业奖学金", "amount": "6000元/年"}
  ],
  "ctaItems": [
    {"prefix": "领取 华南理工", "keyword": "保研政策"},
    {"prefix": "领取 华南理工", "keyword": "保研白皮书"}
  ]
}
```

`templateId` 可选值：

- `redGoldScholarship`：红金奖学金 + 评论区引导。
- `redRateRanking`：红色两列榜单，两页榜单 + 评论领取页；榜单字段使用 `rankingList[].name` 和 `rankingList[].rate`，领取页使用 `ctaItems`。
- `campusRateRanking`：校园背景三列榜单，字段使用 `rankingList[].name`、`rankingList[].count` 和 `rankingList[].rate`。

Excel 示例可重新生成：

```bash
npm run make-example-excel
```

前端手填区只保留会直接出现在画面里的字段：标题、榜单/奖学金列表、评论领取文案、BGM 和动画效果。`schoolName`、`shortName`、`year`、`totalRecommended` 已从前端删掉，底层仍兼容老 JSON/XLSX；缺省时会自动填默认值。

XLSX 第一行是表头，支持这些字段名或中文别名：

- `schoolName` / 学校名 / 学校名称 / 高校名称（兼容旧数据，可不填）
- `shortName` / 简称 / 学校简称（兼容旧数据，可不填）
- `year` / 年份（兼容旧数据，可不填）
- `totalRecommended` / 总保研人数 / 总推免人数 / 总人数（兼容旧数据，可不填）
- `collegeName` / 学院名称 / 学院
- `collegeCount` / 学院人数 / 推免人数 / 保研人数 / 人数
- `policyKeywords` / 政策关键词
- `ctaText` / 引导文案 / 评论区引导
- `titleText` / 标题 / 首页标题 / 奖学金标题
- `ctaTitleText` / 评论页标题 / 引导页标题
- `footerText` / 底部文案 / 转发提示
- `scholarshipProject` / 资助项目 / 奖学金项目
- `scholarshipAmount` / 资助金额 / 奖学金金额
- `ctaPrefix` / 领取前缀
- `ctaKeyword` / 领取内容
- `templateId` / 模板 / 模板类型
- `rankingName` / 院校
- `rankingCount` / 保研人数
- `rankingRate` / 保研率

高级 JSON 仍支持在 `titleText`、`ctaPrefix` 等文案里写占位符：`{schoolName}`、`{shortName}`、`{year}`、`{totalRecommended}`。普通手动使用时直接改标题和文案即可。

## 目录结构

```text
src/
  app/                  前端操作台
  cli/                  generate-script / render 命令
  lib/                  输入解析、OpenAI、渲染、工具函数
  remotion/             Remotion composition 与模板组件
  server/               本地 Express API
  shared/               Zod schema 与示例数据
examples/               JSON、XLSX、videoScript 示例
outputs/                生成的脚本与视频
public/fonts/           可选本地中文字体
```

## 本地中文字体

把字体文件放到 `public/fonts/`，例如：

- `SourceHanSansSC-Bold.otf`
- `AlibabaPuHuiTi-3-75-SemiBold.ttf`
- `ZCOOLKuaiLe-Regular.ttf`

然后在 [`src/remotion/fontConfig.ts`](src/remotion/fontConfig.ts) 中把对应字体的 `enabled` 改成 `true`。`videoScript.theme.fontFamily` 也可以指定字体栈。

## 扩展模板

1. 在 [`src/shared/schemas.ts`](src/shared/schemas.ts) 扩展 page type 或字段。
2. 在 [`src/remotion/components/`](src/remotion/components/) 添加新页面组件。
3. 在 [`src/remotion/UniversityVideo.tsx`](src/remotion/UniversityVideo.tsx) 路由到新组件。
4. 更新 [`src/lib/openaiScript.ts`](src/lib/openaiScript.ts) 的系统提示，限制 AI 只输出 JSON。

## 验证

本项目已通过：

```bash
npm run typecheck
npm run build
npm run render:sample
```

示例输出：`outputs/university-info.sample.mp4`，媒体信息为 1080x1920、30fps、H.264 MP4。
