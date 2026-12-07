# 桌签文档生成

一个完全在浏览器本地运行的会议桌签 PDF 生成工具。填写参会人员名单后即可生成或打印 `nameplate.pdf`，适用于会议签到、接待和会务准备等场景。

在线演示：[https://yuuenn.github.io/sj-hbafa_nameplate/](https://yuuenn.github.io/sj-hbafa_nameplate/)

公开演示版本使用基于[《崩坏：星穹铁道》](https://sr.mihoyo.com/)世界观创作的非官方、非商业同人背景模板。该素材与米哈游及《崩坏：星穹铁道》官方无关，未获得其赞助、认可或批准，且不适用本项目的 MIT License。具体说明见 [`ASSET_NOTICE.md`](ASSET_NOTICE.md)。

## 自定义背景模板

应用支持在页面中临时上传 JPG 背景，也可以替换默认文件 `web/public/images/nameplate-background.jpg`。仓库内的 [`skills/nameplate-template-generator/SKILL.md`](skills/nameplate-template-generator/SKILL.md) 提供了可复用生成器，可根据透明 PNG Logo、机构显示名和配色生成相同比例的默认模板。

也可以从 [GitHub Releases](https://github.com/Yuuenn/sj-hbafa_nameplate/releases) 下载独立的 `nameplate-template-generator.zip`，解压后安装到支持 Agent Skills 标准的客户端。该 skill 同时兼容 OpenAI Codex 与 WorkBuddy 的公共格式。

## 功能

- 一行填写一位参会人员，可追加和删除
- 在浏览器内生成 PDF，名单和文档不会上传到服务器
- 内置生成所需字体，不依赖本机字体、Word 或其他桌面软件
- 支持下载 PDF，也可以直接打开浏览器打印
- 打印前提示选择“实际大小”或“100%”，避免桌签尺寸被自动缩放
- 适配桌面和移动端现代浏览器

## 使用

1. 访问部署后的站点地址
2. 填写参会人员名单
3. 选择“生成 PDF”下载文件，或选择“打印 PDF”打开打印版本
4. 打印时选择“实际大小”或“100%”，不要选择“适合页面”

## 本地开发

需要安装 Node.js 22 或更高版本

```powershell
cd .\web
npm ci
npm run dev
```

生产构建：

```powershell
cd .\web
npm run build
```

构建结果位于 `web/dist/`，可以部署到任意静态网站托管服务

## 构建与部署

项目构建后只产生静态文件，不依赖 Node.js、数据库、后端服务或特定云厂商。`web/dist/` 可以部署到 Nginx、Apache、IIS、对象存储静态站点或其他静态 Web 服务。

```powershell
cd .\web
npm ci
npm run build
```

将 `web/dist/` 中的全部文件复制到静态站点根目录即可。部署时必须保留 `assets/` 和 `fonts/` 等子目录；应用通过浏览器加载字体和 `woff2.wasm`，不能只上传 `index.html`。

### 静态服务器部署建议

可以将本项目作为独立站点或虚拟目录发布，并通过 HTTPS 提供访问。应用没有服务端接口，参会人员名单和生成的 PDF 均不会上传到服务器。

Nginx 示例：

```nginx
server {
    listen 443 ssl;
    server_name nameplate.example.org;
    root /srv/www/nameplate;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

如果部署在子路径（例如 `/nameplate/`），需要在 `web/vite.config.ts` 中设置对应的 `base`，重新构建后再发布；部署在域名根路径时无需修改。

### 静态文件包部署

无法在生产服务器安装 Node.js 时，可在受控构建环境执行 `npm ci` 和 `npm run build`，再将 `web/dist/` 打包部署。建议同时提供版本号、Git 提交哈希和文件校验值，便于审核、追溯和回退。

### 可选的容器部署

如果已有 Docker 或 Kubernetes 平台，可以使用 Nginx 等静态 Web 服务器镜像托管 `web/dist/`；否则不需要为本项目额外引入 Docker，直接使用现有静态 Web 服务即可。

GitHub Actions 的 `.github/workflows/ci.yml` 负责构建校验；`.github/workflows/pages.yml` 在 `presentation` 分支更新后部署公开演示站点。

Pull Request 只执行构建验证，也可以在 GitHub Actions 页面手动运行 `Web CI` workflow。

## 浏览器支持

项目面向仍在安全支持周期内的现代浏览器，包括 Microsoft Edge、Google Chrome、Firefox 和 Safari。应用没有服务端接口，PDF 生成过程在浏览器内完成

## 许可证

除另有说明的素材外，本项目代码使用 [MIT License](LICENSE)。

`web/public/images/nameplate-background.jpg` 是基于[《崩坏：星穹铁道》](https://sr.mihoyo.com/)世界观创作的非官方、非商业同人演示素材，不属于 [MIT License](LICENSE) 的授权范围。相关权利与使用说明见 [`ASSET_NOTICE.md`](ASSET_NOTICE.md)。
