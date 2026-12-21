# Vite相关文件说明

在`front-frame`框架中，`vite`是重要的脚手架，本框架的对`vite`相关配置分为两个部分，框架定义的**基础部分**与开放给开发者**自定义部分**。以此来确保框架能够**开箱即用**，且保证拥有一定的自定义空间。

- 基础部分的目录：`.vite-vue`，该目录也是运行项目代码重要部分，支持多场景下运行与构建。包含了
  - `dev(开发阶段)`、`build(打包阶段)`、`preview(预览打包文件，模拟线上环境)`
  - `dev:preview(可切换环境，用于在开发模式下，实现可调试线上)`
  - `build:preview(打包和预览一个命令执行)`

- 自定义目录：
  - `vite-plugin`自定义配置`Vite`插件；
  - `vite.my.config.ts`自定义`vite`配置参数；
  - `.env.xx`等`Vite`全局环境变量设置，变量前缀默认为：`['NODE_', 'VITE_']`-- 如需修改请到基础部分目录下的`config/vite.base.config.ts`修改`ENVPREFIX`。**切记请勿删除`'NODE_'`，这个是框架运行环境判断的重要部分。**

## `.vite-vue`目录介绍

这里将详细介绍该目录下对应的文件意义，但是不会对文件细节，即相关配置进行详细描述。

### `config`：Vite相关的配置文件

- `vite.base.config`：对应`Vite`的`shared`配置
- `vite.build.config`：对应`Vite`的`build`配置
- `vite.preview.config`：对应`Vite`的`preview`配置

### 其余

- `build.ts`、`preview.ts`、`run:preview.ts`、`run.ts` 对应不同运行命名下的执行文件
- 打包压缩：打包压缩的方式在`.env.production`中的`VITE_BUILD_COMPRESS`配置，但是这个压缩是默认打开的，出于现实环境的考虑，除非打包出现项目无法运行，去`build.ts`中去禁用对应文件的压缩，否则如果不设置，则默认打包`gzip 和 brotli`

## `my.config.ts`

这个文件是用户自定义`Vite`配置的位置，在这里可以配置Vite的各种配置。

配置的参数将与框架配置的参数进行对比，**后者可以对前者进行覆盖**。但不必担心会无脑覆盖，覆盖策略采用**最小覆盖的原则**，对比两个`JSON`树，只会替换不同的叶节点，相关逻辑在`utils/mergeOption.ts`中，**切记这个方法不要随便改动。**

## `Vite-plugins`目录

配置Vite插件，添加好对应插件配置文件，在该目录下的`index`文件进行统一注册即可**。切记，不要在index中添加插件配置逻辑，这里只做统一注册使用。**

## `ENV.xx`

该`Vite`变量文件，不在赘述，可以随意添加和修改，只要满足Vite识别要求，就可识别。

相关链接：https://vite.dev/guide/env-and-mode.html#env-variables-and-modes
