# Service模块介绍

该模块是为了后续接入`webServer`或者其它如`indexDB`等有关服务数据模块而设计的。现在内容只有保留后端请求数据，减少请求的相关保存和清除方法。
采用`vue3`特有的`Composition API`，使得方法的保存和清空时机，能跟随引入模块时生效，但需要在引入之后，调用`init`函数进行初始化。
模块编写在 `src/service/modules/`，通过 `src/service/index.ts` 统一导出。公共方法放在 `src/service/utils/`。
