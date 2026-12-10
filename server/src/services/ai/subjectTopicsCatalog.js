const SUBJECT_TOPIC_CATALOG = [
  {
    keywords: ["physics", "mechanics", "electromagnetism", "optics"],
    topics: [
      { name: "Units, Dimensions & Vector Algebra", weight: 3, estMinutes: 45, reason: "Builds error-free unit conversions and vector resolution." },
      { name: "Kinematics & Laws of Motion", weight: 5, estMinutes: 90, reason: "Core mechanics foundation tested in numericals." },
      { name: "Work, Energy, Power & Rotational Motion", weight: 5, estMinutes: 90, reason: "High-weight problem solving across conservation laws." },
      { name: "Gravitation, Properties of Matter & Fluid Mechanics", weight: 4, estMinutes: 75, reason: "Combines orbital mechanics with pressure and Bernoulli concepts." },
      { name: "Oscillations, Waves & Acoustics", weight: 4, estMinutes: 75, reason: "Essential SHM, standing wave, and Doppler numericals." },
      { name: "Thermodynamics & Kinetic Theory", weight: 4, estMinutes: 75, reason: "Frequent conceptual and PV-diagram questions." },
      { name: "Electrostatics & Current Electricity", weight: 5, estMinutes: 90, reason: "Essential circuit and field derivations." },
      { name: "Magnetism & Electromagnetic Induction", weight: 4, estMinutes: 75, reason: "Key link between fields, flux, and AC circuits." },
      { name: "Ray & Wave Optics + Modern Physics", weight: 4, estMinutes: 90, reason: "High-scoring interference and quantum basics." },
      { name: "Semiconductors, Logic Gates & Experimental Physics", weight: 3, estMinutes: 60, reason: "Quick-scoring conceptual and lab-based questions." },
    ],
  },
  {
    keywords: ["chemistry", "organic", "inorganic", "physical chemistry"],
    topics: [
      { name: "Mole Concept, Stoichiometry & Solutions", weight: 4, estMinutes: 60, reason: "Core calculation foundation across physical chemistry." },
      { name: "Atomic Structure & Chemical Bonding", weight: 4, estMinutes: 75, reason: "Explains molecular geometry and reactivity trends." },
      { name: "States of Matter & Surface Chemistry", weight: 3, estMinutes: 60, reason: "Covers gas laws, colloids, and adsorption isotherms." },
      { name: "Chemical Thermodynamics & Equilibrium", weight: 5, estMinutes: 90, reason: "Major source of quantitative physical chemistry problems." },
      { name: "Ionic Equilibrium, Acids & Bases", weight: 4, estMinutes: 75, reason: "Key pH, buffer, and solubility product calculations." },
      { name: "Electrochemistry & Chemical Kinetics", weight: 4, estMinutes: 75, reason: "High-yield rate laws and cell potential calculations." },
      { name: "Coordination Compounds & Periodic Trends", weight: 4, estMinutes: 60, reason: "Fast-scoring inorganic concepts once memorized." },
      { name: "General Organic Chemistry & Isomerism", weight: 5, estMinutes: 75, reason: "Foundation for stability, acidity, and stereochemistry." },
      { name: "Organic Reaction Mechanisms & Functional Groups", weight: 5, estMinutes: 90, reason: "Core patterns for synthesis and conversion questions." },
      { name: "Biomolecules, Polymers & Analytical Chemistry", weight: 3, estMinutes: 60, reason: "High-retention theory and qualitative test questions." },
    ],
  },
  {
    keywords: ["math", "mathematics", "calculus", "algebra", "statistics", "probability"],
    topics: [
      { name: "Sets, Relations, Functions & Trigonometry", weight: 4, estMinutes: 60, reason: "Essential identities and domain-range foundations." },
      { name: "Complex Numbers & Quadratic Equations", weight: 4, estMinutes: 60, reason: "Frequent root-location and Argand plane questions." },
      { name: "Limits, Continuity & Differentiation", weight: 5, estMinutes: 90, reason: "Foundation for optimization and curve sketching." },
      { name: "Applications of Derivatives & Optimization", weight: 4, estMinutes: 75, reason: "Tests maxima/minima, tangents, and monotonicity." },
      { name: "Integration & Differential Equations", weight: 5, estMinutes: 90, reason: "High-weight analytical and area/volume problems." },
      { name: "Linear Algebra: Matrices & Eigenvalues", weight: 4, estMinutes: 75, reason: "Core vector spaces and linear system solving." },
      { name: "Coordinate Geometry & Vectors / 3D Geometry", weight: 5, estMinutes: 90, reason: "High-weight conic sections, lines, and planes." },
      { name: "Probability & Random Variables", weight: 5, estMinutes: 90, reason: "Essential distributions, Bayes theorem, and expectation." },
      { name: "Statistics, Hypothesis Testing & Correlation", weight: 4, estMinutes: 60, reason: "Core variance, regression, and inference techniques." },
      { name: "Permutations, Combinations & Series", weight: 3, estMinutes: 60, reason: "Builds speed on counting and convergence tests." },
    ],
  },
  {
    keywords: ["biology", "botany", "zoology", "genetics", "anatomy"],
    topics: [
      { name: "Biological Classification & Diversity of Life", weight: 3, estMinutes: 60, reason: "Builds taxonomy and comparative kingdom recall." },
      { name: "Cell Structure, Cycle & Biomolecules", weight: 4, estMinutes: 75, reason: "Fundamental cellular mechanisms and organelles." },
      { name: "Plant Anatomy, Morphology & Reproduction", weight: 4, estMinutes: 60, reason: "Covers tissue systems, floral structures, and life cycles." },
      { name: "Plant Physiology & Photosynthesis", weight: 4, estMinutes: 60, reason: "Key metabolic pathways and transport processes." },
      { name: "Human Physiology & Organ Systems", weight: 5, estMinutes: 90, reason: "Core diagrams and regulatory pathways." },
      { name: "Human Reproduction & Developmental Biology", weight: 4, estMinutes: 60, reason: "Frequently tested hormonal and embryonic stages." },
      { name: "Genetics, Inheritance & Molecular Biology", weight: 5, estMinutes: 90, reason: "Highest-yield DNA replication, transcription, and crosses." },
      { name: "Biotechnology: Principles & Applications", weight: 4, estMinutes: 60, reason: "Covers PCR, cloning vectors, and transgenic tools." },
      { name: "Human Health, Immunity & Microbes", weight: 4, estMinutes: 60, reason: "High-yield disease mechanisms and immune responses." },
      { name: "Ecology, Evolution & Environmental Issues", weight: 4, estMinutes: 60, reason: "High-retention applied conceptual questions." },
    ],
  },
  {
    keywords: ["algorithm", "dsa", "data structure"],
    topics: [
      { name: "Asymptotic Analysis & Recursion", weight: 4, estMinutes: 60, reason: "Necessary for evaluating time and space complexity." },
      { name: "Arrays, Strings & Two-Pointer / Sliding Window", weight: 4, estMinutes: 75, reason: "Core linear-time traversal and subarray patterns." },
      { name: "Linked Lists, Stacks & Queues", weight: 4, estMinutes: 60, reason: "Fundamental pointer manipulation and monotonic structures." },
      { name: "Hashing, Sets & Frequency Maps", weight: 4, estMinutes: 60, reason: "Essential for O(1) lookup optimization problems." },
      { name: "Searching, Sorting & Binary Search on Answer", weight: 4, estMinutes: 75, reason: "Key divide-and-conquer search space reduction." },
      { name: "Trees, Heaps & Balanced BSTs", weight: 5, estMinutes: 90, reason: "Commonly tested traversal and priority queue operations." },
      { name: "Tries, Disjoint Set Union & Segment Trees", weight: 4, estMinutes: 75, reason: "High-value range queries and union-find connectivity." },
      { name: "Graph Traversals, Shortest Paths & MST", weight: 5, estMinutes: 90, reason: "High-weight BFS, DFS, Dijkstra, and Kruskal patterns." },
      { name: "Dynamic Programming & Memoization", weight: 5, estMinutes: 120, reason: "Challenging optimization problems requiring state transitions." },
      { name: "Greedy Algorithms & Divide-and-Conquer", weight: 4, estMinutes: 75, reason: "Important proof-of-correctness and sorting patterns." },
    ],
  },
  {
    keywords: ["operating system", "os"],
    topics: [
      { name: "OS Architecture, System Calls & Booting", weight: 3, estMinutes: 45, reason: "Establishes kernel vs user mode and trap mechanics." },
      { name: "Processes, Threads & CPU Scheduling", weight: 5, estMinutes: 75, reason: "Core scheduling metrics and context-switch mechanics." },
      { name: "Inter-Process Communication (IPC)", weight: 3, estMinutes: 60, reason: "Covers pipes, message queues, and shared memory." },
      { name: "Concurrency, Semaphores & Deadlocks", weight: 5, estMinutes: 90, reason: "Critical synchronization and Banker's algorithm problems." },
      { name: "Memory Management, Paging & Segmentation", weight: 5, estMinutes: 90, reason: "High-frequency page table and TLB calculations." },
      { name: "Virtual Memory & Page Replacement", weight: 4, estMinutes: 75, reason: "LRU, FIFO, and thrashing tradeoffs." },
      { name: "File Systems, Directories & Inodes", weight: 4, estMinutes: 60, reason: "Covers allocation methods and inode pointer math." },
      { name: "Disk Scheduling, I/O & Protection", weight: 3, estMinutes: 60, reason: "SCAN/C-SCAN seek time and access control basics." },
    ],
  },
  {
    keywords: ["database", "dbms", "sql"],
    topics: [
      { name: "Database Architecture & Data Models", weight: 3, estMinutes: 45, reason: "Frames three-schema architecture and data independence." },
      { name: "ER Modeling & Relational Algebra", weight: 4, estMinutes: 60, reason: "Maps domain requirements cleanly to tables." },
      { name: "SQL Queries, Joins & Aggregations", weight: 5, estMinutes: 75, reason: "Essential practical and exam query writing." },
      { name: "Subqueries, Views, Window Functions & Triggers", weight: 4, estMinutes: 75, reason: "Covers advanced relational querying and constraints." },
      { name: "Normalization (1NF to BCNF) & Dependencies", weight: 5, estMinutes: 90, reason: "High-weight schema decomposition questions." },
      { name: "Indexing, B+ Trees & Query Optimization", weight: 4, estMinutes: 75, reason: "Explains disk lookup costs and index selection." },
      { name: "Transactions, ACID & Concurrency Control", weight: 5, estMinutes: 90, reason: "Serializability, 2PL, and isolation anomalies." },
      { name: "Crash Recovery, Logging & NoSQL Concepts", weight: 4, estMinutes: 60, reason: "Covers ARIES/WAL recovery and CAP tradeoffs." },
    ],
  },
  {
    keywords: ["network", "networking", "tcp", "cn"],
    topics: [
      { name: "OSI & TCP/IP Protocol Layers", weight: 3, estMinutes: 45, reason: "Frames encapsulation and layer responsibilities." },
      { name: "Physical Layer, Modulation & Switching", weight: 3, estMinutes: 60, reason: "Covers bandwidth, delay, and circuit/packet switching." },
      { name: "Error Detection, MAC & ARP", weight: 4, estMinutes: 60, reason: "CRC, CSMA/CD, framing, and local link resolution." },
      { name: "IPv4 Subnetting, CIDR & Routing", weight: 5, estMinutes: 90, reason: "Core numericals on subnet masks and shortest-path routing." },
      { name: "Routing Protocols: RIP, OSPF, BGP & IPv6", weight: 4, estMinutes: 75, reason: "Explains distance-vector vs link-state convergence." },
      { name: "UDP & TCP Connection Management", weight: 4, estMinutes: 60, reason: "Covers three-way handshake, states, and multiplexing." },
      { name: "TCP Flow Control & Congestion Control", weight: 5, estMinutes: 90, reason: "Sliding window, AIMD, and slow-start behavior." },
      { name: "DNS, HTTP/HTTPS & Application Protocols", weight: 4, estMinutes: 60, reason: "Real-world request lifecycle and status semantics." },
      { name: "Network Security, TLS & Firewalls", weight: 4, estMinutes: 60, reason: "Key symmetric/asymmetric encryption and handshake basics." },
    ],
  },
  {
    keywords: ["machine learning", "artificial intelligence", "deep learning", "data science", "datascience"],
    topics: [
      { name: "Data Cleaning, EDA & Feature Engineering", weight: 5, estMinutes: 75, reason: "Essential preprocessing, missing values, and encoding." },
      { name: "Probability, Distributions & Statistical Inference", weight: 4, estMinutes: 75, reason: "Supports hypothesis testing and Bayesian reasoning." },
      { name: "Supervised Learning: Regression & Classification", weight: 5, estMinutes: 75, reason: "Core linear/logistic models and loss functions." },
      { name: "Bias-Variance Tradeoff & Regularization", weight: 5, estMinutes: 60, reason: "Key for preventing overfitting and tuning models." },
      { name: "Decision Trees, Ensembles & SVMs", weight: 4, estMinutes: 75, reason: "High-performing tabular modeling techniques." },
      { name: "Unsupervised Learning: Clustering & PCA", weight: 4, estMinutes: 60, reason: "Covers k-means, hierarchical clustering, and dimensionality reduction." },
      { name: "Neural Networks & Backpropagation", weight: 5, estMinutes: 90, reason: "Gradient flow, activations, and optimization." },
      { name: "Evaluation Metrics & Cross-Validation", weight: 4, estMinutes: 60, reason: "Precision/recall, ROC-AUC, and leakage avoidance." },
      { name: "Model Deployment, Drift & Responsible AI", weight: 3, estMinutes: 60, reason: "Addresses fairness, explainability, and production monitoring." },
    ],
  },
  {
    keywords: ["programming", "python", "java", "javascript", "typescript", "c++", "coding", "software"],
    topics: [
      { name: "Syntax, Data Types & Control Flow", weight: 3, estMinutes: 45, reason: "Core language mechanics and branching logic." },
      { name: "Functions, Scope & Error Handling", weight: 4, estMinutes: 60, reason: "Covers modular design, closures, and exceptions." },
      { name: "Object-Oriented Programming & Design Principles", weight: 5, estMinutes: 90, reason: "Classes, inheritance, polymorphism, and SOLID." },
      { name: "Built-in Collections, Iterators & Generics", weight: 4, estMinutes: 75, reason: "Efficient list, map, set, and stream manipulation." },
      { name: "Memory Management, References & Concurrency", weight: 4, estMinutes: 75, reason: "Covers async execution, threads, and lifecycle rules." },
      { name: "File I/O, APIs & Serialization", weight: 4, estMinutes: 60, reason: "Practical JSON, HTTP, and persistence workflows." },
      { name: "Unit Testing, Debugging & Code Quality", weight: 4, estMinutes: 60, reason: "Builds reliable test cases and edge-case verification." },
    ],
  },
  {
    keywords: ["economics", "microeconomics", "macroeconomics", "finance"],
    topics: [
      { name: "Scarcity, Opportunity Cost & Comparative Advantage", weight: 4, estMinutes: 45, reason: "Frames production possibility frontiers and trade." },
      { name: "Supply, Demand & Market Equilibrium", weight: 5, estMinutes: 60, reason: "Core elasticity and price-mechanism analysis." },
      { name: "Consumer Choice & Production Costs", weight: 4, estMinutes: 75, reason: "Marginal utility and cost curves." },
      { name: "Market Structures: Monopoly & Oligopoly", weight: 4, estMinutes: 75, reason: "Strategic pricing and deadweight loss comparisons." },
      { name: "Factor Markets, Externalities & Public Goods", weight: 4, estMinutes: 60, reason: "Explains market failures and corrective taxes." },
      { name: "GDP, Inflation & Unemployment Metrics", weight: 5, estMinutes: 75, reason: "Core national income accounting and CPI calculations." },
      { name: "Monetary & Fiscal Policy, AD-AS Model", weight: 5, estMinutes: 90, reason: "Central macroeconomic policy levers and multipliers." },
      { name: "International Trade, Exchange Rates & Balance of Payments", weight: 4, estMinutes: 60, reason: "Connects open-economy capital flows and currency shifts." },
    ],
  },
  {
    keywords: ["history", "civics", "political"],
    topics: [
      { name: "Core Timeline & Turning-Point Events", weight: 5, estMinutes: 60, reason: "Anchors cause-and-effect relationships across eras." },
      { name: "Constitutional Frameworks & Governance", weight: 4, estMinutes: 75, reason: "Covers institutions, federalism, and checks and balances." },
      { name: "Key Movements, Treaties & Reforms", weight: 4, estMinutes: 75, reason: "Frequently tested in short and essay responses." },
      { name: "Economic & Social Transformations", weight: 4, estMinutes: 60, reason: "Connects industrialization, policy shifts, and society." },
      { name: "Primary Source Analysis & Perspectives", weight: 4, estMinutes: 60, reason: "Builds evidence-backed argument structure." },
      { name: "Comparative Themes & Long-Term Impacts", weight: 4, estMinutes: 75, reason: "Prepares synthesis essays across chapters." },
    ],
  },
  {
    keywords: ["english", "literature", "grammar", "writing", "verbal"],
    topics: [
      { name: "Reading Comprehension & Inference", weight: 5, estMinutes: 60, reason: "Strengthens main-idea, tone, and evidence identification." },
      { name: "Grammar, Syntax & Sentence Correction", weight: 4, estMinutes: 60, reason: "Targets agreement, tense, and modifier rules." },
      { name: "Vocabulary, Idioms & Contextual Usage", weight: 4, estMinutes: 45, reason: "Improves precision in cloze and synonym tasks." },
      { name: "Literary Devices, Themes & Textual Analysis", weight: 4, estMinutes: 75, reason: "Prepares close reading of prose and poetry." },
      { name: "Essay Structure, Argumentation & Précis Writing", weight: 5, estMinutes: 75, reason: "Builds clear thesis, transitions, and concise synthesis." },
      { name: "Timed Writing & Editing Drills", weight: 4, estMinutes: 60, reason: "Improves pacing and proofreading accuracy under exam limits." },
    ],
  },
];

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesKeyword(normalizedSubject, keyword) {
  if (keyword.length <= 3) {
    return new RegExp(`\\b${escapeRegex(keyword)}\\b`, "i").test(normalizedSubject);
  }
  return normalizedSubject.includes(keyword);
}

export function getCatalogTopicsForSubject(subject) {
  const normalized = subject.name.trim().toLowerCase();
  const matchedEntries = SUBJECT_TOPIC_CATALOG.filter((entry) =>
    entry.keywords.some((kw) => matchesKeyword(normalized, kw))
  );

  if (matchedEntries.length > 0) {
    const seen = new Set();
    const combined = [];
    for (const entry of matchedEntries) {
      for (const topic of entry.topics) {
        const key = topic.name.trim().toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        combined.push({
          ...topic,
          confidence: subject.is_weak ? 2 : 3,
        });
      }
    }
    return combined;
  }

  const baseWeight = subject.is_weak ? 4 : 3;
  const baseMinutes = subject.is_weak ? 90 : 60;
  const baseConfidence = subject.is_weak ? 2 : 3;
  return [
    {
      name: `${subject.name}: Core Principles & Terminology`,
      weight: baseWeight,
      estMinutes: baseMinutes,
      confidence: baseConfidence,
      reason: "Establishes foundational definitions and mental models.",
    },
    {
      name: `${subject.name}: Fundamental Theory & Concepts`,
      weight: baseWeight,
      estMinutes: baseMinutes,
      confidence: baseConfidence,
      reason: "Builds deep understanding of core rules and relationships.",
    },
    {
      name: `${subject.name}: Key Frameworks & Methods`,
      weight: Math.min(5, baseWeight + 1),
      estMinutes: baseMinutes,
      confidence: baseConfidence,
      reason: "Covers the primary problem-solving techniques for this subject.",
    },
    {
      name: `${subject.name}: Formulas, Models & Analytical Tools`,
      weight: Math.min(5, baseWeight + 1),
      estMinutes: baseMinutes,
      confidence: baseConfidence,
      reason: "Synthesizes essential derivations and structured workflows.",
    },
    {
      name: `${subject.name}: Applied Practice Problems`,
      weight: Math.min(5, baseWeight + 1),
      estMinutes: baseMinutes,
      confidence: baseConfidence,
      reason: "Reinforces concepts through exam-style exercises.",
    },
    {
      name: `${subject.name}: Case Studies & Cross-Topic Synthesis`,
      weight: baseWeight,
      estMinutes: 60,
      confidence: baseConfidence,
      reason: "Connects multiple concepts in multi-step exam questions.",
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
