# Husky模块说明

husky 通过 sh 对 Git 提交的前后进行相关逻辑处理，本框架只对 Git的提交阶段进行了前置处理，处理的内容包含：eslint & stylelint & prettier 的规则校验、Git 提交 commit 的规范校验、Git 提交源的校验（这是为了防止源码流出）。

框架的使用者只需要注意 pre-push 文件的修改，这里放置的提交源 target_url。
