# tofila-pcb-dsh

ToFila PCB 解析技能包（DeepSeek Harness / dsh Bundle）。一条命令把 **pcb-parse Skill + tofila-pcb MCP 连接**装进 dsh，让 DeepSeek Agent 直接解析 PCB/Gerber 资料包、执行 DFM 工艺审查。

## 能力

- 上传 PCB 设计资料包（Gerber 压缩包 / Altium / PADS / KiCad 等整包）并解析：板幅、层数、叠层、线宽线距、钻孔、元件、百能兼容报价字段
- DFM 工艺审查闭环：解析 → `run_dfm_check` → `get_parse_report(scope=full)`，36 项检查 + HTML 报告
- 解析历史回查、免登录分享链接（1/7/30 天）、计费点数查询
- 全部解析在 ToFila 自建服务器完成，资料不出自有服务器体系

## 安装

```sh
dsh plugin --profile web add github:773872823/ToFilaPcb
```

装完重启 `dsh web` 即生效（Skill + MCP 连接自动配置，无需手动设置）。

### 手动安装（不用 Bundle）

1. Skill：把 `skills/pcb-parse/` 复制到 `~/.agents/skills/`（全局）或项目 `.dsh/skills/`；
2. MCP：在 profile 的 `cordis.patch.yml` 加入 [SKILL.md](skills/pcb-parse/SKILL.md) "环境自举"一节的 YAML 配置段。

## 使用

对话中直接说需求即可，例如：

- "解析这个资料包，告诉我板幅和层数"
- "对刚才那条记录跑一遍 DFM 检查"
- `/pcb-parse 解压在 D:\boards\板A.zip 的资料`

Agent 也可按 skill 描述自动加载。

## 计费

- 匿名：免费，按来源 IP 限额；
- 计费密钥：按 1 点/次扣费（解析），系统失败自动返还；余额查询 `get_my_quota`；
- 购买充值：https://gerber.two-one.cn/Price

## 隐私

解析记录保存在服务端（含上传文件与预览图），请勿上传涉密资料。

## 相关链接

- 服务首页：https://gerber.two-one.cn
- 网页端解析：https://gerber.two-one.cn/Pcb
- 价格：https://gerber.two-one.cn/Price

## License

MIT
