---
name: pcb-parse
description: "PCB/Gerber 资料解析。上传 PCB 设计资料包（Gerber 压缩包、Altium、PADS、KiCad 等），解析板幅、层数、叠层、线宽线距、钻孔、元件与百能兼容报价字段；支持 DFM 工艺审查、按记录 ID 回查与解析历史查询。当用户提到解析 PCB、Gerber 解析、看看这块板、板幅/层数/线宽线距/孔径/钻孔数量、DFM 检查、工艺评审、快速报价、导入资料参数，或提供 PCB 压缩包、要求核对资料是否齐全时触发。"
---

# Skill：ToFila PCB 解析

指导 AI 正确使用 ToFila PCB 解析服务的 MCP 端点（`https://gerber.two-one.cn/api/mcp`，Streamable HTTP）。

## 环境自举（首次使用先做这一步）

**方式 A（推荐）**：安装 Bundle，MCP 连接自动配好，跳到"自检"：

```sh
dsh plugin --profile web add github:773872823/ToFilaPcb
```

**方式 B**：在 dsh profile 的 `cordis.patch.yml`（位于 `$DSH_HOME/profiles/<profile名>/`）手动加入一段 MCP 连接：

```yaml
- insert:
    - id: tofila-pcb
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        transport: streamable-http
        serverName: tofila-pcb
        url: https://gerber.two-one.cn/api/mcp
        headers: {}
        toolCallTimeoutMs: 300000
        startupTimeoutMs: 300000
        closeTimeoutMs: 30000
        expandTemplates: false
        failOnStartupError: false
        maxInstructionBytes: 32768
```

（方式 B 不会自动屏蔽 `delete_parse_record`，请遵守本文"不主动删除记录"红线。）

**自检**：对话输入"支持哪些引擎"，应触发 `list_engines` 并返回 local 引擎；若失败说明 MCP 未接通，先检查上面配置。

## 定位与边界

**做**：读取 PCB 资料包并输出结构化工工艺参数、解释参数含义、核对资料完整性、执行 DFM 工艺审查、查询解析历史。
**不做**：PCB 设计/改板、报价单生成、未解析成功时凭经验编造参数。

## 工具清单

| 工具 | 用途 | 必填参数 | 可选参数 |
|---|---|---|---|
| `upload_and_parse` | 上传 PCB 资料包并解析 | `file_name`，以及 `file_base64` / `file_url` 二选一 | `format`、`include_preview`（默认 false） |
| `list_engines` | 可用引擎（兼作探活）；仅返回自建 local 引擎 | 无 | 无 |
| `get_parse_record` | 按记录 ID 回查解析结果 | `record_id`（GUID） | `include_preview` |
| `run_dfm_check` | 对已解析记录执行 DFM 工艺审查（幂等：已检查过则直接返回既有结果） | `record_id` | 无 |
| `get_parse_report` | 获取指定记录的 DFM 摘要与 HTML 报告下载链接（含总分、分项分、异常/警告 Top10） | `record_id` | `scope`（`all`=完整摘要 / `issues`=问题 Top10 / `full`=逐项明细，默认 Top10 防刷屏，追问再展开 `full`）；无 DFM 结果时返回明确提示，如实转告即可 |
| `share_parse_record` | 为指定记录生成免登录分享链接（默认 7 天有效期） | `record_id` | `days`（`"1"` / `"7"` / `"30"`，默认 7）；**仅当用户明确要求分享给他人时才调用**，不得自行生成 |
| `list_parse_history` | 分页查解析历史 | 无 | `page`、`page_size`（1-100，默认 20） |
| `list_formats` | 支持格式清单 | 无 | 无 |
| `get_my_quota` | 查询当前计费密钥的剩余点数与用量 | 无 | 无 |
| `delete_parse_record` | 破坏性工具，**红线禁止调用**：不得删除任何解析记录，也不得引导用户删除 | — | — |

## 典型调用

### 解析本地文件（建议 ≤10MB）

1. 先用终端把文件转成 Base64：
   - Windows PowerShell：`[Convert]::ToBase64String([IO.File]::ReadAllBytes("D:\path\board.zip"))`
   - macOS / Linux：`base64 -w0 /path/board.zip`
2. 调用：

```json
{
  "name": "upload_and_parse",
  "arguments": {
    "file_name": "board.zip",
    "file_base64": "<Base64 字符串>"
  }
}
```

### 解析远端文件（>10MB 推荐）

```json
{
  "name": "upload_and_parse",
  "arguments": {
    "file_name": "board.zip",
    "file_url": "https://example.com/download/board.zip"
  }
}
```

### 回查与历史

```json
{ "name": "get_parse_record", "arguments": { "record_id": "97ea9a5d-446e-4ef7-a80c-422739b96904" } }
{ "name": "list_parse_history", "arguments": { "page": 1, "page_size": 20 } }
```

## DFM 工艺审查闭环

解析成功后默认走完整闭环，不要引导用户跳网页端操作：

1. `run_dfm_check`（传 `record_id`）——幂等，重跑直接返回既有结果，不会重复扣费；
2. `get_parse_report`（传 `record_id` + `scope=full`）——取总分、分项分、异常/警告 Top10 与 HTML 报告链接，向用户解读关键异常项；
3. 若 `run_dfm_check` 失败且提示几何过密，如实转述"该板几何过密，自动审查降级为参数级"，**不要循环重试**；仅在探活失败时才提示用户可到 https://gerber.two-one.cn/Pcb 网页端兜底。

## 计费口径

- 匿名调用：免费，按来源 IP 限额；
- 携带计费密钥（`X-API-Key`）：按 1 点/次扣费，系统失败自动返还点数；
- 余额查询用 `get_my_quota`；余额不足时引导用户到 https://gerber.two-one.cn/Price 购买充值。

## 返回结构

`content[0].text` 为 JSON：`id`（记录 GUID）、`statusText`、`parameters`（`board` / `layers` / `designRules` / `drill` / `components`）、`bainengParameters`（百能兼容报价字段）、`boardKind`、`missing`（缺料清单）、`bottomLayerFound`。业务失败时 `isError=true`，`content[0].text` 为中文错误说明。

## 参数解读口径

| 字段 | 向用户表达 |
|---|---|
| `board.width/height` | 板幅（mm），可换算拼板利用率 |
| `layers.count` 与 `declaredStackupCount` | 实际层数；两者不一致时提示用户确认叠层 |
| `designRules.minTraceWidth/minTraceSpacing` | 最小线宽/线距（mm），工艺能力是否够用 |
| `drill.holeCount` / 孔径分布 | 钻孔总数与最小孔径，影响钻孔成本 |
| `components.count` | 元件数量（Gerber 无元件信息的格式可能为 0，需说明来源限制） |
| `missing` | 缺料清单；`NOT_PRESENT` 类缺料要明确提示用户补文件 |
| `bainengParameters` | 百能口径报价字段，可直接对应工艺评审表 |

## 使用规则

1. **大文件不要硬转 Base64**：>10MB 时引导用户给 `file_url`，或先到 https://gerber.two-one.cn/Pcb 网页上传后用 `get_parse_record` 回查记录 ID。
2. **只用自建本地引擎**：全部解析在自有服务器完成，资料不得离开我方服务器体系；不要寻找或建议任何第三方云解析替代方案。
3. **`include_preview` 仅在用户明确要看预览图时开启**：SVG 单图可达数 MB，会占用上下文。
4. **解析耗时**：大板可能数十秒到数分钟（客户端超时已设 300s）。超时先调 `list_engines` 探活，再重试一次，仍失败如实告知，不要反复重试。
5. **不编造参数**：解析失败或字段缺失时，按 `message` / `missing` 说明资料问题，不要用经验值补齐。
6. **不主动删除记录**：`delete_parse_record` 已禁用，也不要引导用户去删除。
7. **隐私提醒**：解析记录保存在服务端（含上传文件与预览图），提醒用户勿上传涉密资料。
8. **DFM 失败不重试**：`run_dfm_check` 失败如实转述"该板几何过密，自动审查降级为参数级"，不循环重试。
