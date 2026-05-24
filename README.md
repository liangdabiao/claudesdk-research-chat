# ResearchChat — AI 深度研究助手

基于 **Claude Agent SDK** 的多 Agent 并行深度研究平台。用户输入研究问题后，系统自动调度 5 个专业研究技能，执行从问题细化、多路并行调研、综合验证到报告生成的全流程。

## 架构

```
用户浏览器 ←WebSocket→ Express Server ←→ Claude Agent SDK ←→ Skills
                          ↓
                   research_output/  (结构化研究报告)
```

- **后端**: Express + WebSocket + Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`)
- **前端**: React + Tailwind CSS + Vite，三栏布局（研究报告侧栏 + 对话区 + 执行日志）
- **AI 引擎**: 通过 Skills 系统驱动 5 个研究技能协同工作

## Skills 研究流水线

| 技能 | 功能 |
|------|------|
| `question-refiner` | 将模糊问题细化为结构化研究 Prompt |
| `research-executor` | 7 阶段深度研究流程，部署 3-5 个并行研究智能体 |
| `got-controller` | Graph of Thoughts 框架，多路径探索复杂主题 |
| `synthesizer` | 综合多个研究智能体的发现，解决矛盾，提取共识 |
| `citation-validator` | 逐一验证引用准确性，标注 A-E 质量评级 |

## 产出物结构

```
research_output/[研究主题]/
├── README.md              # 概览导航
├── executive_summary.md   # 执行摘要
├── full_report.md         # 完整研究报告
├── data/                  # 统计数据
├── sources/               # 参考书目 + 质量表
├── research_notes/        # 研究笔记
└── appendices/            # 方法论文档
```

## 快速开始

### 1. 环境要求

- Node.js >= 18
- npm >= 9

### 2. 配置环境变量

复制项目根目录的 `.env` 文件，确认以下配置：

```env
ANTHROPIC_API_KEY=your-api-key
ANTHROPIC_BASE_URL=https://api.deepseek.com/anthropic   # 或其他兼容 API
MODEL=deepseek-v4-flash                                    # 模型名称
PORT=3007
```

### 3. 安装依赖

```bash
npm install
```

### 4. 启动开发模式

```bash
npm run dev
```

这会同时启动：
- Vite 开发服务器（前端热更新）→ `http://localhost:5173`
- Express 后端服务器 → `http://localhost:3007`

访问 `http://localhost:5173` 即可使用。

### 5. 生产构建

```bash
npm run build
npm start
```

访问 `http://localhost:3007`。

## 使用方式

1. **直接提问** — 在输入框输入任何研究问题，如「帮我研究大语言模型在医疗领域的应用现状」
2. **快捷模板** — 点击欢迎页的四个模板快速开始：
   - 📚 学术研究
   - 📊 市场调研
   - 🔧 技术评估
   - 🏢 竞品分析
3. **上传资料** — 点击 📎 按钮上传 PDF/Word/TXT/CSV 等文件作为研究参考资料
4. **查看报告** — 左侧「研究报告」面板实时展示生成的报告文件，点击可预览
5. **执行日志** — 右侧面板显示 AI 调用的工具和执行状态

## 项目结构

```
research-chat/
├── server/
│   ├── index.ts           # Express + WebSocket 服务器
│   ├── agent-client.ts    # Claude Agent SDK 封装
│   ├── message-queue.ts   # 异步消息队列
│   └── logger.ts          # 文件日志
├── src/
│   ├── App.tsx            # 主界面组件
│   ├── types.ts           # TypeScript 类型定义
│   ├── hooks/
│   │   ├── useWebSocket.ts  # WebSocket 连接管理
│   │   └── useFileUpload.ts # 文件上传管理
│   ├── index.css          # Tailwind 样式
│   └── main.tsx           # 入口
├── .claude/skills/        # 5 个研究技能
├── research_output/       # 生成的报告（自动创建）
├── uploads/               # 上传的文件（自动创建）
└── package.json
```

## 技术栈

- **Claude Agent SDK** — AI Agent 调度和技能系统
- **Express** — HTTP + WebSocket 服务器
- **React 18** — 前端 UI
- **Tailwind CSS 4** — 样式
- **Vite 6** — 构建工具
- **TypeScript** — 类型安全



## 感谢和参考
https://linux.do/  感谢佬友，

https://github.com/liangdabiao/claudesdk-skill  AI生成claude-agent-sdk 项目