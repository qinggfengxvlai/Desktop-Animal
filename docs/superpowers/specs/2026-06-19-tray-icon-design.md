# 托盘图标设计

## 选择

托盘图标改用 Lucide `paw-print`，不再复用任何人物皮肤或模型。爪印是桌面宠物最直接的通用符号，并且在 16px 系统托盘尺寸下比全身人物更容易识别。

## 视觉规范

- 图标主体占画布约 84%，四周只保留必要安全边距。
- 使用白色实心爪印和深灰色描边，在深色与浅色任务栏上均保持可见。
- 背景透明，不添加文字、人物、阴影或复杂装饰。
- ICO 包含 16、20、24、32、48、64、128 和 256px 图层。

## 资源与许可

- 源图标：`https://lucide.dev/icons/paw-print`
- 上游仓库：`https://github.com/lucide-icons/lucide`
- 许可证：ISC License
- 项目保留修改后的 SVG 和许可证文本，并通过确定性脚本生成 PNG/ICO。

## 接入

- 运行时文件固定为 `assets/icons/tray-paw.ico`。
- `createPetTray` 使用该文件创建 Electron `Tray`。
- 自动化测试检查代码路径、ICO 文件头和必需尺寸图层。
