# InspireTrack 完整应用

React 19 + TypeScript + Vite 前端，NestJS 后端，Drizzle ORM 与平台 PostgreSQL。包含追逐灵感、兴趣卡与互动营销分类、案例筛选、标星、个人收藏夹和兴趣卡数据追踪。

[正式网站](https://bytedance.feishuapp.com/app/app_17jpdkeaxab?collection=interest) · [协作说明](../CONTRIBUTING.md) · [源码同步记录](./docs/source-sync.md)

## 本地开发

需要 Node.js 22 或更新版本、npm 10 或更新版本，以及平台 SDK 和开发环境的访问权限。

```bash
cd inspiretrack
npm ci --ignore-scripts
cp .env.example .env.local
```

安装时跳过模板的生命周期脚本，避免自动修改 Git hooks 或初始化平台插件。本项目当前业务模块没有需要额外生成的插件代码。

向应用维护者取得分离的开发环境配置，或使用自己有权访问的平台开发应用，在本地填入 `.env.local`。不要复用或传播他人的登录身份与正式库凭证。

```bash
npm run dev:collab
```

`dev:collab` 只加载本地环境并启动前后端，不调用妙搭 CLI、不同步平台配置、不发布网站。入口以 Vite 输出的 Local 地址为准，默认端口 8080。设置了 `CLIENT_BASE_PATH` 时，浏览器入口也需带此前缀。

仓库保留平台原始 `dev`、`dev:local` 等脚本，后者会调用平台 CLI 拉取环境和同步 skills。设计师协作优先使用 `dev:collab`。

## 开发环境

当前飞书登录、角色、上传、平台接口和数据库依赖妙搭网关及 SDK。需要各自有权限的开发环境才能完成完整功能联调。

`.env.example` 仅列变量名和说明，不带有效身份。空配置可以用于查看源码和静态检查，不能保证完整页面正常加载。身份配置需由授权开发链路提供，不能自行编造用户或角色。

独立部署需要另行适配登录、数据库和文件存储。GitHub Pages 无法承载本应用后端。

## 目录

| 位置 | 内容 |
| --- | --- |
| `client/src/pages/library/` | 页面、卡片、筛选、标星、收藏夹与追踪界面 |
| `client/src/api/library/` | 前端业务请求 |
| `client/src/components/` | 业务组件与 UI 组件 |
| `server/modules/library/` | 接口、业务逻辑、权限和测试 |
| `shared/` | 共享接口与兴趣卡分类 |
| `server/database/` | 平台生成的类型与基础 SQL |
| `migrations/` | 历史迁移，执行前需核对目标环境 |
| `scripts/` | 开发、检查、构建脚本 |
| `data/`、`publish.py` | 本地案例整理工具，不是运行时数据源 |

## 数据与封面

最新案例、标星、收藏夹、追踪指标保存在平台数据库，封面保存在平台存储或外部来源。本次同步源码和结构，不导出线上数据或私有素材。

`data/cases.json` 和 `data/removed.json` 是本地整理用空文件，供 `publish.py` 准备新批次。可用 `python3 publish.py --check` 验证。运行时后端不会从这些文件读取案例。

修改数据类型时同时检查 `shared/api.interface.ts`、后端 DTO/Service 和前端请求。结构迁移与平台生成的 `schema.ts` 需由应用维护者协调。

## 检查与构建

```bash
npm run lint
npm test
npm run build:prod
```

`lint` 包含 ESLint、前后端类型检查和 Stylelint。`npm test` 先编译服务端再运行已有业务测试，不连接正式数据库。`build:prod` 是前后端编译检查，不是平台发布产物打包。

平台原始 `npm run build` 还包括插件初始化、路由生成、部署目录整理和依赖裁剪，保留供应用维护者使用。正式发布沿用现有网页流程。

`.spark/meta.json` 保留原应用的非敏感关联信息。开发独立产品时需提供对应开发应用配置，避免误将原应用用作测试目标。环境文件、依赖、构建产物和日志均被 Git 忽略。
