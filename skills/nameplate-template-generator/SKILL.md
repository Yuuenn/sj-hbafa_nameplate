---
name: nameplate-template-generator
description: 根据透明 Logo、机构显示名和配色，为 GitHub 项目 Yuuenn/sj-hbafa_nameplate 生成桌签 JPG 背景模板；适用于公开演示模板或真实业务部署模板定制。
---

# 桌签背景模板生成器

本 skill 用于 GitHub 项目 `Yuuenn/sj-hbafa_nameplate`。即使 skill 通过 Release ZIP 单独分发，也应先确认用户已下载或克隆该项目，再替换项目中的 `web/public/images/nameplate-background.jpg`。不要修改产品名称或应用界面文案。

## 收集输入

向用户确认：

- 具有透明背景的 PNG Logo，且授权允许用于目标部署
- 中文显示名和可选的英文显示名
- `#RRGGBB` 格式的主色和辅助色
- 目标项目根目录；默认按 `Yuuenn/sj-hbafa_nameplate` 的目录结构处理

## 生成模板

脚本依赖 Python 3.9 或更高版本及 Pillow。在仓库根目录运行：

```shell
python -m pip install Pillow
python skills/nameplate-template-generator/scripts/generate_template.py --logo assets/logo.png --name-zh "示例艺术学院" --name-en "EXAMPLE ACADEMY OF ARTS" --primary "#155E75" --secondary "#67E8F9" --output web/public/images/nameplate-background.jpg
```

脚本会自动查找 Windows、macOS 和常见 Linux 发行版中的中文字体。自动查找失败时，用 `--font` 指定 TrueType、OpenType 或 TrueType Collection 字体文件。

生成器保持应用使用的 `11223 × 5328` 像素尺寸。中央姓名安全区为 `x=1200–10023、y=1000–4000`，即宽 `8823` 像素、高 `3000` 像素；Logo、机构名称和主要装饰不得进入该区域。生成器会将透明内容合成到白色背景，并输出与 `pdf-lib` 兼容的 RGB JPEG。

## 验证

在 `Yuuenn/sj-hbafa_nameplate` 项目根目录运行 `cd web && npm ci && npm run build`。在默认缩放下检查页面预览，并使用中文和拉丁字母姓名各生成一份 PDF。确认 Logo、机构名称和装饰没有进入 `x=1200–10023、y=1000–4000` 的姓名安全区，打印对话框仍提示选择“实际大小”或“100%”。

不得添加上传接口、后端服务、遥测或远程存储。参会人员姓名和生成的 PDF 必须始终留在浏览器本地。

## WorkBuddy 与 OpenAI 兼容

- `SKILL.md` frontmatter 只使用两端共同支持的 `name` 和 `description`
- 正文只描述操作意图，不依赖某个平台的专有工具名
- `agents/openai.yaml` 只提供 OpenAI 界面元数据；WorkBuddy 可安全忽略该文件
- 不在 frontmatter 中写 `version` 或平台私有字段；如发布平台需要版本信息，在其发布流程中单独维护
- 脚本只使用相对输入输出路径，不假定当前系统使用 Windows 路径分隔符
