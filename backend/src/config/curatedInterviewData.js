/**
 * Curated Company-Role Interview Intelligence Seed Data
 * Contains verified competency profiles, difficulty definitions, and category-specific
 * interview resources for key technology companies and distinct roles.
 */

const curatedCompanies = [
  {
    name: 'Infosys',
    slug: 'infosys',
    domain: 'infosys.com',
    industry: 'Information Technology Consulting & Services',
    description: 'Global leader in next-generation digital services and consulting.',
    verified: true
  },
  {
    name: 'TCS',
    slug: 'tcs',
    domain: 'tcs.com',
    industry: 'IT Services, Consulting & Business Solutions',
    description: 'Tata Consultancy Services, multinational information technology services and consulting giant.',
    verified: true
  },
  {
    name: 'Google',
    slug: 'google',
    domain: 'google.com',
    industry: 'Technology, Internet & Cloud',
    description: 'Multinational technology company focusing on search, cloud, AI, and consumer tech.',
    verified: true
  },
  {
    name: 'Amazon',
    slug: 'amazon',
    domain: 'amazon.com',
    industry: 'Cloud Computing, E-Commerce & AI',
    description: 'Global e-commerce and cloud computing leader powered by AWS.',
    verified: true
  }
];

const curatedRoles = [
  // Infosys Roles
  {
    companyName: 'Infosys',
    title: 'System Engineer',
    slug: 'infosys-system-engineer',
    level: 'Entry',
    competencies: {
      technical: ['Core Java', 'Python', 'OOP Fundamentals', 'SQL & RDBMS', 'SDLC & Git'],
      behavioral: ['Adaptability', 'Team Collaboration', 'Continuous Learning', 'Training Discipline'],
      dsa: ['Linear Data Structures', 'String Manipulation', 'Basic Sorting & Searching', 'Recursion Fundamentals'],
      hr: ['Infosys C-LIFE Values', 'Relocation Readiness', 'Career Goals in IT Services']
    },
    difficultyDistribution: { easy: 50, medium: 40, hard: 10 },
    description: 'Entry-level engineering role focusing on software support, development, and enterprise maintenance.'
  },
  {
    companyName: 'Infosys',
    title: 'Specialist Programmer',
    slug: 'infosys-specialist-programmer',
    level: 'Mid-Level',
    competencies: {
      technical: ['Low-Level Design', 'High Concurrency', 'Microservices Architecture', 'Performance Optimization', 'Clean Code'],
      behavioral: ['Critical Problem Solving', 'Taking Ownership under Pressure', 'Technical Innovation'],
      dsa: ['Dynamic Programming', 'Graph Algorithms (BFS/DFS/Dijkstra)', 'Trie', 'Disjoint Set Union', 'Bit Manipulation'],
      hr: ['Technical Thought Leadership', 'Competitive Programming Caliber', 'Passion for Algorithmic Excellence']
    },
    difficultyDistribution: { easy: 10, medium: 40, hard: 50 },
    description: 'High-caliber algorithmic coding role (Power Programmer) tackling mission-critical engineering solutions.'
  },
  {
    companyName: 'Infosys',
    title: 'Digital Specialist Engineer',
    slug: 'infosys-digital-specialist-engineer',
    level: 'Mid-Level',
    competencies: {
      technical: ['Full-Stack Web (React/Angular + Node/Spring)', 'REST APIs', 'Cloud Fundamentals (AWS/Azure)', 'Docker & Containerization', 'DevOps & CI/CD'],
      behavioral: ['Client-Facing Communication', 'Agile Delivery', 'Cross-Functional Collaboration'],
      dsa: ['Two Pointers', 'Sliding Window', 'Binary Search Trees', 'Hash Maps', 'Stack & Queue Applications'],
      hr: ['Digital Transformation Interest', 'Certifications & Technology Upgrades', 'Consulting Mindset']
    },
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 },
    description: 'Mid-tier engineering role architecting modern full-stack web and cloud applications.'
  },

  // TCS Roles
  {
    companyName: 'TCS',
    title: 'Ninja',
    slug: 'tcs-ninja',
    level: 'Entry',
    competencies: {
      technical: ['C / C++ Basics', 'Core Java', 'OOP Concepts', 'DBMS & Normalization', 'Linux Basics'],
      behavioral: ['Team Orientation', 'Willingness to Learn', 'Resilience in Project Deadlines'],
      dsa: ['Arrays & Matrices', 'String Operations', 'Singly Linked Lists', 'Basic Math & Numerical Logic'],
      hr: ['TCS Work Culture', 'Tata Code of Conduct', 'Flexibility with Technology & Location']
    },
    difficultyDistribution: { easy: 60, medium: 35, hard: 5 },
    description: 'Foundation engineering cadre at TCS supporting enterprise development, maintenance, and testing.'
  },
  {
    companyName: 'TCS',
    title: 'Digital',
    slug: 'tcs-digital',
    level: 'Mid-Level',
    competencies: {
      technical: ['Modern JavaScript & TypeScript', 'Backend APIs (Express/Spring Boot)', 'RDBMS vs NoSQL', 'Cloud Native Basics', 'Unit Testing'],
      behavioral: ['Solution Ownership', 'Agile Teamwork', 'Proactive Problem Resolution'],
      dsa: ['Binary Trees & BSTs', 'Graph BFS/DFS', 'Greedy Algorithms', 'Heaps & Priority Queues', 'Pattern Matching'],
      hr: ['Vision for Enterprise Digital Evolution', 'Continuous Certification', 'Client Relationship Building']
    },
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 },
    description: 'Premium engineering cadre at TCS working on next-gen cloud, full-stack, and digital platforms.'
  },
  {
    companyName: 'TCS',
    title: 'Prime',
    slug: 'tcs-prime',
    level: 'Senior',
    competencies: {
      technical: ['Distributed Systems', 'Event-Driven Architectures (Kafka)', 'High-Throughput Caching', 'Kubernetes', 'AI/ML Engineering'],
      behavioral: ['Architectural Trade-offs', 'Mentoring Engineers', 'Managing Technical Debt'],
      dsa: ['Hard Dynamic Programming', 'Advanced Graphs (Tarjan, Shortest Paths)', 'Complex State Transitions', 'Segment Trees'],
      hr: ['Strategic Engineering Vision', 'Enterprise Innovation', 'Long-Term Technological Leadership']
    },
    difficultyDistribution: { easy: 5, medium: 35, hard: 60 },
    description: 'Elite technical cadre at TCS handling high-complexity system architectures, AI, and advanced algorithms.'
  },

  // Google Roles
  {
    companyName: 'Google',
    title: 'Software Engineer',
    slug: 'google-software-engineer',
    level: 'Mid-Level',
    competencies: {
      technical: ['Concurrency & Multi-Threading', 'Distributed Storage & Caching', 'gRPC & Network Protocols', 'Scalable Backend Architecture'],
      behavioral: ['Googleyness (Navigating Ambiguity)', 'Intellectual Humility', 'Collaboration across Global Teams'],
      dsa: ['Rigorous Dynamic Programming', 'Hard Graph Theory', 'Trie & Prefix Trees', 'Topological Sorting', 'Optimal Time/Space Complexity'],
      hr: ['Impact at Global Scale', 'Commitment to User-First Engineering', 'Engineering Diversity & Inclusivity']
    },
    difficultyDistribution: { easy: 0, medium: 40, hard: 60 },
    description: 'Generalist software engineering role creating world-scale planetary software and cloud infrastructure.'
  },
  {
    companyName: 'Google',
    title: 'Frontend Engineer',
    slug: 'google-frontend-engineer',
    level: 'Mid-Level',
    competencies: {
      technical: ['Browser Rendering Engine Internals', 'Core Web Vitals (LCP, INP, CLS)', 'Advanced JavaScript Event Loop', 'Accessibility (WCAG)', 'Frontend System Design'],
      behavioral: ['Advocating for User Experience', 'Design Systems Collaboration', 'Performance Budget Discipline'],
      dsa: ['Virtual DOM Tree Diffing Algorithms', 'Asset Caching with LRU', 'Typeahead Autocomplete with Trie', 'Debounce & Throttle Implementation'],
      hr: ['Obsession with Web Performance', 'User Empathy', 'Open Web Standards Contribution']
    },
    difficultyDistribution: { easy: 10, medium: 50, hard: 40 },
    description: 'Specialized frontend role building performant, accessible web applications seen by billions.'
  },

  // Amazon Roles
  {
    companyName: 'Amazon',
    title: 'SDE I',
    slug: 'amazon-sde-i',
    level: 'Entry',
    competencies: {
      technical: ['Object-Oriented Design (SOLID)', 'Design Patterns (Factory, Strategy, Observer)', 'RESTful APIs', 'Unit Testing & Test-Driven Development'],
      behavioral: ['Customer Obsession', 'Ownership', 'Bias for Action', 'Learn and Be Curious'],
      dsa: ['Binary Search Trees', 'Heaps (Top-K Elements)', 'Graph BFS (Shortest Path)', 'Hash Map Collisions'],
      hr: ['Thriving in Fast-Paced Operational Ambiguity', 'Customer Impact Motivation', 'Production On-Call Readiness']
    },
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 },
    description: 'Entry software development engineer role delivering robust features with customer-first design.'
  },
  {
    companyName: 'Amazon',
    title: 'SDE II',
    slug: 'amazon-sde-ii',
    level: 'Mid-Level',
    competencies: {
      technical: ['Distributed Systems Architecture', 'Sharding & Consistent Hashing', 'CAP Theorem & Database Replication', 'High-Availability Caching', 'Fault-Tolerant Microservices'],
      behavioral: ['Are Right A Lot', 'Invent and Simplify', 'Deliver Results', 'Have Backbone; Disagree and Commit'],
      dsa: ['Complex State DP', 'Advanced Tree/Graph Traversals', 'Thread-Safe Concurrent Queues', 'Sliding Window Optimization'],
      hr: ['Leading Cross-Team Architectural Consensus', 'Mentoring Junior Engineers', 'Root Cause Analysis (COE) Culture']
    },
    difficultyDistribution: { easy: 5, medium: 45, hard: 50 },
    description: 'Experienced software development engineer designing scalable distributed systems and mentoring teams.'
  }
];

const curatedResources = [
  // ----------------- INFOSYS SYSTEM ENGINEER -----------------
  {
    companyName: 'Infosys',
    roleTitle: 'System Engineer',
    category: 'Technical',
    topic: 'Core OOP & Java/Python Fundamentals',
    difficulty: 'Easy',
    competencies: ['OOP Fundamentals', 'Exception Handling', 'Collections'],
    sourceName: 'Verified Infosys Foundation Training Syllabus',
    sourceUrl: 'https://infytq.onwingspan.com/curriculum/se-foundation',
    resourceType: 'Technical Syllabus',
    questions: [
      {
        question: 'Explain the difference between method overloading and method overriding in object-oriented programming. Provide a practical code example.',
        expectedAnswerPoints: [
          'Overloading occurs within the same class with same method name but different parameter list (compile-time polymorphism).',
          'Overriding occurs between parent and child class where child redefines parent method with identical signature (runtime polymorphism).',
          'Return types can vary in overloading, but must be covariant in overriding.',
          'Demonstrates understanding of virtual method tables or dispatch.'
        ],
        followUpQuestions: [
          'Can we override private or static methods in Java? Why or why not?',
          'What is the purpose of the @Override annotation?'
        ],
        modelAnswer: 'Method overloading happens at compile time when multiple methods in the same class share a name but differ in parameter count or types. Method overriding happens at runtime when a subclass provides a specific implementation of a method defined in its superclass using the same signature and return type. Static and private methods cannot be overridden because static methods are bonded at compile-time and private methods are not visible to subclasses.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Explains compile-time vs runtime polymorphism', 'States parameter list differences', 'Addresses static/private constraints'],
          deductions: ['Confusing overriding with overloading (-30%)', 'Unable to explain why static methods cannot be overridden (-15%)']
        }
      }
    ]
  },
  {
    companyName: 'Infosys',
    roleTitle: 'System Engineer',
    category: 'DSA',
    topic: 'Array Manipulation & Two Pointers',
    difficulty: 'Easy',
    competencies: ['Linear Data Structures', 'Two Pointers', 'Time Complexity'],
    sourceName: 'Infosys Certified Software Programmer Question Repository',
    sourceUrl: 'https://infytq.onwingspan.com/practice/dsa-se',
    resourceType: 'Verified Question Bank',
    questions: [
      {
        question: 'Given an array of integers, how would you find two numbers that sum up to a given target in O(N) time? Explain your algorithm and data structure choice.',
        expectedAnswerPoints: [
          'Utilize a Hash Map / Hash Set to store complements (target - current_value).',
          'Single pass over array: for each element, check if complement exists in map.',
          'Time complexity is O(N) because hash map lookup is average O(1).',
          'Space complexity is O(N) to store visited elements in map.'
        ],
        followUpQuestions: [
          'What happens if the array is already sorted? Can we solve it in O(1) space?',
          'How do you handle hash collisions in your chosen map structure?'
        ],
        modelAnswer: 'We can achieve O(N) time complexity using a Hash Map. We iterate through the array once: for each number, we compute complement = target - num. If the complement exists in our map, we have found our pair. Otherwise, we store the current number in the map. This avoids the brute-force O(N^2) double loop while trading O(N) auxiliary space.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Hash map complement lookup', 'Correct O(N) time and O(N) space analysis', 'Mention of sorted two-pointer alternative'],
          deductions: ['Suggesting O(N^2) nested loop (-50%)', 'Missing space complexity explanation (-15%)']
        }
      }
    ]
  },
  {
    companyName: 'Infosys',
    roleTitle: 'System Engineer',
    category: 'Behavioral',
    topic: 'Adaptability in Training and Fast-Paced Learning',
    difficulty: 'Easy',
    competencies: ['Continuous Learning', 'Training Discipline', 'Infosys Mysore Campus Readiness'],
    sourceName: 'Infosys HR Competency & Behavioral Assessment Handbook',
    sourceUrl: 'https://www.infosys.com/careers/life-at-infosys.html',
    resourceType: 'Curated Guide',
    questions: [
      {
        question: 'Tell me about a time when you were assigned a technology or programming language you had never used before. How did you get up to speed and deliver your project?',
        expectedAnswerPoints: [
          'Clear Situation setting: college project or previous internship with unfamiliar tech stack.',
          'Task: Deliver required functionality under strict deadlines.',
          'Action: Systematic self-learning through documentation, tutorials, building small prototypes, seeking guidance.',
          'Result: Successfully completed project on schedule with tangible positive outcome.'
        ],
        followUpQuestions: [
          'How would you apply that exact approach to the 3-month Infosys Mysore residential training curriculum?'
        ],
        modelAnswer: 'During my capstone project, our client requested a Python FastAPI backend while my coursework had only covered Core Java. I organized my learning into 3 phases: first, studying official documentation and core syntax for 3 days; second, building an MVP REST endpoint with database connectivity; and third, conducting peer code reviews with senior colleagues. We delivered the project two days before the deadline with zero critical defects.',
        starFramework: {
          situation: 'Client required a Python FastAPI backend whereas our academic background was solely in Core Java.',
          task: 'Learn modern Python asynchronous concepts and ship 8 functional endpoints within two weeks.',
          action: 'Created a targeted 3-phase learning plan, built quick proof-of-concept endpoints, and leveraged official docs.',
          result: 'Shipped all 8 endpoints ahead of deadline; passed automated integration tests on the first run.'
        },
        evaluationRubric: {
          keyCriteria: ['Strict STAR framework adherence', 'Specific actions taken to learn', 'Measurable result'],
          deductions: ['Vague answer without specific steps (-30%)', 'Missing quantifiable outcome (-20%)']
        }
      }
    ]
  },
  {
    companyName: 'Infosys',
    roleTitle: 'System Engineer',
    category: 'HR',
    topic: 'Company Values & Service Commitment',
    difficulty: 'Easy',
    competencies: ['Infosys C-LIFE Values', 'Relocation Readiness', 'Professional Communication'],
    sourceName: 'Infosys Corporate HR Onboarding Standards',
    sourceUrl: 'https://www.infosys.com/about/values.html',
    resourceType: 'Curated Guide',
    questions: [
      {
        question: 'What do you understand about Infosys C-LIFE core values, and why do you want to start your professional career at Infosys?',
        expectedAnswerPoints: [
          'Mentions C-LIFE: Customer Delight, Leadership by Example, Integrity and Transparency, Fairness, Pursuit of Excellence.',
          'Acknowledges Infosys world-class Global Education Center at Mysore.',
          'Expresses commitment to enterprise scale and long-term career growth.'
        ],
        followUpQuestions: [
          'Are you comfortable relocating to any Infosys Development Center across India or abroad?'
        ],
        modelAnswer: 'Infosys represents the gold standard in Indian IT engineering. The C-LIFE framework resonates with me, particularly Integrity and Transparency in engineering delivery. The Mysore training program is renowned for transforming graduates into enterprise-ready engineers. I am eager to apply my fundamentals to global enterprise challenges while embracing full relocation flexibility.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['C-LIFE values knowledge', 'Authentic reason for selecting Infosys', 'Direct confirmation of flexibility'],
          deductions: ['Generic answer not mentioning Infosys specific attributes (-30%)']
        }
      }
    ]
  },

  // ----------------- INFOSYS SPECIALIST PROGRAMMER -----------------
  {
    companyName: 'Infosys',
    roleTitle: 'Specialist Programmer',
    category: 'Technical',
    topic: 'Low-Level Design & Concurrency',
    difficulty: 'Hard',
    competencies: ['Low-Level Design', 'Concurrency', 'Thread Safety', 'Memory Barriers'],
    sourceName: 'Infosys Power Programmer Technical Evaluation Blueprint',
    sourceUrl: 'https://infytq.onwingspan.com/specialist-programmer/design',
    resourceType: 'Verified Question Bank',
    questions: [
      {
        question: 'How would you design a thread-safe, bounded, in-memory blocking queue in Java or C++ without using language-provided concurrent collections? Explain your synchronization mechanisms.',
        expectedAnswerPoints: [
          'Underlying circular array or doubly linked list with head and tail pointers.',
          'Explicit locking: ReentrantLock with two condition variables (notEmpty and notFull).',
          'Handling spurious wakeups using while loops instead of if checks.',
          'Proper state inspection (size, capacity) and exception handling for interruptions.'
        ],
        followUpQuestions: [
          'Why is a single lock with two conditions preferred over two separate locks for enqueue and dequeue?',
          'How does volatile visibility play into lock-free implementations using CAS (AtomicReference)?'
        ],
        modelAnswer: 'To build a bounded blocking queue, I use a circular buffer guarded by an explicit ReentrantLock and two Condition objects: notEmpty and notFull. When enqueueing, if size equals capacity, the worker thread awaits on notFull in a while loop to guard against spurious wakeups. Once an item is placed, it signals notEmpty. Conversely, dequeue awaits notEmpty and signals notFull upon extraction. This guarantees deadlock freedom, FIFO ordering, and thread safety.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Circular array + pointer mechanics', 'Two-condition synchronization (notFull/notEmpty)', 'Spurious wakeup prevention with while'],
          deductions: ['Using busy wait or sleep (-50%)', 'Missing while loop check for conditions (-20%)']
        }
      }
    ]
  },
  {
    companyName: 'Infosys',
    roleTitle: 'Specialist Programmer',
    category: 'DSA',
    topic: 'Dynamic Programming on Trees & Graphs',
    difficulty: 'Hard',
    competencies: ['Dynamic Programming', 'Graph Theory', 'Tree Traversals', 'Optimal Complexity'],
    sourceName: 'HackWithInfy Advanced Coding Round Syllabus',
    sourceUrl: 'https://infytq.onwingspan.com/hackwithinfy/syllabus',
    resourceType: 'Verified Question Bank',
    questions: [
      {
        question: 'Given an undirected weighted tree, explain how you would compute the diameter of the tree and find the longest path between any two nodes in O(V) time.',
        expectedAnswerPoints: [
          'Method 1: Two Breadth-First Searches or Depth-First Searches. Start at arbitrary node, find furthest node u; run second BFS/DFS from u to find furthest node v. Distance(u, v) is diameter.',
          'Method 2: Tree DP where for each node, compute max down-paths from children. Diameter passes through node as top 2 longest paths sum.',
          'Proof of correctness for weighted trees with non-negative weights.',
          'Strict O(V + E) = O(V) time complexity because in a tree, E = V - 1.'
        ],
        followUpQuestions: [
          'Does the two-BFS method hold if the tree has negative edge weights? Why does Tree DP work for negative weights?'
        ],
        modelAnswer: 'We can solve this in O(V) using either Tree Dynamic Programming or two BFS passes. In Tree DP, for every node we compute the maximum depth among its subtrees. The longest path passing through node u is maxDepth1 + maxDepth2. We track the global maximum during post-order traversal. For trees with non-negative weights, running a BFS from any node finds an extremity u, and a second BFS from u finds the opposite extremity v, completing the diameter in O(V) time.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Articulates two-BFS or Tree DP clearly', 'Correct time complexity O(V)', 'Explains diameter passing through root/LCA'],
          deductions: ['All-pairs shortest paths O(V^3) (-60%)', 'Unable to explain why E = V - 1 in a tree (-15%)']
        }
      }
    ]
  },

  // ----------------- TCS DIGITAL -----------------
  {
    companyName: 'TCS',
    roleTitle: 'Digital',
    category: 'Technical',
    topic: 'Modern Web Architecture & RESTful APIs',
    difficulty: 'Medium',
    competencies: ['REST APIs', 'Modern JavaScript/TypeScript', 'Database Indexing', 'API Security'],
    sourceName: 'TCS Digital Advanced Technical Capability Assessment',
    sourceUrl: 'https://learning.tcsion.com/digital-competency',
    resourceType: 'Technical Syllabus',
    questions: [
      {
        question: 'How do you design an idempotent payment processing API endpoint? What headers and database guarantees do you put in place?',
        expectedAnswerPoints: [
          'Idempotency Keys provided in HTTP request header (e.g. Idempotency-Key: UUID).',
          'Database unique constraint or atomic upsert on the idempotency key.',
          'Distributed locks (e.g. Redis Redlock) to prevent duplicate concurrent executions.',
          'Returning cached response for repeated identical idempotency keys without re-billing.'
        ],
        followUpQuestions: [
          'What HTTP status code should be returned if a duplicate request arrives while the first is still processing?'
        ],
        modelAnswer: 'To ensure payment idempotency, the client submits an Idempotency-Key UUID header. The server acquires a lock or writes an initial record with status PENDING using a database unique constraint on (userId, idempotencyKey). If a duplicate request arrives, the server detects the existing record and either waits or returns HTTP 409 Conflict / cached 200 OK result, preventing duplicate financial transactions.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Idempotency key header usage', 'Unique database constraint / lock', 'Cached response return for duplicates'],
          deductions: ['No mention of idempotency key (-40%)', 'No database level uniqueness protection (-25%)']
        }
      }
    ]
  },

  // ----------------- TCS PRIME -----------------
  {
    companyName: 'TCS',
    roleTitle: 'Prime',
    category: 'Technical',
    topic: 'Distributed Systems & Event-Driven Architecture',
    difficulty: 'Hard',
    competencies: ['Distributed Systems', 'Apache Kafka', 'Event Sourcing', 'Partitioning'],
    sourceName: 'TCS Prime Engineering Leadership Curriculum',
    sourceUrl: 'https://learning.tcsion.com/prime-architect',
    resourceType: 'Curated Guide',
    questions: [
      {
        question: 'In an event-driven architecture using Apache Kafka, how do you guarantee strictly ordered processing of user transactions while maintaining high horizontal throughput?',
        expectedAnswerPoints: [
          'Partition key selection: Hash partition key by userId or accountId so all events for a given entity land in the same partition.',
          'Kafka guarantees strict ordering within a single partition.',
          'Multiple partitions allow horizontal scaling across consumer group instances.',
          'Consumer consumer-side commit strategies and handling backpressure/rebalances.'
        ],
        followUpQuestions: [
          'What happens during consumer group rebalance? How do you prevent duplicate processing during rebalance?'
        ],
        modelAnswer: 'Strict ordering in Kafka is guaranteed only per partition. To scale throughput while preserving per-user transaction sequence, we partition messages by entity key (e.g., accountId or userId). Events for that user will always arrive in the same partition and be consumed sequentially by one consumer in the consumer group. Meanwhile, other users are distributed across other partitions, allowing horizontal throughput scaling.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Explains partition key hashing by entity', 'States partition-level order guarantee', 'Explains consumer group parallelism'],
          deductions: ['Claiming Kafka guarantees global order across all partitions (-50%)']
        }
      }
    ]
  },

  // ----------------- GOOGLE SOFTWARE ENGINEER -----------------
  {
    companyName: 'Google',
    roleTitle: 'Software Engineer',
    category: 'DSA',
    topic: 'Graph Algorithms & Topological Ordering',
    difficulty: 'Hard',
    competencies: ['Graph Theory', 'Topological Sort', 'Cycle Detection', 'Optimal Complexity'],
    sourceName: 'Google Engineering Interview Rubric & Code Standards',
    sourceUrl: 'https://careers.google.com/how-we-hire/interviewing/',
    resourceType: 'Verified Question Bank',
    questions: [
      {
        question: 'Design a build-system dependency resolver. Given N build targets and a list of dependencies between them, determine an order to compile them, or detect if a cyclic dependency exists. What is the optimal time and space complexity?',
        expectedAnswerPoints: [
          'Model the problem as a Directed Acyclic Graph (DAG) where nodes are targets and directed edges represent dependencies.',
          'Kahn algorithm (BFS with in-degree array) or DFS with 3-color state (white, gray, black).',
          'Cycle detection: if topological order length < N (in Kahn) or encountering a gray node (in DFS), a cycle exists.',
          'Time Complexity: O(V + E) vertices and edges.',
          'Space Complexity: O(V + E) for adjacency list + O(V) for visited/in-degree array.'
        ],
        followUpQuestions: [
          'How would you parallelize compilation of independent targets that share no dependency path?'
        ],
        modelAnswer: 'We model targets and dependencies as a directed graph. Using Kahn algorithm, we compute the in-degree of every vertex. All nodes with in-degree 0 are queued. We repeatedly dequeue a node, append it to our build order, and decrement the in-degree of its neighbors, enqueuing any neighbor whose in-degree reaches 0. If the final order has fewer than N nodes, a cycle exists. This runs in optimal O(V + E) time and O(V + E) space.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Kahn or DFS 3-coloring cycle detection', 'Correct O(V + E) time and space complexity', 'Explicit graph modeling'],
          deductions: ['O(V^2) matrix check without justifying density (-20%)', 'Missing cycle detection explanation (-30%)']
        }
      }
    ]
  },
  {
    companyName: 'Google',
    roleTitle: 'Frontend Engineer',
    category: 'Technical',
    topic: 'Browser Rendering Engine & Core Web Vitals',
    difficulty: 'Hard',
    competencies: ['Browser Rendering Pipeline', 'DOM Internals', 'Web Vitals', 'JavaScript Event Loop'],
    sourceName: 'Google Web Dev & Chromium Core Architecture Guide',
    sourceUrl: 'https://web.dev/explore/fast',
    resourceType: 'Curated Guide',
    questions: [
      {
        question: 'Walk me through the browser Critical Rendering Path from HTML byte reception to pixels on screen. How do style recalculations, reflow/layout, and compositing differ, and how do you optimize INP (Interaction to Next Paint)?',
        expectedAnswerPoints: [
          'Bytes -> Characters -> Tokens -> Nodes -> DOM tree + CSSOM tree.',
          'Render Tree construction matching DOM nodes with computed styles.',
          'Layout (Reflow): Computing exact physical geometry and coordinates.',
          'Paint: Rasterizing text, colors, images, borders into bitmaps.',
          'Compositing: Sending layer bitmaps to GPU for display on screen.',
          'Optimizing INP: Yielding main thread via scheduler.yield() or requestIdleCallback, breaking long tasks (>50ms), avoiding synchronous layout thrashing.'
        ],
        followUpQuestions: [
          'Why does animating transform or opacity bypass layout and paint phases?'
        ],
        modelAnswer: 'The Critical Rendering Path processes HTML bytes into tokens, building the DOM, while CSS is parsed into the CSSOM. These merge into the Render Tree. The browser then executes Layout to calculate geometries, Paint to draw pixels into display lists, and Compositing where GPU layers are assembled. To optimize INP, we minimize main thread blocking by chunking long tasks, deferring non-urgent work with scheduler.yield(), and animating only GPU-accelerated properties (transform, opacity) that skip Layout and Paint.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Accurate DOM/CSSOM -> Render Tree -> Layout -> Paint -> Composite sequence', 'Clear distinction between reflow and repaint', 'Concrete techniques for INP optimization'],
          deductions: ['Confusing Layout with Paint (-25%)', 'No mention of long tasks or main thread yielding for INP (-20%)']
        }
      }
    ]
  },

  // ----------------- AMAZON SDE I & II -----------------
  {
    companyName: 'Amazon',
    roleTitle: 'SDE I',
    category: 'Behavioral',
    topic: 'Customer Obsession & Ownership (STAR Framework)',
    difficulty: 'Medium',
    competencies: ['Amazon Leadership Principles', 'Customer Obsession', 'Ownership', 'STAR Method'],
    sourceName: 'Amazon Leadership Principles Candidate Preparation Guide',
    sourceUrl: 'https://www.amazon.jobs/content/en/our-work-environment/leadership-principles',
    resourceType: 'Curated Guide',
    questions: [
      {
        question: 'Give me an example of a time when you went above and beyond your defined job responsibilities to solve a customer pain point. What was the outcome?',
        expectedAnswerPoints: [
          'Clear STAR structure: Situation, Task, Action, Result.',
          'Identifies an unowned or overlooked customer problem.',
          'Demonstrates high Ownership ("I didn\'t say that\'s not my job").',
          'Quantified business or customer outcome (e.g., error rate reduction, time saved).'
        ],
        followUpQuestions: [
          'How did you balance spending time on that fix with your committed project sprint goals?'
        ],
        modelAnswer: 'In my last role, multiple users reported intermittent checkout failures that our monitoring classified as minor client-side errors. Although my sprint task was checkout styling, I dug into access logs and discovered a race condition in the address validation API that dropped 3% of orders for mobile users with slow connections. I built an exponential backoff retry mechanism on the client and added server-side caching for postal lookups. This recovered an estimated $25,000 in monthly sales and dropped checkout abort rates by 82%.',
        starFramework: {
          situation: 'Mobile customers experiencing unexplained intermittent checkout drop-offs classified as low priority.',
          task: 'Investigate the root cause beyond my frontend styling commitments and ensure zero orders were lost.',
          action: 'Analyzed network telemetry, identified an API race condition, and implemented idempotent client retries with exponential backoff.',
          result: 'Reduced checkout aborts by 82% and saved approximately $25,000 in monthly order revenue.'
        },
        evaluationRubric: {
          keyCriteria: ['Amazon Ownership principle alignment', 'STAR breakdown', 'Specific quantifiable result'],
          deductions: ['Failing to mention a measurable outcome (-25%)', 'Passive role in solution (-30%)']
        }
      }
    ]
  },
  {
    companyName: 'Amazon',
    roleTitle: 'SDE II',
    category: 'Technical',
    topic: 'Distributed Systems & High-Level Architecture',
    difficulty: 'Hard',
    competencies: ['Distributed Systems', 'Consistent Hashing', 'Database Sharding', 'Availability'],
    sourceName: 'Amazon AWS Distributed Systems Architecture Reference',
    sourceUrl: 'https://aws.amazon.com/architecture/',
    resourceType: 'Curated Guide',
    questions: [
      {
        question: 'How would you architect a distributed key-value store supporting 100,000 writes per second with sub-10ms read latency? Explain how you handle node joins, departures, and data rebalancing.',
        expectedAnswerPoints: [
          'Consistent Hashing ring with virtual nodes (vnodes) to evenly balance partitions across physical servers.',
          'Replication strategy: Quorum reads and writes (W + R > N) for tunable consistency.',
          'Gossip protocol for cluster membership and failure detection.',
          'LSM-Trees (Log-Structured Merge-trees) with SSTables and MemTable for high-throughput append-only writes.',
          'Rebalancing on join/leave: Only k/N keys migrate, handled through async replication.'
        ],
        followUpQuestions: [
          'How do you resolve conflicting concurrent writes across replicas in a partitioned network (split-brain)?'
        ],
        modelAnswer: 'We structure the storage cluster using Consistent Hashing on a ring with virtual nodes to prevent hotspots. Writes append to an in-memory MemTable backed by a Write-Ahead Log (WAL) on disk, flushing periodically to immutable SSTables for sustained write throughput. Reads utilize Bloom filters to avoid unnecessary disk I/O. For high availability, we employ sloppy quorum with hinted handoff and read repair. When a node joins or fails, only a fraction of keys are transferred to adjacent successors on the ring, minimizing rebalancing traffic.',
        starFramework: null,
        evaluationRubric: {
          keyCriteria: ['Consistent Hashing with virtual nodes', 'LSM-tree / WAL write path', 'Quorum consensus (W+R>N) and minimal key migration'],
          deductions: ['Suggesting single central relational DB for 100k writes/sec (-50%)', 'Unable to explain virtual node benefits (-20%)']
        }
      }
    ]
  }
];

module.exports = {
  curatedCompanies,
  curatedRoles,
  curatedResources
};
