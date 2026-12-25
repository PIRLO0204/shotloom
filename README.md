# Shotloom · Showcase Edition

Shotloom 是一款本地视频创作助手。比如，把两张分镜图交给视频工作流时，系统需要区分三个问题：工作流接受几张图、当前项目允许哪些操作、提交后能否确认任务已经创建。这里公开了描述这些边界的契约、部分领域规则和可执行测试。

**运行范围**　只运行离线测试。仓库没有应用入口、商业连接器或真实工作流，无法生成、扣费或发布媒体。MIT 许可仅覆盖本目录公开的内容。

## 快速验证

使用 Node.js 24.4 或更高版本及其自带的 npm。在仓库根目录运行以下命令，无需安装依赖、填写配置或启动服务。

```sh
npm test
```

测试用 Node 内置的 `SourceTextModule` 解析静态导入，因此启动脚本开启了实验性 VM 模块选项。首版基线为 11 项测试。

## 建议阅读顺序

| 问题 | 从这里看 | 可以验证的行为 |
| --- | --- | --- |
| 插件和调用方如何约定输入输出？ | [三份 JSON Schema](schemas/) · [契约测试](test/contracts.test.mjs) | 插件路径越界、视图入口冲突、素材数量为零都会被拒绝。 |
| 谁负责决定权限和资源分配？ | [权限](inside/shared/permission.mjs) · [运行池](inside/shared/engine-pool.mjs) | 项目只能收紧全局权限。没有足够空闲引擎时，调用方得到容量不足的结果。 |
| 如何替换文件与工作流适配器？ | [预览](inside/preview/ports.mjs) · [剪辑](inside/editing/ports.mjs) · [草稿](inside/workflows/ports.mjs) | 接口只描述调用参数和返回值。[展示桩](stubs/adapters.mjs)显式拒绝执行。 |
| 怎样发现依赖方向被破坏？ | [分层测试](test/layers.test.mjs) | 把文件系统导入领域层，或跨业务模块直接引用实现，都会触发失败。 |

## 从一个例子看契约的边界

以下是合成的工作流声明片段，`count` 约束素材位置的数量。把它改为 0，就会触发契约测试中的反例。

```json
{
  "id": "demo",
  "output": "video",
  "inputs": { "frame": { "type": "image", "count": 2 } }
}
```

声明合法只说明输入结构符合约定。执行结果另有 [RunResult 契约](schemas/run-result.schema.json)。例如，`submissionState` 为 `unknown` 时，客户端不能据此认定任务未提交。这里没有自动重试或真实提交逻辑。

继续阅读 [架构与取舍](docs/architecture.md)、[权限矩阵](docs/modules/policy/rules.md) 和 [脱敏与验证报告](SANITIZATION_REPORT.md)。
