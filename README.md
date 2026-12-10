# InspireTrack · 设计师协作源码

当前完整应用位于 **[inspiretrack/](./inspiretrack/)**，包含 React 前端、NestJS 后端、共享接口、数据库结构和历史迁移。

- [正式网站](https://bytedance.feishuapp.com/app/app_17jpdkeaxab?collection=interest)，需要当前应用的飞书访问权限
- [开发与启动说明](./inspiretrack/README.md)
- [协作说明](./CONTRIBUTING.md)
- [源码同步与验证记录](./inspiretrack/docs/source-sync.md)

## 开始协作

```bash
git clone https://github.com/Funkja2413/insprationMC.git
cd insprationMC
git switch -c design/your-feature
cd inspiretrack
npm ci --ignore-scripts
cp .env.example .env.local
```

先按开发说明配置自己有权访问的开发环境，再运行 `npm run dev:collab`。依赖下载需要能访问项目所用的 npm 源和平台 SDK。

设计师在自己的分支修改后提交 Pull Request。没有写权限时，可先 Fork 后提交 PR。合并代码和正式网站发布是两个步骤。

## 仓库结构

| 位置 | 用途 |
| --- | --- |
| `inspiretrack/` | 当前完整应用，后续产品协作从这里开始 |
| 根目录 `index.html`、`images/`、`data/` 等 | 保留的旧版静态案例库，供历史参考 |

根目录 GitHub Pages 继续保留旧版静态站。当前完整产品以正式网站为准，GitHub Pages 无法运行本应用的 NestJS 服务与平台登录。

源码同步日期为 **2026-12-10（Asia/Shanghai）**，基于已发布版本 `f804618c37959aacbeb68dc87a5e12dfb4601db0`。正式案例、标星、收藏夹和追踪数据由平台数据库提供，仓库不包含线上数据库导出或个人登录凭证。
