# 设计师协作说明

请在 `inspiretrack/` 中继续开发当前产品，根目录静态案例库属于旧版。

1. 从最新 `main` 建立自己的功能分支，例如 `design/library-filter`。
2. 按 [开发说明](./inspiretrack/README.md) 安装依赖并配置自己的开发环境。
3. 修改后运行检查，在 PR 中附变更说明、验证结果和相关页面的桌面与移动端截图。
4. 提交本仓库分支，或 Fork 后向本仓库 `main` 提交 Pull Request。
5. 合并后由应用维护者通过现有网页流程发布，并在正式网站验证。

## 修改入口

下列路径相对 `inspiretrack/`。

| 功能 | 位置 |
| --- | --- |
| 首页、导航、案例卡片与筛选 | `client/src/pages/library/` |
| 追踪数据 | 上述目录的 `TrackingPanel.tsx`、`TrackingAnalysis.tsx`、`TrackingDetails.tsx` |
| 组件与主题 | `client/src/components/`、`client/src/tailwind-theme.css` |
| 请求与共享类型 | `client/src/api/library/`、`shared/api.interface.ts` |
| 后端与权限 | `server/modules/library/` |

## 数据与身份

- 使用分离的开发环境和自己的授权身份。仓库权限不会自动授予平台应用或数据库权限。
- 环境文件、Cookie、Token、数据库连接串和真实个人数据不进入 Git 或 PR。
- 登录、角色、标星、收藏夹保留服务端身份校验，不用前端传入的用户 ID 代替服务端身份。
- `server/database/schema.ts` 来自平台生成。结构改动需要协调应用维护者，不能仅改类型文件。
- 历史 SQL 执行前需核对目标环境的结构，避免直接对正式库执行。
- 本地整理案例不等于写入线上案例库，封面仍需要可访问的存储地址。

至少运行 `npm run lint`，后端改动再运行 `npm test`，并在 PR 中说明环境变量、迁移或平台配置变更。

GitHub 提交不会自动更新妙搭正式应用，线上发布沿用维护者的网页流程，不使用妙搭 CLI 更新网站。
