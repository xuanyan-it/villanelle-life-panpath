# ThyroMet 项目模板文档

> 版本：1.0.0 | 更新日期：2026-07-09

## 1. 模板定位

本仓库是一个**可复用项目模板**，面向需要同时支持 **Web 浏览器** 与 **Electron 桌面端** 双运行时形态的业务系统。模板以医疗场景（甲状腺代谢分析）为示例领域，但架构设计是领域无关的——你可以替换业务逻辑，保留全部工程基础设施。

### 适用场景

| 场景 | 说明 |
|------|------|
| 需要 Web + Desktop 双形态交付 | 同一套前端代码，通过 API 适配层切换 HTTP / IPC |
| 需要严格的契约治理 | shared 包作为跨端单一事实源，接口、错误模型、类型统一定义 |
| 医疗 / 金融 / 合规敏感行业 | 内置审计、安全门禁、架构决策记录（ADR）体系 |
| 需要模型推理 + 报告生成 | 内嵌 Python worker 调用链与模板下载管线 |
| 团队需要标准化工程规范 | pnpm monorepo + Turbo + ESLint + Vitest + Playwright + Docker Compose |

### 非适用场景

- 纯前端 SPA 无后端：模板包含完整后端栈，轻量场景建议裁剪
- 不需要桌面端：可以移除 `electron/` 包，其余结构仍可用
- 非 Node.js 后端：server 层绑定 NestJS，替换成本较高

---

## 2. 项目结构速览

```
thyromet-template/
├── frontend/          # Vite + React 前端（Web & Electron 共用）
│   ├── src/
│   │   ├── api/       # API 适配层（webApi.ts / electronApi.ts）
│   │   ├── runtime/   # 运行时策略（空闲锁定 alof.ts 等）
│   │   └── ...
│   ├── __e2e__/       # Playwright e2e 测试
│   └── config/        # 构建与环境配置
│
├── server/            # NestJS HTTP 服务端
│   ├── src/
│   │   ├── modules/   # 业务模块（auth, records, reports, evaluation...）
│   │   └── app.factory.ts / app.module.ts
│   ├── migrations/    # Drizzle ORM 数据库迁移
│   └── scripts/       # 服务端辅助脚本
│
├── electron/          # Electron 桌面壳层
│   ├── main.ts        # 主进程入口
│   ├── preload.ts     # 预加载脚本
│   ├── ipc/           # IPC 通道定义
│   ├── database/      # SQLite 本地持久化
│   ├── services/      # 桌面端专属服务
│   └── bootstrap/     # 启动校验与资产检查
│
├── shared/            # 跨端共享契约（单一事实源）
│   └── src/
│       ├── contracts/ # API 契约、类型定义
│       ├── domain/    # 领域模型与策略
│       ├── application/ # 应用层逻辑
│       └── config/    # 共享配置常量
│
├── docker/            # Docker 构建上下文
│   ├── api/Dockerfile
│   ├── api-python-base.Dockerfile
│   ├── web/Dockerfile
│   └── nginx/         # Nginx 配置（含 SSL 模板）
│
├── docs/              # 项目文档体系
│   ├── adr/           # 架构决策记录（14 篇 ADR）
│   ├── prd/           # 产品需求文档（5 篇 PRD）
│   ├── 架构事实与约束.md
│   ├── 长期治理目标.md
│   ├── 待办与改造计划.md
│   └── docker-deploy.md
│
├── scripts/           # 仓库级脚本
│   ├── collect-artifacts.mjs
│   └── generate-coverage-summary.mjs
│
├── artifacts/         # 测试报告归档
│   └── test-audit/    # 各包子集测试结果快照
│
├── docker-compose.yml          # 开发/测试环境编排
├── docker-compose.prod.yml     # 生产环境覆盖
├── pnpm-workspace.yaml         # pnpm 工作区定义
├── turbo.json                  # Turbo 任务编排
├── tsconfig.json               # 根级 TypeScript 配置
├── eslint.config.mjs           # 根级 ESLint 配置
└── package.json                # 根级脚本与依赖
```

---

## 3. 核心技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 包管理 | pnpm 10+ (workspace) | monorepo 依赖管理与脚本编排 |
| 任务编排 | Turbo | 并行构建、缓存、依赖拓扑 |
| 前端框架 | React 19 + Vite 6 | SPA 渲染与构建 |
| UI 组件 | Ant Design 5 | 企业级 UI 组件库 |
| 后端框架 | NestJS 11 | 模块化 HTTP 服务端 |
| ORM | Drizzle ORM | 类型安全的数据库迁移与查询 |
| 数据库 (Server) | PostgreSQL 16 | Web 形态持久化 |
| 数据库 (Desktop) | SQLite (better-sqlite3) | 桌面端本地持久化 |
| 桌面壳层 | Electron 34 | 桌面运行时容器 |
| 测试框架 | Vitest + Playwright | 单元测试 + e2e 测试 |
| 代码规范 | ESLint 9 (flat config) | 统一 lint 规则 |
| 容器化 | Docker + Docker Compose | 测试/生产环境部署 |
| 语言 | TypeScript 5.7+ | 全栈类型安全 |
| Python | Python 3.11+ (worker) | 模型推理工作进程 |

---

## 4. 核心架构决策摘要

模板内置了 14 篇架构决策记录（ADR），以下是关键决策：

| ADR | 决策主题 | 要点 |
|-----|---------|------|
| ADR-001 | 平台与工作区基线 | pnpm monorepo，4 包拓扑，Turbo 编排 |
| ADR-002 | 前后端技术栈基线 | React+Vite / NestJS / Electron |
| ADR-003 | 传输与统一 SDK 基线 | shared 契约层，HTTP + IPC 双通道 |
| ADR-004 | 持久化拓扑基线 | Server→PostgreSQL，Desktop→SQLite |
| ADR-005 | 契约兼容与版本基线 | 语义版本控制，破坏性变更评审 |
| ADR-006 | 数据库迁移基线 | Drizzle ORM，仅 migration 变更 schema |
| ADR-007 | 模型与评估基线 | Python worker，模型版本管理 |
| ADR-008 | 认证与会话基线 | JWT + Cookie，空闲锁定 |
| ADR-009 | 运维安全与可观测性基线 | HTTPS 强制，审计日志，健康检查 |
| ADR-010 | 交付与发布治理基线 | Docker 化部署，发布门禁 |
| ADR-011 | 测试与质量门禁基线 | 单元+e2e 矩阵，覆盖率阈值 |
| ADR-012 | 幂等与错误语义基线 | 统一 envelope 响应，错误码体系 |
| ADR-013 | 架构边界与例外治理基线 | 边界定义，例外审批流程 |
| ADR-014 | 数据库暴露面与安全基线 | 公网隔离，强密码，E2E 独立实例 |

> 完整 ADR 见 `docs/adr/README.md`

---

## 5. 使用模板：快速开始

### 5.1 从模板创建新项目

```bash
# 1. 克隆模板仓库
git clone <thyromet-template-repo-url> my-new-project
cd my-new-project

# 2. 移除模板的 git 历史，初始化你自己的仓库
rm -rf .git
git init
git add -A
git commit -m "chore: init from thyromet-template"

# 3. 安装依赖
pnpm install
```

### 5.2 必须修改的配置项

| 文件 | 配置项 | 说明 |
|------|--------|------|
| `package.json` | `name` | 改为你的项目名 |
| `pnpm-workspace.yaml` | `packages` | 如需增减包 |
| `frontend/package.json` | `name` | 改为 `@your-project/frontend` |
| `server/package.json` | `name` | 改为 `@your-project/server` |
| `electron/package.json` | `name` | 改为 `@your-project/electron` |
| `shared/package.json` | `name` | 改为 `@your-project/shared` |
| `docker-compose.yml` | image 名称 | 替换 `villanellelifethyromet-*` |
| `electron/electron-builder.*.yml` | `appId`, `productName` | 桌面应用标识 |
| `.env` | `POSTGRES_PASSWORD`, `JWT_SECRET` | 生成强随机值 |

### 5.3 环境准备

```bash
# 必需依赖
Node.js >= 20
pnpm >= 10
PostgreSQL 16      # server 运行必需
Playwright 浏览器  # e2e 测试必需

# 安装 Playwright 浏览器
pnpm --filter @thyromet/frontend test:e2e:install
```

### 5.4 启动开发环境

```bash
# Web 形态（前端 + 后端并行启动）
pnpm dev:web-server

# 桌面形态
pnpm dev:electron

# 仅前端
pnpm dev:frontend

# 仅后端
pnpm dev:server
```

默认地址：
- Frontend: `http://127.0.0.1:5173`
- Server: `http://127.0.0.1:7001`

### 5.5 Docker Compose 部署

```bash
# 创建 .env 文件
cp .env.example .env   # 填入 POSTGRES_PASSWORD 和 JWT_SECRET

# 启动
docker compose up -d db
docker compose run --rm api-migrate
docker compose up -d api web

# 验证
curl -fsS http://127.0.0.1/health
```

---

## 6. 模板定制指南

### 6.1 替换业务领域

模板的业务代码位于以下位置，替换为你自己的业务逻辑：

| 位置 | 内容 | 替换策略 |
|------|------|---------|
| `server/src/modules/` | 业务模块（auth, records, reports, evaluation...） | 保留 auth 模块结构，替换其余业务模块 |
| `shared/src/contracts/` | API 类型定义 | 替换为你自己的接口契约 |
| `shared/src/domain/` | 领域模型 | 替换为你自己的领域实体与策略 |
| `frontend/src/` | 页面与组件 | 保留 API 适配层结构，替换页面 |
| `electron/services/` | 桌面端专属业务服务 | 按需替换 |
| `assets/templates/` | 报告模板 CSV | 替换为你自己的模板文件 |
| `assets/models/` | 模型文件与 worker 源码 | 替换为你自己的模型 |

### 6.2 保留的工程骨架

以下部分建议**保留不改**，它们构成了模板的核心工程价值：

| 部分 | 价值 |
|------|------|
| `shared/src/contracts/` 的 envelope 结构与错误模型 | 统一响应格式 |
| `frontend/src/api/` 的 `webApi.ts` / `electronApi.ts` 切换模式 | 双运行时适配 |
| `frontend/src/runtime/alof.ts` | 空闲锁定策略 |
| `electron/` 的 IPC 通道注册模式 | 桌面通信骨架 |
| `server/src/app.factory.ts` 的启动校验链 | 资产校验门禁 |
| `docker/` 的完整构建上下文 | 容器化部署 |
| `docs/adr/` 体系 | 架构决策模板（可保留 ADR 编号体系） |
| `turbo.json` 任务编排 | monorepo 构建流水线 |
| `eslint.config.mjs` | 统一代码规范 |

### 6.3 可选移除的组件

根据你的实际需求，可以移除以下组件：

```bash
# 如果不需要桌面端
rm -rf electron/
# 并从 pnpm-workspace.yaml 中移除 "electron"

# 如果不需要 Python worker
rm -rf assets/models/
# 并从 server 中移除 worker 调用链

# 如果不需要 Docker 部署
rm -rf docker/ docker-compose.yml docker-compose.prod.yml
```

---

## 7. 质量门禁体系

模板预置了分层的质量门禁，你可以渐进启用：

| 层级 | 内容 | 命令 |
|------|------|------|
| 类型检查 | 全量 TypeScript 类型检查 | `pnpm repo:typecheck` |
| 代码规范 | ESLint 全量检查 | `pnpm repo:lint` |
| 单元测试 | shared + server + frontend + electron | `pnpm repo:test` |
| E2E 测试 | server mock e2e + frontend e2e | `pnpm test:e2e` |
| 覆盖率 | 各包 coverage 报告 | `pnpm test:shared:coverage` 等 |

推荐的 PR 门禁矩阵（CI 流水线）：

```
typecheck → lint → unit test (shared + server + frontend) → e2e (mock) → build
```

---

## 8. 文档阅读路线

对于新加入项目的开发者，推荐按以下顺序阅读文档：

1. **本模板文档** (`template/README.md`) — 你正在读的这个
2. **项目 README** (`/README.md`) — 快速启动与命令参考
3. **架构事实与约束** (`/docs/架构事实与约束.md`) — 必须遵守的边界
4. **长期治理目标** (`/docs/长期治理目标.md`) — 战略方向
5. **待办与改造计划** (`/docs/待办与改造计划.md`) — 当前迭代焦点
6. **ADR 索引** (`/docs/adr/README.md`) — 按需查阅具体决策
7. **对应子包 README** (`/frontend/README.md` 等) — 深入单个包

---

## 9. 常见问题

### Q: 为什么选择 pnpm 而不是 npm/yarn？
pnpm 的 workspace 协议和严格的依赖隔离，适合多包 monorepo。模板依赖 `workspace:*` 协议进行跨包引用。

### Q: 前端如何同时支持 Web 和 Electron？
`frontend/src/api/index.ts` 在运行时检测环境，动态选择 `webApi.ts`（HTTP fetch）或 `electronApi.ts`（IPC 调用）。前端业务代码只依赖统一接口，不感知底层通道。

### Q: 为什么 Electron 也用 SQLite 而不是直接连 PostgreSQL？
桌面端需要离线可用。SQLite 作为嵌入式数据库无外部依赖，满足本地持久化需求。Web 形态下 server 统一走 PostgreSQL。

### Q: shared 包里的 contracts 和 domain 有什么区别？
- **contracts**: 跨端传输协议——API 路径、请求/响应类型、错误码、envelope 结构
- **domain**: 领域模型——实体、值对象、业务策略、不变量

### Q: 如何添加新的 ADR？
在 `docs/adr/` 下按编号递增创建新文件，更新 `docs/adr/README.md` 索引。模板使用 `ADR-NNN-主题简述.md` 命名惯例。

---

## 10. 模板版本与兼容性

| 模板版本 | 关键依赖版本 | 说明 |
|----------|-------------|------|
| 1.0.0 | Node 20+, pnpm 10+, React 19, NestJS 11, Electron 34 | 初始模板基线 |

> 升级模板时，请对照 ADR 体系检查破坏性变更，优先更新 shared 契约版本号。
