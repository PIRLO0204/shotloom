# Showcase Edition 脱敏与验证报告

## 交付范围

以空目录和空 Git 模板建立独立仓库，只加入下列 20 个文件。没有引入原仓库的对象、分支、远端、钩子或历史。使用展示署名，MIT 仅适用于展示内容。

| 分组 | 文件清单 |
| --- | --- |
| 说明与包信息（4） | `README.md`、`LICENSE`、`package.json`、`SANITIZATION_REPORT.md` |
| 占位配置（2） | `.env.example`、`config.example.json` |
| 设计说明（2） | `docs/architecture.md`、`docs/modules/policy/rules.md` |
| 结构契约（3） | `schemas/plugin.schema.json`、`schemas/workflow.schema.json`、`schemas/run-result.schema.json` |
| 领域接口（3） | `inside/editing/ports.mjs`、`inside/preview/ports.mjs`、`inside/workflows/ports.mjs` |
| 独立规则（2） | `inside/shared/permission.mjs`、`inside/shared/engine-pool.mjs` |
| 接口桩（1） | `stubs/adapters.mjs` |
| 离线测试（3） | `test/contracts.test.mjs`、`test/layers.test.mjs`、`test/rules.test.mjs` |

## 抽离与脱敏处理

| 原有范围 | 展示版处理 |
| --- | --- |
| 所有插件，包括 runninghub、rh-comfy、chenyu、muse、google-flow、cosyvoice、x、douyin 系列、xiaohongshu 系列、social-publish | 移除平台实现、私有工作流与账号交互。仅以 connector 和 runtime 表达调用边界。 |
| 生成、自主循环、创作台、权限裁决与付费确认 | 不收录 generation、autonomy、studio、policy 实现。只重写模式合并和容量判断两条共享规则。 |
| Broker、OS 沙箱、进程管理、存储适配、桌面打包、界面与入口 | 排除 core、outside、desktop、web、main、cli。特权调用与持久化桩直接失败。 |
| 技能、代理指令和运行数据 | 不复制 creative-skills、AGENTS.md、提示词、项目、日志、媒体、原始测试样本与历史记录。测试数据全部为内联合成值。 |
| 公开契约与文档 | 按字段筛选 Schema，去除内部说明、平台定制字段和服务地址。根据公开接口重新编写概览与规则示例。 |
| 身份与配置 | 展示署名仅用于交付物，Git 使用局部身份。样例值全部为占位符，测试不读取个人配置。 |

## 离线验证

环境为 Node.js 24.19.0、npm 11.17.0。无第三方运行依赖，未执行依赖安装。以下为仓库根目录下 `npm test` 的统计输出，退出码为 **0**。

```text
ℹ tests 11
ℹ suites 0
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

契约 5 项，分层 2 项，规则及接口桩 4 项。另用独立 Draft 2020-12 校验器检查三份 Schema 的定义，3 份通过。以上结果不覆盖已移除的产品功能。

## 敏感信息扫描

交付时工作树 **20 个文件，0 命中**。包含隐藏文件、报告自身、文件名和文件内容。另检查本地 Git 元数据与解压后的松散对象。规则覆盖常见凭据前缀与赋值、私钥、个人联系方式、账号标识、网络地址、绝对路径和长编码串。只豁免标准 Schema 声明地址和 Git 身份字段中的指定示例邮箱。规则扫描无法证明任意文本都不含敏感语义，文件清单和公开字段另经人工复核。

在初始仓库根目录用 PowerShell 运行下列命令。脚本仅读取本地数据，命中时打印文件名与规则类别并返回非零退出码。该命令针对首次交付的松散对象布局，遇到打包对象会停止并提示。

```powershell
@'
import { readdirSync, readFileSync, lstatSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { inflateSync } from "node:zlib";
const rules = {
  prefix: /s[k]-|gh[opusr]_|github[_]pat_|AKI[A][A-Z0-9]{16}|xox[baprs]-|bear[e]r\s+/i,
  key: /-----BEGIN [^-\n]*PRIVATE[ ]KEY|ey[J][\w-]+\.[\w-]+\.[\w-]+/i,
  auth: /(?:api[_-]?key|tok[e]n|secr[e]t|coo[k]ie|passw[o]rd|passwd|pwd|authorization|credential|\u5bc6\u7801|\u5bc6\u94a5)["']?\s*[:=]\s*["']?[^\s"'<,}]+/i,
  email: /[\w.%+-]+@[\w.-]+\.[a-z]{2,}/i,
  phone: /(?<!\d)(?:\+?86[- ]?)?1[3-9](?:[- ]?\d){9}(?!\d)/,
  account: /wx[i]d_|(?:we[c]hat|\u5fae\u4fe1\u53f7?|\u7528\u6237\u8d26\u53f7|user[_-]?name|account)["']?\s*[:=\uff1a]\s*["']?[\w.-]+/i,
  address: /\b(?:\d{1,3}\.){3}\d{1,3}\b|(?:[\da-f]{1,4}:){3,}[\da-f:]+|\[[\da-f:]*::[\da-f:]*\]/i,
  path: /(?<![a-z])[a-z]:[\\/]|\/(?:Users|home|root|mnt|Volumes)\/|\\\\[a-z0-9][a-z0-9_.-]*\\/i,
  service: /(?:https?|wss?|ssh|ftp):\/\/|local[h]ost|\.(?:internal|corp|lan|local)\b/i,
  opaque: /[A-Za-z0-9_+/=-]{44,}/
};
const hits = [];
let count = 0;
let metadata = 0;
let objects = 0;
function inspect(file, text, git) {
  const clean = text.replaceAll("https" + "://json-schema.org/draft/2020-12/schema", "");
  const data = git ? clean.replaceAll("showcase" + "@example" + ".com", "") : clean;
  for (const [name, pattern] of Object.entries(rules)) {
    if (pattern.test(data)) hits.push([file, name]);
  }
}
function walk(dir = "") {
  for (const item of readdirSync(dir || ".")) {
    const file = dir + item;
    const stat = lstatSync(file);
    if (stat.isSymbolicLink()) throw Error("Unexpected link " + file);
    if (stat.isDirectory()) {
      walk(file + "/");
      continue;
    }
    const git = file.startsWith(".git/");
    let bytes = readFileSync(file);
    if (git) {
      metadata++;
      if (/^\.git\/objects\/[a-f0-9]{2}\/[a-f0-9]+$/.test(file)) {
        bytes = inflateSync(bytes);
        objects++;
      }
      if (file.endsWith(".pack")) throw Error("Expected an unpacked initial repository");
    } else {
      count++;
      if (bytes.includes(0)) throw Error("Unexpected binary " + file);
    }
    const identity = git && (file === ".git/config" || file.startsWith(".git/logs/") ||
      bytes.subarray(0, 7).toString() === "commit ");
    inspect(file, (git ? item : file) + "\n" + bytes.toString("utf8"), identity);
  }
}
walk();
const tracked = execFileSync("git", ["ls-files", "-z"], {encoding:"utf8"}).split("\0").filter(Boolean);
if (tracked.length !== count) throw Error("Unexpected worktree inventory");
console.log({ count, metadata, objects, hits: hits.length });
if (hits.length) {
  console.error(hits);
  process.exitCode = 1;
}
'@ | node --input-type=module
```

检查提交和工作树可依次执行 `git rev-list --all --count`、`git status --porcelain`、`git remote -v`。初始交付基线为一条提交、无工作树变更、无远端。
