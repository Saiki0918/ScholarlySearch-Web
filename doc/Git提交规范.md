# Git提交规范

本框架采用了`husky`对提交规范做了 Git 提交的前置判断，不符合规范的提交，将被拒绝提交。因此要注重规范提交的习惯养成，下面将对 Git 提交的规范进行说明。

```
<type>[optional scope]: <subject> # 这里的:(英文冒号)后面紧跟一个空格
[optional body]
[optional footer]
```

**type**：允许的提交前置

- **feat**：功能开发
- **fix**：bug修复
- **perf**: 优化相关
- **refactor**: 代码重构
- **revert**: 回滚到上一个版本
- **merge**: 代码合并
- **conf**: 配置修改
- **doc**: 文档更新
- **style**: 样式修改
- **test**: 测试类修改

**scope**：范围、人名或者其它用于辅助说明。
**subject**： 主题，一般提交说明主题就可，body、footer都是辅助说明的部分。主题一般简短精炼为主，如果需要详细说明，请写道 body 和 footer 部分
**body**：主体
**footer**：尾部
