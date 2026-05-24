import { query } from "@anthropic-ai/claude-agent-sdk";
import path from "path";
import dotenv from "dotenv";
import { MessageQueue } from "./message-queue.js";
import { fileLog } from "./logger.js";

dotenv.config({ override: true });

export interface SDKMessage {
  type: string;
  subtype?: string;
  session_id?: string;
  message?: { role: string; content: any };
  result?: string;
  total_cost_usd?: number;
  duration_ms?: number;
}

export class AgentSession {
  private queue: MessageQueue;
  private outputIterator: AsyncIterator<SDKMessage> | null = null;
  public sdkSessionId: string | null = null;
  private started = false;

  constructor() {
    this.queue = new MessageQueue();
  }

  private ensureStarted() {
    if (this.started) return;
    this.started = true;

    fileLog("Agent", "Starting SDK | MODEL:", process.env.MODEL || "sonnet", "| BASE_URL:", process.env.ANTHROPIC_BASE_URL || "(default)");

    try {
      const stream = query({
        prompt: this.queue as any,
        options: {
          cwd: path.resolve(process.cwd()),
          settingSources: ["project"],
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
          model: process.env.MODEL || "sonnet",
          permissionMode: "bypassPermissions",
          stderr: (data: string) => {
            fileLog("SDK.stderr", data.replace(/\n$/, ""));
          },
          env: {
            ...process.env,
            ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
            ANTHROPIC_BASE_URL: process.env.ANTHROPIC_BASE_URL,
          },
        },
      });

      this.outputIterator = stream[Symbol.asyncIterator]();
    } catch (e) {
      fileLog("Agent", "FAILED to start:", e);
      this.started = false;
    }
  }

  sendMessage(content: string) {
    fileLog("UserMsg", content);
    this.ensureStarted();
    this.queue.push(content);
  }

  async *getOutputStream(): AsyncGenerator<SDKMessage> {
    while (!this.outputIterator) {
      await new Promise((r) => setTimeout(r, 50));
    }

    while (true) {
      try {
        const { value, done } = await this.outputIterator.next();
        if (done) break;
        if (value?.type === "system" && value?.subtype === "init") {
          this.sdkSessionId = value.session_id ?? null;
          fileLog("Agent", "Session init:", this.sdkSessionId);
        } else {
          this.logSDKMessage(value);
        }
        yield value;
      } catch (e) {
        fileLog("Agent", "Stream error:", e);
        break;
      }
    }
  }

  private logSDKMessage(msg: SDKMessage) {
    if (msg.type === "assistant" && msg.message) {
      for (const block of msg.message.content) {
        if (block.type === "text" && block.text) {
          fileLog("AI", block.text.substring(0, 200));
        }
        if (block.type === "tool_use") {
          fileLog("ToolCall", block.name, JSON.stringify(block.input));
        }
      }
    }
    if (msg.type === "result") {
      fileLog("Result", msg.subtype || "", "cost:", msg.total_cost_usd, "duration:", msg.duration_ms + "ms");
    }
  }

  close() {
    this.queue.close();
  }
}
