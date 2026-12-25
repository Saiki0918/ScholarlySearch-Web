# ScholarSearch 前端

ScholarSearch 提供期刊、会议与多平台论文检索，支持查询历史、论文收藏与引用导出。

## 技术栈

- [Vue 3](https://cn.vuejs.org/)：核心视图框架
- [Vite](https://vite.dev/)：开发服务与构建工具
- [TypeScript](https://www.typescriptlang.org/)：类型系统
- [Element Plus](https://element-plus.org/zh-CN/)：基础 UI 组件库
- [Vue Router](https://router.vuejs.org/zh/)：路由管理
- [Pinia](https://pinia.vuejs.org/zh/)：状态管理
- [Axios](https://axios-http.com/)：网络请求
- ESLint、Stylelint、Prettier、Husky、Commitlint：代码质量与提交规范

## 快速开始

- `node`版本：>=18.0.0
- 安装依赖：

```bash
# 方案一
# npm 版本18.x以后，在window上对于文件权限管理更为严格
# 以管理员的方式运行, 如果报错删除package-lock.json文件，重新执行
npm i

# 方案二
# 没有方案一的诸多限制，采用引用本地包链接的形式，下载速度更快
pnpm i
```

如果下载速度较慢，可以临时指定 registry：

```bash
npm i --registry=https://registry.npmmirror.com
pnpm i --registry=https://registry.npmmirror.com
```

- 运行

```bash
npm run dev
```

启动后访问 [ScholarSearch 本地首页](http://127.0.0.1:8080/)。开发服务器会编译前端源码，并把检索请求转发至本机 5001 端口的 Flask 服务。

## 常用命令

| 命令                | 说明                          |
| ------------------- | ----------------------------- |
| `npm dev`           | 启动开发环境                  |
| `npm dev:preview`   | 以预览环境配置启动开发服务    |
| `npm build`         | 生产构建                      |
| `npm preview`       | 预览构建产物                  |
| `npm build:preview` | 构建并预览                    |
| `npm lint`          | 运行 ESLint 与 Stylelint 检查 |
| `npm lint:fix`      | 自动修复代码与样式问题        |
| `npm lint:doc`      | 检查 Markdown 格式            |
| `npm lint:doc:fix`  | 自动格式化 Markdown 文件      |

## 目录结构

```text
Paper-Fetcher-Website
├─ .husky                 # Git hooks
├─ .vite-vue              # Vite 启动、构建与预览脚本
├─ config                 # 服务代理、baseUrl 等运行配置
├─ deploy                 # 部署相关文件
├─ doc                    # 项目模块说明文档
├─ src                    # 业务源码
│  ├─ api                 # 接口类型与请求入口
│  │  ├─ http             # Axios 请求封装
│  │  └─ interface        # 接口类型定义
│  ├─ assets              # 静态资源
│  ├─ components          # 全局通用组件
│  ├─ layout              # 页面布局
│  ├─ router              # Vue Router 配置
│  │  └─ modules          # 模块化路由
│  ├─ service             # 业务服务层
│  ├─ store               # Pinia 状态管理
│  │  └─ modules          # Store 模块
│  ├─ style               # 全局样式、变量与 mixin
│  │  ├─ common
│  │  └─ mixins
│  ├─ utils               # 通用工具函数
│  ├─ view                # 页面视图
│  ├─ App.vue             # Vue 根组件
│  ├─ env.d.ts            # 环境变量类型声明
│  ├─ global.ts           # 全局变量
│  └─ main.ts             # 应用入口
├─ vite-plugins           # Vite 插件配置
├─ vite.my.config.ts      # 项目级 Vite 配置
└─ package.json
```

## 模块文档

- [论文期刊信息展示设计方案](doc/论文期刊信息展示设计方案.md)
- [Service 模块介绍](doc/Service模块介绍.md)
- [Store 仓库相关说明](doc/Store仓库相关说明.md)
- [Style 模块相关介绍](doc/Style模块相关介绍.md)
- [Vite 相关文件说明](doc/Vite相关文件说明.md)
- [路由相关说明](doc/路由相关说明.md)
- [网络请求相关说明](doc/网络请求相关说明.md)
- [Git 提交规范](doc/Git提交规范.md)
- [Husky 模块说明](doc/Husky模块说明.md)

## 开发约定

- 项目采用 ESM。构建阶段在 Node 环境中引入本地脚本时，需要显式书写文件后缀，例如 `.ts` 或 `.js`。
- Vue 3.2.34 之后，`<script setup>` 单文件组件会根据文件名自动生成组件 `name`。配合 `<KeepAlive>` 使用时，通常无需额外声明组件名。
- 默认组件名推导规则示例：`Test/index.vue` 推导为 `Test`，`Test/test.vue` 推导为 `test`。建议保持清晰、稳定的组件目录与文件命名。
- 如需手动声明组件选项，可使用 `defineOptions`：

```vue
<script setup lang="ts">
defineOptions({
  name: 'ExamplePage',
  inheritAttrs: false,
})
</script>
```

## 代码规范

项目通过 ESLint、Stylelint、Prettier 和 lint-staged 约束代码质量。提交前会由 Husky 触发相关检查，建议在提交前主动执行：

```bash
pnpm lint
pnpm lint:doc
```

如需自动修复：

```bash
pnpm lint:fix
pnpm lint:doc:fix
```

## 部署

项目支持容器化部署，部署相关文件位于 `deploy/` 目录。也可以配合 [`auto-deploy-sh`](https://www.npmjs.com/package/auto-deploy-sh) 完成自动化部署流程。
