/**
 * 陌上个人网站内容配置文件
 * ------------------------------------------------------------
 * 修改本文件即可更新社媒链接、GitHub 项目、观点与文章，无需改动页面代码。
 * 提示：社媒与项目链接填入真实 URL 后，卡片会自动从“预留状态”切换为“可点击直达”。
 */
window.SITE_DATA = {
  profile: {
    name: "陌上",
    nameEn: "MOSHANG // EVENT HORIZON",
    tagline: "笼中鸟　井中雀",
    taglineEn: "BEYOND THE CAGE · ESCAPING GRAVITY",
    manifesto: "身处方寸，目向深空。以 AI 为翼，从边界之内走向奇点之外。",
    githubHandle: "cbc-bots",
    githubUrl: "https://github.com/cbc-bots"
  },

  // 四重身份演进轨道：点击/切换时将改变主页宣言与引力粒子速度
  stages: [
    {
      id: "enthusiast",
      index: "01",
      label: "爱好者",
      code: "ORBIT I · OBSERVER",
      speed: 0.65,
      glow: 0.85,
      quote: "带着纯粹的好奇与敬畏凝视技术奇点，捕捉每一次智能涌现带来的震颤。"
    },
    {
      id: "learner",
      index: "02",
      label: "学习者",
      code: "ORBIT II · DECODER",
      speed: 1.0,
      glow: 1.0,
      quote: "拆解原理、亲手复现，在高频试错中将零散直觉锻造成可迁移的系统认知。"
    },
    {
      id: "practitioner",
      index: "03",
      label: "从业者",
      code: "ORBIT III · BUILDER",
      speed: 1.5,
      glow: 1.15,
      quote: "把前沿模型能力落进真实工程与工作流，在算力、交互与价值之间建立秩序。"
    },
    {
      id: "leader",
      index: "04",
      label: "引领者",
      code: "ORBIT IV · NAVIGATOR",
      speed: 2.15,
      glow: 1.35,
      quote: "笼中鸟终将振翅，井中雀亦欲见沧海——不止追随浪潮，更去定义下一代人机范式。"
    }
  ],

  // 独立抽屉 01：社媒矩阵（已按需求预留五个位置）
  socials: [
    {
      id: "xiaohongshu",
      name: "小红书",
      en: "XIAOHONGSHU",
      channel: "CH-01",
      role: "视觉笔记 / AI 实战图鉴",
      desc: "分享 AI 工作流拆解、效率实验与有审美的技术灵感。",
      handle: "", // 填入你的小红书号或昵称，如 "@陌上"
      url: ""     // 填入主页链接
    },
    {
      id: "zhihu",
      name: "知乎",
      en: "ZHIHU",
      channel: "CH-02",
      role: "深度长文 / 理性思辨",
      desc: "系统化输出模型原理理解、行业观察与工程复盘回答。",
      handle: "",
      url: ""
    },
    {
      id: "x",
      name: "X",
      en: "X / TWITTER",
      channel: "CH-03",
      role: "全球前沿 / 实时信号",
      desc: "同步海外 AI 研究动态、开源项目速评与一线开发者对话。",
      handle: "",
      url: ""
    },
    {
      id: "guancha",
      name: "观猹",
      en: "WATCHA · 观猹",
      channel: "CH-04",
      role: "AI 产品观察 / 独立评鉴",
      desc: "记录新锐 AI 产品的体验洞察、交互拆解与趋势判断。",
      handle: "",
      url: ""
    },
    {
      id: "douyin",
      name: "抖音",
      en: "DOUYIN",
      channel: "CH-05",
      role: "动态演示 / 短视频表达",
      desc: "用直观的交互演示和短视频切片，让硬核 AI 触手可及。",
      handle: "",
      url: ""
    }
  ],

  // 独立抽屉 02：GitHub 项目（当前为高质感示例占位，可直接替换为你的真实仓库）
  projects: [
    {
      id: "orbit-agent",
      name: "Orbit-Agent",
      tag: "Agent",
      status: "EXAMPLE · ACTIVE",
      stars: "—",
      summary: "面向个人研究者的轻量级多步推理与情报聚合 Agent 骨架。",
      details: "采用极简状态机替代冗重框架，支持工具路由、上下文裁剪与可追踪推理链。此条目为示例占位，可在 data.js 中替换为你的真实 GitHub 仓库。",
      stack: ["TypeScript", "LLM Tool Use", "MCP"],
      repoUrl: "",
      demoUrl: ""
    },
    {
      id: "horizon-prompt-lab",
      name: "Horizon Eval Kit",
      tag: "工具",
      status: "EXAMPLE · WIP",
      stars: "—",
      summary: "本地优先的提示词回归测试与多模型输出横向对比台。",
      details: "用单文件配置即可对不同模型版本跑批量评测、对比延迟与结构化输出准确率，帮助你用数据而非感觉迭代 Prompt。",
      stack: ["Python", "Eval", "CLI"],
      repoUrl: "",
      demoUrl: ""
    },
    {
      id: "singularity-ui",
      name: "Singularity Motion",
      tag: "实验",
      status: "EXAMPLE · LAB",
      stars: "—",
      summary: "探索 AI 原生界面的物理动效、流式排版与空间抽屉交互实验集。",
      details: "把传统对话框升级为具有空间纵深与反馈张力的交互面板，研究生成式 UI 如何兼具神秘感与高信息密度。",
      stack: ["Canvas 2D", "CSS Motion", "Generative UI"],
      repoUrl: "",
      demoUrl: ""
    }
  ],

  // 独立抽屉 03：短观点与深度文章
  sparks: [
    {
      id: "spark-1",
      date: "2026.12",
      tag: "破界",
      content: "“笼中鸟，井中雀”不是自嘲，而是清醒的起点——承认自己所见有限，才会对未知保持饥饿，才有动力亲手掀开井口。"
    },
    {
      id: "spark-2",
      date: "2026.11",
      tag: "AI 工程",
      content: "下一阶段的护城河不再是“会不会调用模型”，而是你能否把隐性判断力抽象成可验证的上下文结构与反馈闭环。"
    },
    {
      id: "spark-3",
      date: "2026.10",
      tag: "交互范式",
      content: "聊天框只是 AI 时代的命令行。真正让人着迷的 AI 产品，一定会重新发明空间、时间与人的注意力分配方式。"
    },
    {
      id: "spark-4",
      date: "2026.09",
      tag: "学习方法",
      content: "在技术迭代按周计算的时代，最好的学习方式不是囤积书签，而是永远保持至少一个正在运行的最小实验项目。"
    }
  ],

  essays: [
    {
      id: "essay-cage-to-horizon",
      date: "2026.12.01",
      readTime: "3 MIN READ",
      tag: "自述",
      title: "从笼中鸟到事件视界：为什么我选择与 AI 同行",
      summary: "面对指数级演进的智能浪潮，个体如何在敬畏中建立自己的坐标与叙事。",
      body: [
        "很多人谈起 AI，要么陷入盲目的乐观，要么陷入被替代的焦虑。但如果你盯着一张黑洞吸积盘的照片看上十秒，会生出第三种情绪：敬畏。",
        "「笼中鸟，井中雀」是我给自己留下的注脚。每个时代的人都被困在各自的信息半径、认知惯性与工具边界里。承认自己在井底，并不卑微；真正危险的是以为井口就是全部天空。",
        "对我而言，AI 是一次罕见的逃逸速度。作为爱好者，它点燃了久违的探索欲；作为学习者，它把跨学科的门槛拉低到前所未有的高度；作为从业者，它迫使我们重新思考软件的本质——从确定性的逻辑堆砌，走向概率世界的意图编排。",
        "未来属于那些既懂底层规律、又有审美与人文定力的构建者。这座小站会持续记录我的实验、开源项目和每一次认知迭代——直到飞越视界。"
      ]
    },
    {
      id: "essay-agent-craft",
      date: "2026.11.18",
      readTime: "4 MIN READ",
      tag: "技术思考",
      title: "少即是多：我对轻量级 Agent 系统的三条设计原则",
      summary: "为什么过度复杂的编排往往适得其反，以及如何构建真正可控、可进化的智能工作流。",
      body: [
        "过去一年里，我们见过太多层层嵌套的多智能体框架：画在架构图上无比优雅，一跑真实任务却在上下文漂移和工具报错中迅速失控。",
        "原则一：把复杂性留在模型与清晰的工具契约里，而不是塞进晦涩的编排胶水层。每个工具的输入输出都应当像精密仪器一样干净。",
        "原则二：反馈闭环优先于一次性完美提示词。能够自己看到报错、读取结果、做出修正的最小循环，远胜过写满三千字规则的脆弱 Prompt。",
        "原则三：为人保留“介入与掌控”的优雅入口。最好的 AI 交互不是把人完全排除在外，而是让人以极低的摩擦随时校准方向。"
      ]
    }
  ]
};
