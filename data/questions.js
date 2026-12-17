/*
 * SQL Server 2019 刷题系统 · 题库数据
 * ------------------------------------------------------------
 * 题目范围：教材第 1 章、第 4 章、第 5 章、第 6 章、第 7 章「课后题」
 *          （不含「上机题」）
 *
 * 如何维护：
 *   1. 每道题是 questions 数组里的一个对象，照着已有题目增删即可；
 *   2. id 必须全库唯一；chapter 必须是 chapters 里已有的 id；
 *   3. type 为 "single"（单选）或 "multiple"（多选）；
 *   4. answer 是选项 key 组成的数组，例如 ["A"] 或 ["A","C"]；
 *   5. origin："original" 表示教材原题，"adapted" 表示由课后填空/简答/综合题改编；
 *   6. 修改后运行：node tools/validate_questions.js 进行校验。
 */

window.QUIZ_BANK = {
  meta: {
    title: "SQL Server 2019 数据库原理及应用 · 课后题题库",
    version: "1.0.0",
    updatedAt: "2026-12-17",
    scope: "第1章、第4章、第5章、第6章、第7章课后题（不含上机题）",
    answerNote:
      "第1章选择题答案与教材黄色标注核对一致；其余章节原书未附答案，答案与解析依据教材正文和 SQL Server 规则整理。由填空、简答、综合题改编的题目均标注「改编」，解析中保留参考要点。"
  },

  exam: {
    count: 15,
    minutes: 20
  },

  chapters: [
    { id: 1, code: "第1章", name: "数据库系统概述", tone: "blue", examQuota: 6 },
    { id: 4, code: "第4章", name: "使用SQL Server设计数据库", tone: "cyan", examQuota: 4 },
    { id: 5, code: "第5章", name: "使用SQL管理和设计数据库", tone: "violet", examQuota: 3 },
    { id: 6, code: "第6章", name: "T-SQL程序设计", tone: "amber", examQuota: 1 },
    { id: 7, code: "第7章", name: "高级查询", tone: "pink", examQuota: 1 }
  ],

  questions: [
    /* ==================== 第1章 数据库系统概述（25题） ==================== */
    {
      id: "ch1-01",
      chapter: 1,
      type: "single",
      origin: "original",
      source: "选择题第1题",
      stem: "（　）是位于用户与操作系统之间的一层数据管理软件，数据库在建立、使用和维护时由其统一管理、统一控制。",
      options: [
        { key: "A", text: "DBMS" },
        { key: "B", text: "DB" },
        { key: "C", text: "DBS" },
        { key: "D", text: "DBA" }
      ],
      answer: ["A"],
      explanation:
        "DBMS（数据库管理系统）是位于用户与操作系统之间的一层数据管理软件，负责数据库的建立、使用和维护，并进行统一管理、统一控制。DB 是数据库，DBS 是数据库系统，DBA 是数据库管理员。"
    },
    {
      id: "ch1-02",
      chapter: 1,
      type: "single",
      origin: "original",
      source: "选择题第2题",
      stem: "（　）是刻画一个数据模型性质最重要的方面，因此在数据库系统中人们通常按（　）的类型来命名数据模型。",
      options: [
        { key: "A", text: "数据结构" },
        { key: "B", text: "数据操纵" },
        { key: "C", text: "完整性约束" },
        { key: "D", text: "数据联系" }
      ],
      answer: ["A"],
      explanation:
        "数据结构描述数据的静态特性，包括数据的类型、内容、性质以及数据之间的联系，是刻画一个数据模型性质最重要的方面。数据库系统通常按数据结构的类型来命名数据模型，如层次模型、网状模型、关系模型。"
    },
    {
      id: "ch1-03",
      chapter: 1,
      type: "single",
      origin: "original",
      source: "选择题第3题",
      stem: "属于信息世界的模型是（　）。",
      options: [
        { key: "A", text: "数据模型" },
        { key: "B", text: "概念模型" },
        { key: "C", text: "非关系模型" },
        { key: "D", text: "关系模型" }
      ],
      answer: ["B"],
      explanation:
        "概念模型用于组织信息世界，是对现实世界的事物及其联系的第一层抽象，强调语义表达能力，常用 E-R 图表示，不依赖于具体的 DBMS。关系模型等属于面向计算机世界的逻辑模型。"
    },
    {
      id: "ch1-04",
      chapter: 1,
      type: "single",
      origin: "original",
      source: "选择题第4题",
      stem: "当数据库的（　）改变时，由数据库管理员对（　）映像做相应改变，可以使（　）保持不变，从而保证了数据的物理独立性。\n（1）模式　　（2）存储结构　　（3）外模式/模式　　（4）用户模式　　（5）模式/内模式",
      options: [
        { key: "A", text: "（1）（3）（4）" },
        { key: "B", text: "（1）（5）（3）" },
        { key: "C", text: "（2）（5）（1）" },
        { key: "D", text: "（1）（2）（4）" }
      ],
      answer: ["C"],
      explanation:
        "物理独立性是指用户的应用程序与数据库的物理存储相互独立。当数据库的存储结构（内模式，即（2））改变时，数据库管理员修改模式/内模式映像（（5）），使模式（概念模式，即（1））保持不变，从而应用程序不必修改。外模式/模式映像保证的是逻辑独立性。"
    },
    {
      id: "ch1-05",
      chapter: 1,
      type: "single",
      origin: "original",
      source: "选择题第5题",
      stem: "英文缩写 DBA 代表（　）。",
      options: [
        { key: "A", text: "数据库管理员" },
        { key: "B", text: "数据库管理系统" },
        { key: "C", text: "数据定义语言" },
        { key: "D", text: "数据操纵语言" }
      ],
      answer: ["A"],
      explanation:
        "DBA = Database Administrator，数据库管理员；DBMS = 数据库管理系统；DDL = 数据定义语言；DML = 数据操纵语言。"
    },
    {
      id: "ch1-06",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "填空题第1题",
      stem: "数据库就是长期存储在计算机内、____、____的数据集合。横线处应依次填入（　）。",
      options: [
        { key: "A", text: "有组织的、可共享的" },
        { key: "B", text: "无组织的、独立使用的" },
        { key: "C", text: "有组织的、不可共享的" },
        { key: "D", text: "分散的、可共享的" }
      ],
      answer: ["A"],
      explanation:
        "教材定义：数据库是长期存储在计算机内的、有组织的、可共享的数据集合。数据按一定的数据模型组织、存储和描述，由 DBMS 统一管理，可供多用户共享。"
    },
    {
      id: "ch1-07",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "填空题第2题",
      stem: "数据管理技术已经历了（　）3 个发展阶段。",
      options: [
        { key: "A", text: "人工管理阶段、文件系统阶段、数据库系统阶段" },
        { key: "B", text: "文件系统阶段、人工管理阶段、数据库系统阶段" },
        { key: "C", text: "人工管理阶段、数据库系统阶段、文件系统阶段" },
        { key: "D", text: "数据库系统阶段、文件系统阶段、人工管理阶段" }
      ],
      answer: ["A"],
      explanation:
        "教材小结将数据管理技术的发展概括为人工管理阶段、文件系统阶段和数据库系统阶段（教材表 1.1 另列“高级数据库阶段”作为后续发展）。人工管理阶段数据不保存、不共享；文件系统阶段数据以文件形式长期保存，但冗余大、独立性差；数据库系统阶段由 DBMS 统一管理，数据结构化、共享性高、独立性好。"
    },
    {
      id: "ch1-08",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "填空题第3题",
      stem: "数据模型通常由（　）3 个要素组成。",
      options: [
        { key: "A", text: "数据结构、数据操作、数据的约束条件" },
        { key: "B", text: "数据结构、数据查询、数据更新" },
        { key: "C", text: "数据定义、数据操纵、数据控制" },
        { key: "D", text: "实体、属性、联系" }
      ],
      answer: ["A"],
      explanation:
        "数据模型由 3 个要素构成：①数据结构，描述系统的静态特性，即对象类型、内容、性质以及数据之间的联系；②数据操作，描述系统的动态特性，包括检索、更新（插入、删除、修改）等操作及操作规则；③数据的约束条件，即完整性规则，也称完整性约束。"
    },
    {
      id: "ch1-09",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "填空题第4题",
      stem: "用二维表结构表示实体以及实体间联系的数据模型称为（　）数据模型。",
      options: [
        { key: "A", text: "层次" },
        { key: "B", text: "网状" },
        { key: "C", text: "关系" },
        { key: "D", text: "面向对象" }
      ],
      answer: ["C"],
      explanation:
        "关系模型用二维表（关系）表示实体以及实体之间的联系，是当前最常用的逻辑数据模型之一。层次模型用树形结构表示数据，网状模型用图结构表示数据。"
    },
    {
      id: "ch1-10",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "填空题第5题",
      stem: "在数据库的三级模式体系结构中，外模式与模式之间的映像实现了数据库的（　）独立性。",
      options: [
        { key: "A", text: "物理" },
        { key: "B", text: "逻辑" },
        { key: "C", text: "数据" },
        { key: "D", text: "程序" }
      ],
      answer: ["B"],
      explanation:
        "外模式/模式映像保证了数据的逻辑独立性：当模式改变时，数据库管理员修改该映像，可使外模式和应用程序保持不变。模式/内模式映像保证的是物理独立性。"
    },
    {
      id: "ch1-11",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第1题",
      stem: "在计算机数据管理技术发展的 3 个阶段中，数据由 DBMS 统一管理、数据结构化且共享性最高的阶段是（　）。",
      options: [
        { key: "A", text: "人工管理阶段" },
        { key: "B", text: "文件系统阶段" },
        { key: "C", text: "数据库系统阶段" },
        { key: "D", text: "高级数据库阶段" }
      ],
      answer: ["C"],
      explanation:
        "数据库系统阶段：数据由 DBMS 统一管理和控制，数据结构化，共享性高、冗余度低，数据独立性好。人工管理阶段数据不保存、不共享，程序与数据一一对应；文件系统阶段虽能长期保存文件，但数据仍面向应用，冗余大、独立性差、易产生数据不一致。"
    },
    {
      id: "ch1-12",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第1题",
      stem: "在数据管理技术发展的 3 个阶段中，数据不长期保存、不具有独立性，一组数据只能对应一个程序，这是（　）的特点。",
      options: [
        { key: "A", text: "人工管理阶段" },
        { key: "B", text: "文件系统阶段" },
        { key: "C", text: "数据库系统阶段" },
        { key: "D", text: "分布式数据库阶段" }
      ],
      answer: ["A"],
      explanation:
        "人工管理阶段（20 世纪 50 年代中期以前）没有大容量外存和专门的数据管理软件，数据面向具体应用，不长期保存、不能共享，程序与数据一一对应，数据冗余大。"
    },
    {
      id: "ch1-13",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第1题",
      stem: "下列关于文件系统阶段的说法，正确的是（　）。",
      options: [
        { key: "A", text: "数据完全由应用程序管理，不能长期保存" },
        { key: "B", text: "数据以文件形式长期保存，但数据冗余大、独立性差，容易出现数据不一致" },
        { key: "C", text: "数据由 DBMS 统一管理，具有高度的独立性" },
        { key: "D", text: "数据完全面向整个系统，冗余度最低" }
      ],
      answer: ["B"],
      explanation:
        "文件系统阶段（20 世纪 50 年代后期至 60 年代中期）数据以文件形式长期保存，程序与文件之间有一定的独立性；但文件仍面向具体应用，数据冗余大、不一致、独立性差，并存在并发访问异常。A 描述的是人工管理阶段，C、D 描述的是数据库系统阶段。"
    },
    {
      id: "ch1-14",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第2题",
      stem: "下列关于数据库（DB）的描述，最准确的是（　）。",
      options: [
        { key: "A", text: "长期存储在计算机内、有组织的、可共享的数据集合" },
        { key: "B", text: "位于用户与操作系统之间的一层数据管理软件" },
        { key: "C", text: "存储记录的计算机系统，包括硬件、软件、数据库和用户" },
        { key: "D", text: "负责数据库建立、使用和维护的数据库管理员" }
      ],
      answer: ["A"],
      explanation:
        "数据库（DB）是长期存储在计算机内的、有组织的、可共享的数据集合，数据按一定数据模型组织、存储和描述，由 DBMS 统一管理，多用户共享。B 是数据库管理系统（DBMS），C 是数据库系统（DBS），D 是数据库管理员（DBA）。"
    },
    {
      id: "ch1-15",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第2题",
      stem: "数据库管理系统（DBMS）是（　）。",
      options: [
        { key: "A", text: "长期存储在计算机内的数据集合" },
        { key: "B", text: "位于用户与操作系统之间的一层数据管理软件，能科学地组织、存储数据，并高效地获取和维护数据" },
        { key: "C", text: "一台专门存储数据的服务器" },
        { key: "D", text: "一种面向最终用户的数据库应用系统" }
      ],
      answer: ["B"],
      explanation:
        "DBMS 是位于用户与操作系统之间的一层数据管理软件，由一组计算机程序构成，能对数据库进行有效管理，并为用户提供使用数据库的软件环境。它主要负责数据定义、数据操纵、数据库运行管理、数据库的建立与维护等。"
    },
    {
      id: "ch1-16",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第2题",
      stem: "数据库系统（DBS）在计算机系统中引入数据库后的组成通常包括（　）。",
      options: [
        { key: "A", text: "数据库、数据库管理系统（及其开发工具）、应用系统、数据库管理员和用户（以及支撑它的硬件、软件）" },
        { key: "B", text: "仅数据库和数据库管理员" },
        { key: "C", text: "仅 DBMS 和应用程序" },
        { key: "D", text: "数据库、编译系统和操作系统" }
      ],
      answer: ["A"],
      explanation:
        "数据库系统（DBS）是由数据库、数据库管理系统（及其开发工具）、应用系统、数据库管理员（DBA）和用户组成的、带有数据库的计算机系统，并需要相应的硬件、软件支撑。教材又将数据库系统的组成概括为数据库、硬件、软件和用户四部分。"
    },
    {
      id: "ch1-17",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第3题",
      stem: "从数据库开发的方法和过程看，数据模型分为（　）3 类。",
      options: [
        { key: "A", text: "概念模型、逻辑模型、物理模型" },
        { key: "B", text: "层次模型、网状模型、关系模型" },
        { key: "C", text: "数据结构、数据操作、数据约束" },
        { key: "D", text: "外模式、模式、内模式" }
      ],
      answer: ["A"],
      explanation:
        "按数据库开发的方法和过程，数据模型分为：概念模型（面向信息世界，如 E-R 模型）、逻辑模型（面向计算机世界，如层次模型、网状模型、关系模型）、物理模型（面向计算机物理存储，描述数据的存取方法和存储结构）。B 是常见的逻辑模型类型，D 是数据库的三级模式。"
    },
    {
      id: "ch1-18",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第3题",
      stem: "下列模型中，不属于逻辑模型的是（　）。",
      options: [
        { key: "A", text: "层次模型" },
        { key: "B", text: "网状模型" },
        { key: "C", text: "关系模型" },
        { key: "D", text: "E-R 模型" }
      ],
      answer: ["D"],
      explanation:
        "逻辑模型是信息世界中的概念和联系在计算机世界中的表示方法，主要包括层次模型、网状模型和关系模型。E-R 模型属于概念模型，用于信息世界的建模。"
    },
    {
      id: "ch1-19",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第3题",
      stem: "关于物理模型，下列说法正确的是（　）。",
      options: [
        { key: "A", text: "它面向信息世界，强调语义表达能力，常用 E-R 图表示" },
        { key: "B", text: "它是从计算机物理存储角度对数据建模，描述数据在物理设备上的存取方法和表现形式" },
        { key: "C", text: "它与具体 DBMS 和硬件无关，只是用户看到的数据视图" },
        { key: "D", text: "它就是数据库的三级模式结构" }
      ],
      answer: ["B"],
      explanation:
        "物理模型从计算机物理存储角度对数据建模，描述数据在物理设备上的存取方法和表现形式，以实现数据的高效存取；它依赖于具体的 DBMS 和硬件。A 是概念模型，C 混淆了物理模型与概念模型/外模式，D 错误。"
    },
    {
      id: "ch1-20",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第2题（拓展）",
      stem: "下列不属于数据库系统主要特点的是（　）。",
      options: [
        { key: "A", text: "数据结构化" },
        { key: "B", text: "数据共享性高、冗余度低、易扩充" },
        { key: "C", text: "数据独立性高" },
        { key: "D", text: "数据完全面向具体应用，由应用程序各自管理，冗余度高" }
      ],
      answer: ["D"],
      explanation:
        "教材将数据库系统的特点概括为：数据结构化；数据集成与共享（共享性高、冗余度低、易扩充）；数据独立性好；方便的外部接口；由 DBMS 统一管理和控制。D 描述的是人工管理阶段或文件系统阶段的缺点。"
    },
    {
      id: "ch1-21",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第2题（拓展）",
      stem: "数据库系统由 DBMS 统一管理和控制，这种控制主要包括（　）。",
      options: [
        { key: "A", text: "数据安全性保护、数据完整性检查、并发控制、数据库恢复" },
        { key: "B", text: "仅数据备份和删除" },
        { key: "C", text: "仅用户登录和退出" },
        { key: "D", text: "仅数据定义和数据查询" }
      ],
      answer: ["A"],
      explanation:
        "DBMS 的统一控制机制包括：①数据安全性保护，防止非法使用造成数据泄露或破坏；②数据完整性检查，保证数据的正确性、有效性和相容性；③并发控制，多用户同时访问时防止相互干扰；④数据库恢复，在故障后把数据库恢复到一致状态。"
    },
    {
      id: "ch1-22",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "综合题第1、2题",
      stem: "在 E-R 图中，矩形、椭圆形和菱形分别用来表示（　）。",
      options: [
        { key: "A", text: "实体型、属性、联系" },
        { key: "B", text: "实体型、联系、属性" },
        { key: "C", text: "属性、实体型、联系" },
        { key: "D", text: "联系、属性、实体型" }
      ],
      answer: ["A"],
      explanation:
        "E-R 图（实体-联系图）中：矩形表示实体型，椭圆形表示属性，菱形表示联系；用直线连接相关对象，并在连线上标出联系的类型（1:1、1:n、m:n）。"
    },
    {
      id: "ch1-23",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "综合题第1题",
      stem: "设计“学生管理系统”E-R 图时，若一名学生可以选修多门课程，一门课程可以被多名学生选修，则学生与课程之间的联系类型是（　）。",
      options: [
        { key: "A", text: "1:1" },
        { key: "B", text: "1:n" },
        { key: "C", text: "m:n" },
        { key: "D", text: "没有联系" }
      ],
      answer: ["C"],
      explanation:
        "学生与课程之间是多对多（m:n）联系，选修联系本身还可带“成绩”等属性，必要时转换为独立的关系模式。学生管理系统的参考 E-R 结构：学院 1:n 系，系 1:n 班，班 1:n 学生，学生 m:n 课程（课程可再设课程号、课程名、学分等属性）。"
    },
    {
      id: "ch1-24",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "综合题第2题",
      stem: "设计“银行存储管理系统”E-R 图时，若一位储户可以开立多个储蓄账户，每个账户只属于一位储户，则储户与储蓄账户之间的联系类型是（　）。",
      options: [
        { key: "A", text: "1:1" },
        { key: "B", text: "1:n" },
        { key: "C", text: "m:n" },
        { key: "D", text: "没有联系" }
      ],
      answer: ["B"],
      explanation:
        "一位储户对应多个账户，一个账户只属于一位储户，因此储户与储蓄账户是 1:n 联系。银行存储管理系统（教材原文为“存储”，按储蓄业务理解）的参考 E-R 结构：储户 1:n 储蓄账户，储蓄账户 1:n 存取款交易明细；储户可有姓名、身份证号等属性，账户可有账号、余额、开户日期等属性，交易可有类型、金额、时间等属性。"
    },
    {
      id: "ch1-25",
      chapter: 1,
      type: "single",
      origin: "adapted",
      source: "简答题第4题",
      stem: "数据库系统的三级模式结构由（　）组成。",
      options: [
        { key: "A", text: "外模式、模式、内模式" },
        { key: "B", text: "概念模型、逻辑模型、物理模型" },
        { key: "C", text: "数据结构、数据操作、完整性约束" },
        { key: "D", text: "数据库、DBMS、用户" }
      ],
      answer: ["A"],
      explanation:
        "数据库系统采用三级模式结构：外模式（子模式/用户模式）是用户能看到的数据视图；模式（概念模式）是数据库中全部数据的逻辑结构和特征的描述；内模式（存储模式）是数据的物理结构和存储方式的描述。两级映像中，外模式/模式映像保证逻辑独立性，模式/内模式映像保证物理独立性。（教材课后题写作“简述三级模型”，对应三级模式结构。）"
    },

    /* ==================== 第4章 使用SQL Server设计数据库（8题） ==================== */
    {
      id: "ch4-01",
      chapter: 4,
      type: "multiple",
      origin: "original",
      source: "选择题第1题",
      stem: "现有用户表 userInfo(userID, userName, password)，可以按（　）设置主键。",
      options: [
        { key: "A", text: "如果不能有同时重复的 userName 和 password，那么 userName 和 password 可以组合在一起作为主键" },
        { key: "B", text: "根据选择主键的最小性原则，最好采用 userID 作为主键" },
        { key: "C", text: "根据选择主键的最小性原则，最好采用 userName 和 password 作为主键" },
        { key: "D", text: "如果采用 userID 作为主键，那么在 userID 列输入的数值允许为空" }
      ],
      answer: ["A", "B"],
      explanation:
        "主键值必须唯一且非空，D 错。userID 能唯一标识一行且是单列，按最小性原则应优先选 userID 作为主键，B 对、C 错。若业务上 userName 与 password 的组合不会重复，也可用这两列组成复合主键，A 对。"
    },
    {
      id: "ch4-02",
      chapter: 4,
      type: "multiple",
      origin: "original",
      source: "选择题第2题",
      stem: "对于标识列，以下说法正确的是（　）。",
      options: [
        { key: "A", text: "在使用 SQL 语句插入数据时，可以为标识列指定要插入的值" },
        { key: "B", text: "在设定标识时，必须同时指定标识种子和标识递增量" },
        { key: "C", text: "若设定标识时未指定标识递增量，那么在使用 SQL 语句插入数据时可以为标识列指定递增值" },
        { key: "D", text: "只能把主键设置为标识列" }
      ],
      answer: ["A"],
      explanation:
        "A 正确：默认情况下标识列由系统自动生成、不允许用户直接赋值；但执行 SET IDENTITY_INSERT 表名 ON 后，可以在 INSERT 语句中为标识列显式指定值。B 错：IDENTITY 的种子和递增量都可以省略，默认均为 1。C 错：省略递增量时使用默认值 1，由系统自动递增，不能借此在 INSERT 中指定递增值。D 错：标识列不要求是主键，一张表只能有一个标识列；教材示例中 stuSeat 也可设为标识列。"
    },
    {
      id: "ch4-03",
      chapter: 4,
      type: "multiple",
      origin: "original",
      source: "选择题第3题",
      stem: "现有 user(userID, userName, salary, deptid, email) 和 department(deptid, deptname) 两张表，下面（　）应采用检查约束来实现。",
      options: [
        { key: "A", text: "若 department 表中不存在 deptid 为 2 的记录，则不允许在 user 表中插入 deptid 为 2 的数据行" },
        { key: "B", text: "若 user 表中已经存在 userID 为 10 的记录，则不允许在 user 表中再次插入 userID 为 10 的数据行" },
        { key: "C", text: "user 表中的 salary（薪水）值必须在 1000 元以上" },
        { key: "D", text: "若 user 表的 email 列允许为空，则向 user 表中插入数据时可以不输入 email 值" }
      ],
      answer: ["C"],
      explanation:
        "A 是外键约束（参照完整性），保证 user.deptid 参照 department.deptid；B 是主键或唯一约束，保证 userID 不重复；C 限制 salary 的取值范围，是检查约束（CHECK）；D 只是允许 email 列为 NULL，不输入时取 NULL，不属于检查约束。"
    },
    {
      id: "ch4-04",
      chapter: 4,
      type: "multiple",
      origin: "original",
      source: "选择题第4题",
      stem: "在定义表时，对列中进行的取值范围和格式限制称为（　）。",
      options: [
        { key: "A", text: "唯一性约束" },
        { key: "B", text: "检查约束" },
        { key: "C", text: "主键约束" },
        { key: "D", text: "默认约束" }
      ],
      answer: ["B"],
      explanation:
        "检查约束（CHECK）用于限制列中数据的取值范围和格式，例如 CHECK (salary >= 1000)。唯一性约束保证列值不重复；主键约束保证唯一且非空；默认约束为列提供默认值。"
    },
    {
      id: "ch4-05",
      chapter: 4,
      type: "multiple",
      origin: "original",
      source: "选择题第5题",
      stem: "下列（　）对象可以在 SQL Server 2019 的 SSMS 中创建。",
      options: [
        { key: "A", text: "用户数据库" },
        { key: "B", text: "用户表" },
        { key: "C", text: "约束" },
        { key: "D", text: "触发器" }
      ],
      answer: ["A", "B", "C", "D"],
      explanation:
        "SSMS（SQL Server Management Studio）既可以通过图形界面创建用户数据库、用户表、约束和触发器，也可以在“新建查询”中用 T-SQL 语句创建，四种对象都可以创建。"
    },
    {
      id: "ch4-06",
      chapter: 4,
      type: "single",
      origin: "adapted",
      source: "简答题第1题",
      stem: "SQL Server 服务已启动、数据库 NetBar 正在使用时，能否直接删除或复制、粘贴它的物理文件？正确的处理方式是（　）。",
      options: [
        { key: "A", text: "可以直接删除，SQL Server 会自动重建物理文件" },
        { key: "B", text: "可以直接复制、粘贴，文件不会被 SQL Server 占用" },
        { key: "C", text: "不能直接操作；应先分离数据库，再复制、移动或删除物理文件，需要使用时再附加数据库" },
        { key: "D", text: "必须先卸载 SQL Server，才能复制或移动数据库文件" }
      ],
      answer: ["C"],
      explanation:
        "数据库在线时，SQL Server 会占用其数据文件和日志文件，直接删除或复制、粘贴可能导致数据库损坏或操作失败。正确做法：在 SSMS 中右击数据库 → 任务 → 分离（或使用 sp_detach_db），分离成功后再复制、移动或删除 .mdf、.ldf 等物理文件；要恢复使用时，右击“数据库” → 附加（或使用 CREATE DATABASE ... FOR ATTACH）并选中主数据文件。删除数据库更应谨慎，删除后物理文件也会被一起删除，一般无法恢复。"
    },
    {
      id: "ch4-07",
      chapter: 4,
      type: "single",
      origin: "adapted",
      source: "简答题第2题",
      stem: "要把某个数据库从原物理位置移动到新的物理位置，下列做法最合适的是（　）。",
      options: [
        { key: "A", text: "在数据库在线时直接剪切 .mdf 和 .ldf 文件到新目录" },
        { key: "B", text: "先分离数据库，把物理文件移动到新位置，再通过“附加数据库”重新附加" },
        { key: "C", text: "直接修改数据库名，系统会自动移动物理文件" },
        { key: "D", text: "删除原数据库，在新位置重新建一个同名空数据库" }
      ],
      answer: ["B"],
      explanation:
        "教材给出的常用方法：①右击数据库 → 任务 → 分离；②把 .mdf、.ldf（以及 .ndf）文件复制或移动到新目录；③右击“数据库” → 附加，选择新位置的主数据文件。也可用 ALTER DATABASE ... MODIFY FILE 修改文件路径后，将数据库脱机、移动文件再联机。不能在数据库在线时直接剪切文件，D 会丢失数据。"
    },
    {
      id: "ch4-08",
      chapter: 4,
      type: "single",
      origin: "adapted",
      source: "简答题第3题",
      stem: "如果 SQL Server 的系统数据库 master 被误删除了，下列说法正确的是（　）。",
      options: [
        { key: "A", text: "master 被删除后 SQL Server 仍能正常启动，用户数据库不受任何影响" },
        { key: "B", text: "只能重装操作系统，所有用户数据库都无法恢复" },
        { key: "C", text: "SQL Server 将无法启动；可用有效备份恢复 master，或通过安装程序重建 master，再附加或还原用户数据库" },
        { key: "D", text: "用户数据库也会随 master 一起被自动删除，无法恢复" }
      ],
      answer: ["C"],
      explanation:
        "master 记录 SQL Server 的服务器级系统信息及用户数据库的位置等，被误删后实例通常无法启动。恢复办法：用有效备份还原 master；若没有备份，可用 SQL Server 安装程序重建系统数据库，然后再还原其他系统数据库。用户数据库的 .mdf、.ldf 文件通常仍在原位置，可在 master 恢复后附加；若有备份也可直接还原。最好的办法是做好日常备份：定期备份系统库和用户库，把备份放到不同磁盘或异机，并记录数据库文件的位置。"
    },

    /* ==================== 第5章 使用SQL管理和设计数据库（5题） ==================== */
    {
      id: "ch5-01",
      chapter: 5,
      type: "multiple",
      origin: "original",
      source: "选择题第1题",
      stem: "执行 SQL 语句“SELECT * FROM stuInfo WHERE stuNo LIKE '010[^0]%[A,B,C]%'”，可能会查询出的 stuNo 是（　）。",
      options: [
        { key: "A", text: "01053090A" },
        { key: "B", text: "01003090A01" },
        { key: "C", text: "01053090D09" },
        { key: "D", text: "0101A01" }
      ],
      answer: ["A", "D"],
      explanation:
        "模式 '010[^0]%[A,B,C]%' 的含义：以 010 开头；第 4 个字符不是 0（[^0]）；中间可有任意个字符（%）；之后必须出现 A、B、C 或逗号中的一个字符（[A,B,C]）；最后可有任意个字符。A：第 4 位是 5，且有 A，匹配。B：第 4 位是 0，不匹配。C：第 4 位是 5，但字符串中没有 A、B、C，不匹配。D：第 4 位是 1，且有 A，% 可以匹配空串，匹配。"
    },
    {
      id: "ch5-02",
      chapter: 5,
      type: "single",
      origin: "original",
      source: "选择题第2题",
      stem: "使用以下（　）可以进行模糊查询。",
      options: [
        { key: "A", text: "OR" },
        { key: "B", text: "NOT BETWEEN" },
        { key: "C", text: "NOT IN" },
        { key: "D", text: "LIKE" }
      ],
      answer: ["D"],
      explanation:
        "LIKE 用于模糊查询，配合通配符使用：%（任意多个字符）、_（任意单个字符）、[]（指定范围或集合中的单个字符）、[^]（不在指定集合中的单个字符）。OR 用于组合多个条件，BETWEEN 用于范围查询，IN 用于集合成员判断。"
    },
    {
      id: "ch5-03",
      chapter: 5,
      type: "single",
      origin: "original",
      source: "选择题第3题",
      stem: "对于成绩表 scores(stuNo, cNo, score)，以下（　）语句返回成绩表中的最低分。",
      options: [
        { key: "A", text: "SELECT MAX(score) FROM scores" },
        { key: "B", text: "SELECT TOP 1 score FROM scores ORDER BY score ASC" },
        { key: "C", text: "SELECT MIN(score) FROM scores" },
        { key: "D", text: "SELECT TOP 1 score FROM scores ORDER BY score DESC" }
      ],
      answer: ["C"],
      explanation:
        "MIN(score) 是求最低分的聚合函数，选 C。A 求最高分；D 按降序取第一条，得到最高分；B 按升序取第一条，在表非空时也能得到一条最低分记录，但它不是聚合计算，空表时返回空结果集而不是一行 NULL，本题按教材意图选 C。"
    },
    {
      id: "ch5-04",
      chapter: 5,
      type: "single",
      origin: "original",
      source: "选择题第4题",
      stem: "有订单表 orders(customerID, orderMoney)，orderMoney 代表单次订购额。下面（　）语句可以查询每个客户的订购次数和每个客户的订购总金额。",
      options: [
        { key: "A", text: "SELECT customerID, COUNT(DISTINCT(customerID)), SUM(orderMoney) FROM orders GROUP BY customerID" },
        { key: "B", text: "SELECT customerID, COUNT(DISTINCT(customerID)), SUM(orderMoney) FROM orders ORDER BY customerID" },
        { key: "C", text: "SELECT customerID, COUNT(customerID), SUM(orderMoney) FROM orders ORDER BY customerID" },
        { key: "D", text: "SELECT customerID, COUNT(customerID), SUM(orderMoney) FROM orders GROUP BY customerID" }
      ],
      answer: ["D"],
      explanation:
        "按客户分组统计要用 GROUP BY customerID，B、C 只排序不分组，SELECT 中同时出现非聚合列和聚合函数会报错。A 中 COUNT(DISTINCT customerID) 统计的是每组不同客户的数量，每组恒为 1，不是订购次数。D 中 COUNT(customerID) 统计每组客户 ID 非空的行数，即该客户的订单数，SUM(orderMoney) 求该客户订单总金额。"
    },
    {
      id: "ch5-05",
      chapter: 5,
      type: "single",
      origin: "original",
      source: "选择题第5题",
      stem: "有学生信息表 stuInfo(stuNo, stuName, stuSex, stuAge, stuEmail, stuAddress)，以下（　）语句能查出未填写 Email 信息的同学。",
      options: [
        { key: "A", text: "SELECT * FROM stuInfo WHERE stuEmail =''" },
        { key: "B", text: "SELECT * FROM stuInfo WHERE stuEmail =NULL" },
        { key: "C", text: "SELECT * FROM stuInfo WHERE stuEmail IS NULL" },
        { key: "D", text: "SELECT * FROM stuInfo WHERE stuEmail =' '" }
      ],
      answer: ["C"],
      explanation:
        "未填写 Email 时列值为 NULL。SQL 中判断空值必须用 IS NULL（或 IS NOT NULL），不能用 = NULL、= '' 或 = ' '：= NULL 把 NULL 当普通值比较，结果不为真；空串或空格是具体字符串，并不等于 NULL。"
    },

    /* ==================== 第6章 T-SQL程序设计（2题） ==================== */
    {
      id: "ch6-01",
      chapter: 6,
      type: "single",
      origin: "original",
      source: "选择题第1题",
      stem: "执行 ALTER TABLE userInfo ADD CONSTRAINT UQ_userID UNIQUE(userID) 语句，为 userInfo 表的（　）字段添加了（　）约束。",
      options: [
        { key: "A", text: "userID；主键约束" },
        { key: "B", text: "userID；唯一约束" },
        { key: "C", text: "UQ_userID；外键约束" },
        { key: "D", text: "UQ_userID；检查约束" }
      ],
      answer: ["B"],
      explanation:
        "UNIQUE(userID) 表示对 userID 列建立唯一约束，约束名为 UQ_userID，要求该列取值不能重复（但可包含一个 NULL）。主键约束用 PRIMARY KEY，外键用 FOREIGN KEY ... REFERENCES，检查约束用 CHECK。注意：教材原题把 CONSTRAINT 印成了 CONSTRATIN，实际书写应为 CONSTRAINT。"
    },
    {
      id: "ch6-02",
      chapter: 6,
      type: "single",
      origin: "original",
      source: "选择题第2题",
      stem: "下面 T-SQL 代码运行后的结果是（　）。\nDECLARE @counter int = 1\nWHILE @counter < 3\nBEGIN\n    SET @counter = @counter + 1\n    PRINT CONVERT(varchar(4), @counter)\n    BREAK\n    PRINT 'hello'\nEND",
      options: [
        { key: "A", text: "2\nhello" },
        { key: "B", text: "2" },
        { key: "C", text: "2\nHello\n3\nhello" },
        { key: "D", text: "2\n3" }
      ],
      answer: ["B"],
      explanation:
        "变量 @counter 初值为 1；满足 WHILE 1 < 3 进入循环，先加 1 变成 2，PRINT 输出 2；随后执行 BREAK 立即跳出循环，后面的 PRINT 'hello' 不会执行，也不会再判断循环条件。因此只输出 2，选 B。"
    },

    /* ==================== 第7章 高级查询（3题） ==================== */
    {
      id: "ch7-01",
      chapter: 7,
      type: "multiple",
      origin: "original",
      source: "选择题第1题",
      stem: "以下关于子查询的描述正确的是（　）。",
      options: [
        { key: "A", text: "一般来说，表连接都可以用子查询替换" },
        { key: "B", text: "一般来说，子查询都可以用表连接替换" },
        { key: "C", text: "相对于表连接，子查询适合于作为查询的筛选条件" },
        { key: "D", text: "相对于表连接，子查询适合于查看多表的数据" }
      ],
      answer: ["A", "C"],
      explanation:
        "教材指出：①一般来说，表连接都可以用子查询替换，但反过来不一定，有的子查询不能用表连接替换（A 对、B 错）；②子查询比较灵活、方便、形式多样，常用于增、删、改、查的筛选条件，适合操纵一个表的数据（C 对）；③表连接更适合查看多表的数据，一般用于 SELECT 语句（D 错）。"
    },
    {
      id: "ch7-02",
      chapter: 7,
      type: "single",
      origin: "original",
      source: "选择题第2题",
      stem: "有分数表 scores(stuNo, cNo, score) 和学生信息表 stuInfo(stuNo, stuName)。已知并非所有学生都参加了考试，现在查询所有及格学生的姓名，下面正确的是（　）。",
      options: [
        { key: "A", text: "SELECT stuName FROM stuInfo WHERE stuNo IN (SELECT stuNo FROM scores WHERE score>60)" },
        { key: "B", text: "SELECT stuName FROM stuInfo WHERE stuNo = (SELECT stuNo FROM scores WHERE score>60)" },
        { key: "C", text: "SELECT stuName FROM stuInfo WHERE stuNo NOT IN (SELECT stuNo FROM scores WHERE score<=60)" },
        { key: "D", text: "SELECT stuName FROM stuInfo WHERE EXISTS (SELECT stuNo FROM scores WHERE score>60)" }
      ],
      answer: ["A"],
      explanation:
        "A 用 IN 子查询得到及格学生的学号集合，再在 stuInfo 中查姓名，正确。B 用“=”比较子查询，若及格学生不止一个会报错（子查询返回多行）。C 用 NOT IN 排除不及格学生，会把未参加考试的学生也查出来。D 的 EXISTS 子查询与外层表无关（非相关子查询），只要存在一个及格成绩就返回 stuInfo 的全部学生。提示：按教材题意选 A；严格来说“及格”通常为 score >= 60，原题 A 写成 >60 会漏掉恰好 60 分的学生。"
    },
    {
      id: "ch7-03",
      chapter: 7,
      type: "single",
      origin: "original",
      source: "选择题第3题",
      stem: "现有学生信息表 stuInfo(stuNo, stuName)，其中 stuNo 是主键；又有分数表 scores(stuNo, cNo, score)。已知 stuInfo 表中共有 50 名学生，有 45 人参加了考试（分数保存在 scores 表中），其中 10 人不及格。执行以下 SQL 语句：\nSELECT * FROM stuInfo WHERE EXISTS (SELECT stuNo FROM scores WHERE score<60)\n返回（　）条记录。",
      options: [
        { key: "A", text: "50" },
        { key: "B", text: "45" },
        { key: "C", text: "10" },
        { key: "D", text: "0" }
      ],
      answer: ["A"],
      explanation:
        "子查询 SELECT stuNo FROM scores WHERE score<60 没有引用外层 stuInfo 的列，是非相关子查询（可理解为与外层无关的 EXISTS 条件）。表中有 10 人不及格，子查询至少返回一行，EXISTS 恒为真，因此外层查询返回 stuInfo 的全部 50 条记录，选 A。若要只返回不及格学生，应写成相关子查询：WHERE EXISTS (SELECT 1 FROM scores WHERE scores.stuNo = stuInfo.stuNo AND score < 60)。"
    }
  ]
};
