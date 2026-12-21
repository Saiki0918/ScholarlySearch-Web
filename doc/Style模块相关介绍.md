# Style模块相关介绍

框架样式主要采用`scss`

- `common`文件目录：存放全局`style`变量样式，`color`全局颜色样式，`root-var`设置`root`样式，全局样式需要在`root-var`文件内进行注册
- `mixins`文件目录：存放全局`style`方法，`config`修改全局配置，`@function`全局`function`,`utils`全局`@mixin`
- `custom-root`：用户自定义`root`文件，用于区分框架和用户自定义部分
- `nprogress`：路由导航样式
- `base`：统一导出样式文件
