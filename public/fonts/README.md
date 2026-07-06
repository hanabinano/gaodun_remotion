# 本地中文字体

把本地中文字体文件放到这个目录，例如：

- `SourceHanSansSC-Bold.otf`
- `AlibabaPuHuiTi-3-75-SemiBold.ttf`
- `ZCOOLKuaiLe-Regular.ttf`

然后在 `src/remotion/fontConfig.ts` 中把对应字体的 `enabled` 改成 `true`。未启用或文件不存在时，会回退到系统中文字体。
