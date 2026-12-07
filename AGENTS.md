# AGENTS.md

## 项目说明

这是一个纯静态 Web 桌签 PDF 生成工具。唯一产品实现位于 `web/`，使用 React、TypeScript 和 Vite，PDF 在浏览器本地生成

## 关键约束

- 只维护纯静态 Web 版本，不添加 WPF、WinForms、Electron、Tauri 或其他桌面端
- 不添加 .NET 项目、后端服务、数据库或对象存储依赖
- 不引入 Office/Word 自动化或 `.docx` 模板解析
- 参会人员名单和生成的 PDF 不得上传到服务器
- 字体和其他运行资源必须随静态站点发布，并具备允许公开分发的许可
- GUI 文案使用中文，界面句尾通常不使用中文句号
- 生成或打印 PDF 前必须保留“实际大小”或“100%”打印提示
- 当前示例部署域名为 `name.idol.gold`，正式环境域名由部署单位确定
- GitHub Actions 的 `.github/workflows/ci.yml` 负责构建校验；部署可由静态 Web 服务器、校内 GitLab CI、离线文件包或其他经批准的平台完成
- 校内正式版本不得使用 GitHub Pages；公开演示仓库的 `presentation` 默认分支允许使用 GitHub Pages
- 校内正式版本不得使用 GitHub Release；公开演示仓库允许通过 GitHub Release 分发独立的 skill ZIP
- 不得重新加入 Windows 安装包或 Cloudflare R2 发布链路

## 常用命令

```powershell
cd .\web
npm ci
npm run dev
npm run build
```

## 发布

推送到 `main` 分支会触发 GitHub Actions 构建校验。正式部署由部署单位选择并执行；Pull Request 只执行生产构建验证，不自动部署正式站点
