const SUBJECT_TOPIC_CATALOG = [
  {
    keywords: ["physics", "mechanics", "electromagnetism", "optics"],
    topics: [
      { name: "Kinematics & Laws of Motion", weight: 5, estMinutes: 90, reason: "Core mechanics foundation tested in numericals." },
      { name: "Work, Energy, Power & Rotational Motion", weight: 5, estMinutes: 90, reason: "High-weight problem solving across conservation laws." },
      { name: "Thermodynamics & Kinetic Theory", weight: 4, estMinutes: 75, reason: "Frequent conceptual and PV-diagram questions." },
      { name: "Electrostatics & Current Electricity", weight: 5, estMinutes: 90, reason: "Essential circuit and field derivations." },
      { name: "Magnetism & Electromagnetic Induction", weight: 4, estMinutes: 75, reason: "Key link between fields, flux, and AC circuits." },
      { name: "Ray & Wave Optics + Modern Physics", weight: 4, estMinutes: 90, reason: "High-scoring interference and quantum basics." },
    ],
  },
  {
    keywords: ["chemistry", "organic", "inorganic", "physical chemistry"],
    topics: [
      { name: "Atomic Structure & Chemical Bonding", weight: 4, estMinutes: 75, reason: "Explains molecular geometry and reactivity trends." },
      { name: "Chemical Thermodynamics & Equilibrium", weight: 5, estMinutes: 90, reason: "Major source of quantitative physical chemistry problems." },
      { name: "Electrochemistry & Chemical Kinetics", weight: 4, estMinutes: 75, reason: "High-yield rate laws and cell potential calculations." },
      { name: "Organic Reaction Mechanisms & Functional Groups", weight: 5, estMinutes: 90, reason: "Core patterns for synthesis and conversion questions." },
      { name: "Coordination Compounds & Periodic Trends", weight: 4, estMinutes: 60, reason: "Fast-scoring inorganic concepts once memorized." },
    ],
  },
  {
    keywords: ["math", "mathematics", "calculus", "algebra", "statistics", "probability"],
    topics: [
      { name: "Limits, Continuity & Differentiation", weight: 5, estMinutes: 90, reason: "Foundation for optimization and curve sketching." },
      { name: "Integration & Differential Equations", weight: 5, estMinutes: 90, reason: "High-weight analytical and area/volume problems." },
      { name: "Linear Algebra: Matrices & Eigenvalues", weight: 4, estMinutes: 75, reason: "Core vector spaces and linear system solving." },
      { name: "Probability & Random Variables", weight: 5, estMinutes: 90, reason: "Essential distributions, Bayes theorem, and expectation." },
      { name: "Permutations, Combinations & Series", weight: 3, estMinutes: 60, reason: "Builds speed on counting and convergence tests." },
    ],
  },
  {
    keywords: ["biology", "botany", "zoology", "genetics", "anatomy"],
    topics: [
      { name: "Cell Structure, Cycle & Biomolecules", weight: 4, estMinutes: 75, reason: "Fundamental cellular mechanisms and organelles." },
      { name: "Genetics, Inheritance & Molecular Biology", weight: 5, estMinutes: 90, reason: "Highest-yield DNA replication, transcription, and crosses." },
      { name: "Human Physiology & Organ Systems", weight: 5, estMinutes: 90, reason: "Core diagrams and regulatory pathways." },
      { name: "Plant Physiology & Photosynthesis", weight: 4, estMinutes: 60, reason: "Key metabolic pathways and transport processes." },
      { name: "Ecology, Evolution & Biotechnology", weight: 4, estMinutes: 60, reason: "High-retention applied conceptual questions." },
    ],
  },
  {
    keywords: ["algorithm", "dsa", "data structure"],
    topics: [
      { name: "Asymptotic Analysis & Recursion", weight: 4, estMinutes: 60, reason: "Necessary for evaluating time and space complexity." },
      { name: "Trees, Heaps & Balanced BSTs", weight: 5, estMinutes: 90, reason: "Commonly tested traversal and priority queue operations." },
      { name: "Graph Traversals, Shortest Paths & MST", weight: 5, estMinutes: 90, reason: "High-weight BFS, DFS, Dijkstra, and Kruskal patterns." },
      { name: "Dynamic Programming & Memoization", weight: 5, estMinutes: 120, reason: "Challenging optimization problems requiring state transitions." },
      { name: "Greedy Algorithms & Divide-and-Conquer", weight: 4, estMinutes: 75, reason: "Important proof-of-correctness and sorting patterns." },
    ],
  },
  {
    keywords: ["operating system", "os"],
    topics: [
      { name: "Processes, Threads & CPU Scheduling", weight: 5, estMinutes: 75, reason: "Core scheduling metrics and context-switch mechanics." },
      { name: "Concurrency, Semaphores & Deadlocks", weight: 5, estMinutes: 90, reason: "Critical synchronization and Banker's algorithm problems." },
      { name: "Memory Management, Paging & Segmentation", weight: 5, estMinutes: 90, reason: "High-frequency page table and TLB calculations." },
      { name: "Virtual Memory & Page Replacement", weight: 4, estMinutes: 75, reason: "LRU, FIFO, and thrashing tradeoffs." },
      { name: "File Systems & Disk Scheduling", weight: 3, estMinutes: 60, reason: "Inode structures and I/O scheduling algorithms." },
    ],
  },
  {
    keywords: ["database", "dbms", "sql"],
    topics: [
      { name: "ER Modeling & Relational Algebra", weight: 4, estMinutes: 60, reason: "Maps domain requirements cleanly to tables." },
      { name: "SQL Queries, Joins & Aggregations", weight: 5, estMinutes: 75, reason: "Essential practical and exam query writing." },
      { name: "Normalization (1NF to BCNF) & Dependencies", weight: 5, estMinutes: 90, reason: "High-weight schema decomposition questions." },
      { name: "Indexing, B+ Trees & Query Optimization", weight: 4, estMinutes: 75, reason: "Explains disk lookup costs and index selection." },
      { name: "Transactions, ACID & Concurrency Control", weight: 5, estMinutes: 90, reason: "Serializability, 2PL, and isolation anomalies." },
    ],
  },
  {
    keywords: ["network", "networking", "tcp", "cn"],
    topics: [
      { name: "OSI & TCP/IP Protocol Layers", weight: 3, estMinutes: 45, reason: "Frames encapsulation and layer responsibilities." },
      { name: "IPv4 Subnetting, CIDR & Routing", weight: 5, estMinutes: 90, reason: "Core numericals on subnet masks and shortest-path routing." },
      { name: "TCP Flow Control & Congestion Control", weight: 5, estMinutes: 90, reason: "Sliding window, AIMD, and slow-start behavior." },
      { name: "DNS, HTTP/HTTPS & Application Protocols", weight: 4, estMinutes: 60, reason: "Real-world request lifecycle and status semantics." },
      { name: "Error Detection, MAC & ARP", weight: 3, estMinutes: 60, reason: "CRC, CSMA/CD, and local link resolution." },
    ],
  },
  {
    keywords: ["machine learning", "artificial intelligence", "deep learning", "data science"],
    topics: [
      { name: "Supervised Learning: Regression & Classification", weight: 5, estMinutes: 75, reason: "Core linear/logistic models and loss functions." },
      { name: "Bias-Variance Tradeoff & Regularization", weight: 5, estMinutes: 60, reason: "Key for preventing overfitting and tuning models." },
      { name: "Decision Trees, Ensembles & SVMs", weight: 4, estMinutes: 75, reason: "High-performing tabular modeling techniques." },
      { name: "Neural Networks & Backpropagation", weight: 5, estMinutes: 90, reason: "Gradient flow, activations, and optimization." },
      { name: "Evaluation Metrics & Cross-Validation", weight: 4, estMinutes: 60, reason: "Precision/recall, ROC-AUC, and leakage avoidance." },
    ],
  },
  {
    keywords: ["economics", "microeconomics", "macroeconomics", "finance"],
    topics: [
      { name: "Supply, Demand & Market Equilibrium", weight: 5, estMinutes: 60, reason: "Core elasticity and price-mechanism analysis." },
      { name: "Consumer Choice & Production Costs", weight: 4, estMinutes: 75, reason: "Marginal utility and cost curves." },
      { name: "Market Structures: Monopoly & Oligopoly", weight: 4, estMinutes: 75, reason: "Strategic pricing and deadweight loss comparisons." },
      { name: "GDP, Inflation & Monetary/Fiscal Policy", weight: 5, estMinutes: 90, reason: "Central macroeconomic policy levers and multipliers." },
    ],
  },
  {
    keywords: ["history", "civics", "political"],
    topics: [
      { name: "Core Timeline & Turning-Point Events", weight: 5, estMinutes: 60, reason: "Anchors cause-and-effect relationships across eras." },
      { name: "Key Movements, Treaties & Reforms", weight: 4, estMinutes: 75, reason: "Frequently tested in short and essay responses." },
      { name: "Primary Source Analysis & Perspectives", weight: 4, estMinutes: 60, reason: "Builds evidence-backed argument structure." },
      { name: "Comparative Themes & Long-Term Impacts", weight: 4, estMinutes: 75, reason: "Prepares synthesis essays across chapters." },
    ],
  },
];

export function getCatalogTopicsForSubject(subject) {
  const normalized = subject.name.trim().toLowerCase();
  const matched = SUBJECT_TOPIC_CATALOG.find((entry) =>
    entry.keywords.some((kw) => normalized.includes(kw))
  );

  if (matched) {
    return matched.topics.map((topic) => ({
      ...topic,
      confidence: subject.is_weak ? 2 : 3,
    }));
  }

  const baseWeight = subject.is_weak ? 4 : 3;
  const baseMinutes = subject.is_weak ? 90 : 60;
  return [
    {
      name: `${subject.name}: Core Principles & Terminology`,
      weight: baseWeight,
      estMinutes: baseMinutes,
      confidence: subject.is_weak ? 2 : 3,
      reason: "Establishes foundational definitions and mental models.",
    },
    {
      name: `${subject.name}: Key Frameworks & Methods`,
      weight: Math.min(5, baseWeight + 1),
      estMinutes: baseMinutes,
      confidence: subject.is_weak ? 2 : 3,
      reason: "Covers the primary problem-solving techniques for this subject.",
    },
    {
      name: `${subject.name}: Applied Practice Problems`,
      weight: Math.min(5, baseWeight + 1),
      estMinutes: baseMinutes,
      confidence: subject.is_weak ? 2 : 3,
      reason: "Reinforces concepts through exam-style exercises.",
    },
    {
      name: `${subject.name}: Past Papers & Common Pitfalls`,
      weight: baseWeight,
      estMinutes: 60,
      confidence: 3,
      reason: "Identifies recurring tricky questions and timing gaps.",
    },
  ];
}
