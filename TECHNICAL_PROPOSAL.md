# ResearchChat — 技术方案文档

## 一、项目概述

基于 **Claude Agent SDK** 构建的 AI 深度研究 Web 应用。用户输入任何研究问题，AI 通过 5 个协作技能执行完整的研究流程：问题细化 → 多Agent并行研究 → 发现综合 → 引用验证，生成高质量、带完整引用的研究报告。

### 核心价值

| 对比项 | 传统方式 | ResearchChat |
|--------|----------|-------------|
| 深度研究 | 手动搜索+整理，耗时数天 | AI 多Agent并行，分钟级完成 |
| 引用质量 | 容易遗漏来源 | 每个事实声明必须有 A-E 级引用 |
| 多源综合 | 人工对比矛盾 | Synthesizer 自动解决矛盾 |
| 研究质量 | 依赖个人经验 | GoT 图思维框架 + 链式验证 |

---

## 二、技能架构（核心）

### 2.1 五大研究技能

| # | 技能名 | 类型 | 核心功能 | 关键工具 |
|---|--------|------|----------|----------|
| 1 | **question-refiner** | 问题细化 | 将模糊问题转化为结构化研究 Prompt | Task, Read, Write |
| 2 | **research-executor** | 研究执行 | 7阶段深度研究 + 多Agent并行 | Task, WebSearch, WebFetch, Write |
| 3 | **got-controller** | 图思维控制 | Generate/Aggregate/Refine/Score 图操作 | Task, TodoWrite, Read, Write |
| 4 | **synthesizer** | 发现综合 | 多Agent发现合并 + 矛盾解决 + 共识提取 | Task, Read, Write, WebSearch |
| 5 | **citation-validator** | 引用验证 | 逐声明验证 + 来源质量评级 + 幻觉检测 | WebSearch, WebFetch, Read, Write |

### 2.2 技能依赖关系与工作流

```
用户输入研究问题
        ↓
┌───────────────────┐
│ question-refiner   │  ① 提出澄清问题 → 生成结构化 Prompt
└───────┬───────────┘
        ↓ 结构化 Prompt
┌───────────────────┐
│ research-executor  │  ② 7阶段研究 + 部署 3-5 个并行 Agent
│   ↕ (可选)         │
│ got-controller     │  ②' 复杂主题：图思维多路径探索
└───────┬───────────┘
        ↓ 多Agent原始发现
┌───────────────────┐
│ synthesizer        │  ③ 综合发现 + 解决矛盾 + 提取共识
└───────┬───────────┘
        ↓ 综合报告
┌───────────────────┐
│ citation-validator │  ④ 逐声明验证 + 质量评分 + 幻觉检测
└───────────────────┘
        ↓
    最终验证报告
```

### 2.3 research-executor 核心流程（7阶段）

| 阶段 | 名称 | 关键操作 |
|------|------|----------|
| 1 | Question Scoping | 验证结构化 Prompt 完整性 |
| 2 | Retrieval Planning | 分解为 3-7 子话题 + 生成搜索查询 |
| 3 | Iterative Querying | **部署并行 Task Agent**（3-5 Web + 1-2 学术 + 1 交叉验证） |
| 4 | Source Triangulation | 多源对比 + A-E 质量评级 + 矛盾识别 |
| 5 | Knowledge Synthesis | 结构化写作 + 行内引用 |
| 6 | Quality Assurance | 链式验证：生成验证问题 → 搜索证据 → 交叉确认 |
| 7 | Output & Packaging | 标准化文件夹输出 |

### 2.4 got-controller 图思维操作

| 操作 | 说明 | 触发条件 |
|------|------|----------|
| Generate(k) | 创建 k 条并行研究路径 | 分数 ≥ 7，探索新方向 |
| Aggregate(k) | 合并 k 条路径为更强综合 | 多条相关发现存在 |
| Refine(1) | 改进现有发现 | 分数 ≥ 6，需打磨 |
| Score | 评估质量（0-10） | 每次操作后 |
| KeepBestN(n) | 保留前 n 个，剪枝低质量 | 分数 < 6 或冗余 |

### 2.5 引用质量评级系统

| 等级 | 来源类型 | 示例 |
|------|----------|------|
| A | 同行评审期刊、Meta分析、RCT、监管机构 | Nature, NEJM, FDA |
| B | 队列研究、临床指南、权威分析师 | Gartner, Forrester |
| C | 专家意见、案例报告、公司白皮书 | 知名媒体、行业专家 |
| D | 预印本、会议摘要、无监督博客 | arXiv, Medium |
| E | 匿名内容、偏见来源、过时内容 | 无署名论坛帖 |

### 2.6 allowedTools 设计

```typescript
allowedTools: [
  "Skill",      // 跨技能调用
  "Task",       // 关键！部署并行研究Agent
  "WebSearch",  // 搜索来源 + 验证引用
  "Read",       // 读取研究文件和配置
  "Write",      // 保存研究报告
  "Glob",       # 查找已生成的研究文件
  "Grep",       // 搜索文件内容
  "TodoWrite",  // 多阶段任务追踪
]
```

---

## 三、系统架构

### 3.1 整体架构图

```
┌──────────────────────────────────────────────────────────────┐
│                     用户浏览器 (React)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │ 研究文件树    │  │  对话主区域   │  │  研究进度面板    │   │
│  │ (左侧 280px) │  │  (中间 flex)  │  │ (右侧 220px)    │   │
│  └──────────────┘  └──────────────┘  └──────────────────┘   │
└────────────────────────┬─────────────────────────────────────┘
                         │ WebSocket + REST API
┌────────────────────────┴─────────────────────────────────────┐
│                  Express Server (port 3007)                    │
│  ┌──────────┐  ┌───────────────┐  ┌──────────────────────┐  │
│  │ REST API │  │ WebSocket Hub │  │ AgentSession (SDK)    │  │
│  │ /api/*   │  │ /ws           │  │ query() + MessageQueue│  │
│  └──────────┘  └───────────────┘  └──────────────────────┘  │
└────────────────────────┬─────────────────────────────────────┘
                         │ Claude Agent SDK
┌────────────────────────┴─────────────────────────────────────┐
│             Claude AI + 5 Research Skills                     │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  Task Agent × N (并行研究) → WebSearch + WebFetch       │  │
│  │  文件输出 → research_output/ 标准化目录                   │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | React 18 + Tailwind CSS 4 + Vite 6 | 同系列项目统一技术栈 |
| 后端 | Express + WebSocket (ws) | 实时双向通信 |
| AI | Claude Agent SDK | `query()` + MessageQueue 对象格式 |
| 研究 | WebSearch + Task (并行Agent) | 多路径并行研究 |

---

## 四、后端设计

### 4.1 server/agent-client.ts

```typescript
allowedTools: [
  "Skill", "Task", "WebSearch",
  "Read", "Write", "Glob", "Grep", "TodoWrite",
],

systemPrompt: `你是 ResearchChat，一个专业的 AI 深度研究助手。

你拥有 5 个专业技能，形成完整的研究流水线：

一、问题细化
- question-refiner：将模糊研究问题转化为结构化研究 Prompt

二、研究执行
- research-executor：7阶段深度研究，部署 3-5 个并行 Agent 执行
- got-controller：Graph of Thoughts 图思维框架，复杂主题多路径探索

三、综合验证
- synthesizer：多Agent发现综合，解决矛盾，提取共识
- citation-validator：逐声明引用验证，来源质量 A-E 评级，幻觉检测

工作原则：
1. 每个事实性声明必须有完整引用（作者、日期、标题、URL/DOI）
2. 引用来源必须标注 A-E 质量等级
3. 不虚构数据、实验结果、认证或不存在的来源
4. 多源矛盾必须标注并给出最可靠判断
5. 用中文回复用户

文件输出：
- 研究报告 → research_output/[topic]/
  ├── README.md（概览导航）
  ├── executive_summary.md（执行摘要）
  ├── full_report.md（完整报告）
  ├── data/（统计数据）
  ├── sources/（参考书目 + 质量表）
  ├── research_notes/（研究笔记）
  └── appendices/（方法论文档）

用户上传的文件在 uploads/ 目录下。`,

maxTurns: 80,
```

### 4.2 server/index.ts

端口 `3007`，关键路由：

| 路由 | 方法 | 功能 |
|------|------|------|
| `/ws` | WebSocket | 实时双向通信 |
| `/api/upload` | POST | 文件上传（.pdf, .txt, .md, .csv, .xlsx） |
| `/api/research` | GET | 研究文件树（扫描 research_output/） |
| `/api/sessions` | GET | 活跃会话列表 |
| `/api/health` | GET | 健康检查 |
| `/research_output/*` | Static | 研究报告静态文件服务 |

### 4.3 报告目录结构

```
research_output/
└── [topic_name]/
    ├── README.md
    ├── executive_summary.md
    ├── full_report.md
    ├── data/
    ├── sources/
    ├── research_notes/
    └── appendices/
```

### 4.4 文件上传

| 格式 | 用途 |
|------|------|
| .pdf | 研究论文、报告 |
| .txt/.md | 研究笔记、需求文档 |
| .csv/.xlsx | 数据文件 |
| .doc/.docx | Word 文档 |

---

## 五、前端设计

### 5.1 三栏布局

```
┌──────────────┬──────────────────────────┬──────────────┐
│  研究文件树   │        对话主区域          │  研究进度    │
│  (280px)     │        (flex-1)           │  (220px)     │
│             │                          │             │
│ 📁 topic/   │  🔵 ResearchChat         │ Phase 1 ✅   │
│  📄 README  │                          │ Phase 2 ✅   │
│  📄 summary │  [AI消息 / 工具调用卡片]   │ Phase 3 ⏳   │
│  📁 sources │                          │ Phase 4 ... │
│   📄 biblio │                          │             │
│             │                          │ Agent 1 ✅   │
│ ┌─────────┐│                          │ Agent 2 ⏳   │
│ │文件预览  ││  ─────────────────────── │ Agent 3 ⏳   │
│ └─────────┘│  📎 [输入框] [发送]       │             │
└──────────────┴──────────────────────────┴──────────────┘
```

### 5.2 欢迎页模板

4 个快速启动模板：

| 模板 | 图标 | Prompt |
|------|------|--------|
| 学术研究 | 📚 | 「帮我深入研究一个学术主题」 |
| 市场调研 | 📊 | 「帮我做一个市场调研」 |
| 技术评估 | 🔧 | 「帮我评估一项技术方案」 |
| 竞品分析 | 🏢 | 「帮我做一个竞品分析」 |

### 5.3 进度追踪

右侧面板追踪 7 个研究阶段 + 并行 Agent 状态：
- `TodoWrite` tool → 识别研究阶段进度
- `Task` tool running/done → 显示并行 Agent 状态
- `Write` tool done → 报告文件已保存

### 5.4 配色方案

采用 **蓝色系** 主题（呼应学术/研究的严肃感）：

- 主色调: `blue-600` / `blue-500`
- 发送按钮: `bg-blue-600 hover:bg-blue-500`
- Focus ring: `focus:ring-blue-500`

---

## 六、与已有项目的差异对比

| 特性 | data | seedance | stock | amazon | ecom-image | **research** |
|------|------|----------|-------|--------|------------|-------------|
| 端口 | 3002 | 3003 | 3004 | 3005 | 3006 | **3007** |
| 技能数 | 1 | 1 | 7 | 5 | 1 | **5** |
| Bash工具 | ✅ | ❌ | ❌ | ✅ | ✅ | **❌** |
| WebSearch | ❌ | ❌ | ✅ | ❌ | ❌ | **✅（核心）** |
| Task并行 | ❌ | ❌ | ✅ | ✅ | ❌ | **✅（核心）** |
| 外部API | ❌ | ❌ | ❌ | Sorftime | GPT-Image | **❌** |
| 报告目录 | 1 | 1 | 2 | 2 | 1 | **1** |
| 上传格式 | txt/md | txt/md | pdf/xlsx | csv/xlsx | jpg/png | **pdf/doc/csv/xlsx** |
| 配色 | 蓝 | 紫 | 绿 | 橙 | 紫 | **蓝** |

**核心差异**：
1. 不需要 Bash — 无外部 API 调用或 Python 脚本，所有研究通过 WebSearch + Task Agent 完成
2. WebSearch 是核心工具 — 所有数据来源通过网络搜索获取
3. Task 并行是关键 — research-executor 部署 3-5 个并行 Agent 同时研究不同子话题
4. 唯一支持 .pdf/.doc 上传的项目 — 用户可提供已有研究材料

---

## 七、项目结构

```
research-chat/
├── .claude/skills/                  # 5 个 AI 研究技能
│   ├── question-refiner/            # 问题细化
│   │   ├── SKILL.md
│   │   ├── instructions.md
│   │   └── examples.md
│   ├── research-executor/           # 研究执行
│   │   ├── SKILL.md
│   │   ├── instructions.md
│   │   └── examples.md
│   ├── got-controller/              # 图思维控制
│   │   ├── SKILL.md
│   │   ├── instructions.md
│   │   └── examples.md
│   ├── synthesizer/                 # 发现综合
│   │   ├── SKILL.md
│   │   ├── instructions.md
│   │   └── examples.md
│   └── citation-validator/          # 引用验证
│       ├── SKILL.md
│       ├── instructions.md
│       └── examples.md
├── server/
│   ├── index.ts                     # Express + WebSocket (port 3007)
│   ├── agent-client.ts              # SDK 封装 + systemPrompt
│   ├── message-queue.ts             # 异步消息队列（对象格式）
│   └── logger.ts                    # 文件日志
├── src/
│   ├── App.tsx                      # 三栏布局（文件树+对话+进度）
│   ├── types.ts                     # TypeScript 类型定义
│   └── hooks/
│       ├── useWebSocket.ts          # WebSocket 连接管理
│       └── useFileUpload.ts         # 文件上传管理
├── research_output/                 # 研究报告输出（自动创建）
├── uploads/                         # 上传目录（自动创建）
├── package.json
├── tsconfig.json / tsconfig.server.json
├── vite.config.ts                   # 代理 → localhost:3007
├── .env                             # API 密钥 + 端口配置
└── README.md
```

---

## 八、实施步骤

1. **创建项目骨架** — package.json, tsconfig, vite.config, tailwind, .env
2. **创建后端** — server/ 目录（agent-client.ts 无 Bash，有 WebSearch + Task）
3. **创建前端** — src/ 目录（三栏布局，蓝色主题，7阶段进度追踪）
4. **部署 Skills** — 复制 research-skills/ 全部内容到 `.claude/skills/`
5. **安装依赖并验证** — npm install + npm run build + 端到端测试

---

## 九、注意事项

1. **无 Bash 依赖**：所有研究通过 WebSearch 和 Task Agent 完成，不需要 Python 或 curl
2. **maxTurns 设为 80**：research-executor 的 7 阶段流程较长，需要充足的 turn 数
3. **并行 Agent 部署**：research-executor 同时部署 3-5 个 Task Agent，需要确保 Task 工具可用
4. **引用完整性**：每个事实声明必须包含完整引用，citation-validator 会逐条验证
5. **研究报告目录**：输出到 `research_output/`，包含标准化的 7 个子目录
6. **文件上传支持 .pdf/.doc**：用户可上传已有研究材料供 AI 参考
7. **MessageQueue 使用对象格式**：复用 amazon-chat 修复的 `{ type: "user", message: { role: "user", content } }` 格式
