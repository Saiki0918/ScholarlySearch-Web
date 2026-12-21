# Store仓库相关说明

- `store`采用`pinia`库，结合了`vuex`的相关逻辑，划分为模块`store`，全局`store`。
- 核心封装在`src/router/router.ts`。
- 统一导出在`src/router/index.ts`。
- `src/router/savedPostion.ts`是对`vue-route中savedPosition `的扩展，满足定制化记录滚动位置的方法。

## 相关使用介绍

- 全局`store`：在`src/global.ts`中导入，使用采用`_window._globalStore.xx`调用
- 模块`store`：在`src/store/modules`中配置，在`src/store/index.ts`中统一导出，调用采用`import xx from '@/store/index.ts'`
