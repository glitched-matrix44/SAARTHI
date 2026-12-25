// Authentic, domain-specific interview question banks with real reference answers,
// key talking points, follow-up questions, and real study resource URLs.
// Zero fill-in-the-blank Mad-Libs templates.

const ROLE_QUESTION_BANKS = {
  aiml: {
    label: 'AI/ML Engineer',
    competencies: {
      technical: ['Transformers & Attention', 'RAG Architectures', 'Optimization & Regularization', 'Model Evaluation & Drift', 'ML System Design'],
      dsa: ['Top-K & Heaps', 'Matrix / Vector Operations', 'Dynamic Programming', 'Graphs & BFS/DFS'],
      behavioral: ['Model Failure Debugging', 'Cross-Functional Trade-offs', 'Experimentation Rigor'],
      hr: ['Research vs Production Impact', 'Responsible AI', 'Career Motivation']
    },
    questions: [
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'Transformers & Attention',
        question: 'Explain how scaled dot-product self-attention works in a Transformer. Why do we divide by sqrt(d_k) before applying softmax?',
        expectedAnswerPoints: [
          'Queries (Q), Keys (K), and Values (V) linear projections from input embeddings',
          'Attention(Q, K, V) = softmax((QK^T) / sqrt(d_k)) V',
          'Dividing by sqrt(d_k) prevents large dot products from pushing softmax into flat saturation regions with vanishing gradients',
          'Time and memory complexity is O(n^2 * d) with respect to sequence length n'
        ],
        followUpQuestions: [
          'How does multi-head attention improve representation power over single-head attention?',
          'What techniques (e.g., FlashAttention, sparse attention, KV caching) reduce inference latency on long contexts?'
        ],
        modelAnswer: 'Self-attention computes pairwise compatibility between tokens by projecting inputs into Q, K, and V matrices. Attention weights are softmax((QK^T) / sqrt(d_k)), then multiplied by V. As head dimension d_k grows, the variance of QK^T scales linearly with d_k. Without dividing by sqrt(d_k), large magnitudes saturate softmax, driving gradients near zero and stalling training. Because every token attends to every other token, standard self-attention scales O(n^2) in sequence length.',
        sourceName: 'Attention Is All You Need (Vaswani et al.)',
        sourceUrl: 'https://arxiv.org/abs/1706.03762',
        resourceType: 'Research Paper'
      },
      {
        category: 'Technical',
        difficulty: 'Hard',
        topic: 'RAG Architectures',
        question: 'How would you design and evaluate a production Retrieval-Augmented Generation (RAG) system over 5 million internal PDF documents to minimize hallucinations?',
        expectedAnswerPoints: [
          'Chunking strategy (semantic/recursive with overlap) and metadata filtering',
          'Hybrid retrieval combining dense vector embeddings with sparse BM25 + cross-encoder reranking',
          'Citation grounding, strict system prompts, and abstention thresholds when retrieval confidence is low',
          'Offline/online evaluation metrics: Recall@K, MRR, NDCG, faithfulness, and answer relevance'
        ],
        followUpQuestions: [
          'How would you handle document ACLs and permissions at retrieval time?',
          'When would you fine-tune an embedding model versus upgrading your reranker?'
        ],
        modelAnswer: 'I would parse PDFs preserving layout/tables, apply hierarchical or semantic chunking with 10-15% overlap, and attach ACL/date/source metadata. Retrieval uses hybrid search (BM25 + dense embeddings) fused via Reciprocal Rank Fusion, followed by a cross-encoder reranker returning top-5 chunks. For generation, I enforce inline citations and refuse to answer if reranker confidence falls below a calibrated threshold. I evaluate retrieval separately (Recall@K, MRR) and generation (faithfulness, groundedness, latency) on a curated golden set.',
        sourceName: 'Hugging Face RAG Documentation',
        sourceUrl: 'https://huggingface.co/docs/transformers/model_doc/rag',
        resourceType: 'Official Docs'
      },
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'Deep Learning Optimization',
        question: 'What causes vanishing and exploding gradients in deep neural networks, and how do modern architectures mitigate both?',
        expectedAnswerPoints: [
          'Repeated multiplication of small (<1) or large (>1) Jacobian values during backpropagation through depth/time',
          'Mitigating vanishing: ReLU/GELU activations, residual skip connections (ResNet), LayerNorm/BatchNorm, LSTM/GRU gates',
          'Mitigating exploding: gradient clipping, proper weight initialization (He/Xavier), careful learning rate warmup'
        ],
        followUpQuestions: [
          'Why is LayerNorm preferred over BatchNorm in Transformer models?'
        ],
        modelAnswer: 'During backpropagation, gradients are multiplied by layer Jacobians via the chain rule. Repeated factors smaller than 1 shrink gradients exponentially (vanishing), stopping early layers from learning; factors larger than 1 blow up weights and cause NaNs (exploding). Modern networks solve vanishing gradients with skip/residual connections, LayerNorm/BatchNorm, non-saturating activations (ReLU/GELU), and Xavier/He initialization. Exploding gradients are controlled with gradient norm clipping, warmup schedules, and weight decay.',
        sourceName: 'PyTorch Autograd & Optimization Docs',
        sourceUrl: 'https://pytorch.org/docs/stable/optim.html',
        resourceType: 'Official Docs'
      },
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'Evaluation & Model Drift',
        question: 'How do you choose evaluation metrics for an imbalanced binary classifier (0.5% positive class), and how do you detect model drift in production?',
        expectedAnswerPoints: [
          'Accuracy is misleading on imbalanced data; use Precision-Recall AUC (PR-AUC), F1, Recall@Fixed-Precision, or cost-weighted loss',
          'Explain why ROC-AUC can look overly optimistic when true negatives dominate',
          'Distinguish covariate/data drift (input distribution shift: PSI, KS test, embedding drift) from concept drift (P(y|X) change)',
          'Monitor delayed labels, prediction score distributions, and retraining triggers'
        ],
        followUpQuestions: [
          'How would you calibrate predicted probabilities before choosing a decision threshold?'
        ],
        modelAnswer: 'With 0.5% positives, predicting all zeros yields 99.5% accuracy while missing every positive case. I optimize PR-AUC and choose a threshold based on false-positive vs. false-negative business costs, tracking recall at a fixed precision budget. In production, I track covariate drift using PSI/KS tests and embedding drift on input features, prediction distribution shifts, and delayed ground-truth performance slices to detect concept drift and trigger retraining.',
        sourceName: 'Scikit-learn Model Evaluation Guide',
        sourceUrl: 'https://scikit-learn.org/stable/modules/model_evaluation.html',
        resourceType: 'Official Docs'
      },
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'Bias-Variance & Regularization',
        question: 'Explain the bias-variance trade-off. How do L1 and L2 regularization affect model parameters differently, and when do you pick each?',
        expectedAnswerPoints: [
          'High bias = underfitting (oversimplified model); high variance = overfitting (sensitive to training noise)',
          'L1 (Lasso) penalty drives some weights exactly to zero producing sparsity/feature selection',
          'L2 (Ridge) shrinks weights smoothly toward zero without eliminating them, stabilizing collinear features',
          'ElasticNet combines both when correlated features require grouping and sparsity'
        ],
        followUpQuestions: [
          'How does double descent in overparameterized neural networks nuance the classical bias-variance curve?'
        ],
        modelAnswer: 'Bias measures systematic error from wrong assumptions (underfitting); variance measures sensitivity to training data fluctuations (overfitting). L1 adds lambda*|w|, whose diamond constraint corners encourage sparse solutions that zero out irrelevant features. L2 adds lambda*w^2, whose circular constraint distributes shrinkage evenly across correlated features and improves numerical stability. Use L1 for feature selection in high-dimensional sparse data, L2 as the default for multicollinearity, or ElasticNet for both.',
        sourceName: 'Scikit-learn Linear Models Docs',
        sourceUrl: 'https://scikit-learn.org/stable/modules/linear_model.html',
        resourceType: 'Official Docs'
      },
      {
        category: 'DSA',
        difficulty: 'Medium',
        topic: 'Heaps & Top-K Retrieval',
        question: 'Given an array of N embedding similarity scores (floats) and an integer K, find the K largest scores and their original indices. Compare sorting, min-heap, and quickselect in terms of time and space complexity.',
        expectedAnswerPoints: [
          'Sorting: O(N log N) time, O(1)–O(N) space',
          'Min-heap of size K: O(N log K) time, O(K) space — optimal for streaming or when K << N',
          'Quickselect: O(N) average time, O(N^2) worst case, O(1) extra space',
          'Handle edge cases: K <= 0, K >= N, duplicate scores, NaN values'
        ],
        followUpQuestions: [
          'How would you adapt this when the similarity scores arrive across 16 distributed shards?'
        ],
        modelAnswer: 'Maintain a min-heap of size K storing (score, index) pairs. For each element, push to the heap and pop the minimum if size exceeds K. This yields O(N log K) time and O(K) space, ideal when K << N or data is streamed. Full sorting takes O(N log N). Quickselect runs O(N) average time but O(N^2) worst case and mutates the array. Guard against K <= 0, K >= N, ties, and NaN scores.',
        sourceName: 'LeetCode 215 — Kth Largest Element',
        sourceUrl: 'https://leetcode.com/problems/kth-largest-element-in-an-array/',
        resourceType: 'Coding Practice'
      },
      {
        category: 'DSA',
        difficulty: 'Medium',
        topic: 'Sliding Window & Tokenization',
        question: 'Given a list of tokens and a maximum context window length W with overlap O (O < W), write/explain an algorithm that splits tokens into contiguous chunks without dropping trailing tokens. What is its time/space complexity?',
        expectedAnswerPoints: [
          'Use stride = W - O; validate W > 0 and 0 <= O < W',
          'Advance start index by stride until end of array; emit final partial chunk cleanly',
          'Avoid infinite loop when O >= W',
          'Complexity: O(N * W / (W - O)) time and space for output chunks'
        ],
        followUpQuestions: [
          'How do you ensure chunks do not cut inside sentence boundaries when possible?'
        ],
        modelAnswer: 'Compute stride = W - O after validating 0 <= O < W. Loop start from 0 advancing by stride; each chunk slices tokens[start : start + W]. Stop as soon as start + W >= N after emitting the final slice so trailing tokens are preserved without redundant sub-chunks. Time and output space are O(N * W / (W - O)).',
        sourceName: 'Python & Algorithm Fundamentals',
        sourceUrl: 'https://leetcode.com/explore/interview/card/leetcodes-interview-crash-course-data-structures-and-algorithms/',
        resourceType: 'Coding Practice'
      },
      {
        category: 'Behavioral',
        difficulty: 'Medium',
        topic: 'Model Failure Debugging',
        question: 'Tell me about a time a model or data pipeline performed well offline but failed or degraded after deployment. How did you diagnose and fix it?',
        expectedAnswerPoints: [
          'Clear Situation and Task describing offline vs production gap',
          'Root-cause investigation (data leakage, train-serve skew, label shift, edge-case inputs)',
          'Concrete Action taken to fix pipeline/features and add automated regression checks',
          'Quantified Result (error reduction, latency, business metric)'
        ],
        followUpQuestions: [
          'What monitoring alert would have caught that issue earlier?'
        ],
        modelAnswer: 'Structure with STAR: explain the offline validation score and the specific production symptom. Walk through how you isolated train-serve skew or leakage by slicing errors by feature distributions. Describe the concrete pipeline fix and regression tests added, concluding with the measurable improvement in production metrics.',
        sourceName: 'Google ML Testing & Monitoring Guide',
        sourceUrl: 'https://developers.google.com/machine-learning/testing-debugging',
        resourceType: 'Engineering Guide'
      },
      {
        category: 'HR',
        difficulty: 'Easy',
        topic: 'Career Fit & Motivation',
        question: 'How do you balance shipping practical, reliable ML solutions quickly against exploring newer research techniques?',
        expectedAnswerPoints: [
          'Start with a simple strong baseline (e.g., logistic regression, BM25, prompted LLM) before complex models',
          'Tie model complexity directly to measurable business ROI, latency, and maintenance cost',
          'Time-box research spikes with clear go/no-go evaluation criteria'
        ],
        followUpQuestions: [],
        modelAnswer: 'I always establish a simple, interpretable baseline first to validate the data pipeline and measure real user value. I only adopt heavier models or novel research methods when offline experiments demonstrate meaningful gains on the target metric within latency, cost, and maintainability budgets. I time-box exploratory experiments with explicit success criteria.',
        sourceName: 'Google Rules of Machine Learning',
        sourceUrl: 'https://developers.google.com/machine-learning/guides/rules-of-ml',
        resourceType: 'Engineering Guide'
      }
    ]
  },

  frontend: {
    label: 'Frontend Developer',
    competencies: {
      technical: ['React Reconciliation & Hooks', 'JavaScript Event Loop & Closures', 'Performance & Core Web Vitals', 'Accessibility & CSS Layout', 'Browser Security (XSS/CSRF)'],
      dsa: ['DOM/Tree Traversal', 'Hash Maps & Debouncing', 'Sliding Window & Caching'],
      behavioral: ['Cross-Functional UX Trade-offs', 'Debugging Production UI Bugs'],
      hr: ['Product Ownership & User Empathy', 'Career Motivation']
    },
    questions: [
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'React Reconciliation',
        question: 'How does React reconciliation work, why are stable keys important in lists, and when can React.memo or useMemo actually hurt performance?',
        expectedAnswerPoints: [
          'Virtual DOM diffing heuristics: element type comparison and key-based list matching',
          'Using array index as key breaks component state/DOM identity during insertions, deletions, or reordering',
          'Memoization carries memory and shallow-comparison CPU overhead; premature useMemo/useCallback hurts trivial renders',
          'Reference equality breaks if inline objects/functions are passed without stable references'
        ],
        followUpQuestions: [
          'How does React Fiber enable interruptible rendering in concurrent features like startTransition?'
        ],
        modelAnswer: 'React compares previous and next element trees assuming different element types produce different trees and list siblings are uniquely identified by keys. Index keys cause React to reuse wrong component state and DOM nodes when lists reorder or prepend. Memoizing everything adds closure allocations and shallow prop comparisons on every render; only optimize after profiling confirms an expensive subtree or render bottleneck.',
        sourceName: 'React Official Docs — Preserving State & Keys',
        sourceUrl: 'https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key',
        resourceType: 'Official Docs'
      },
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'JavaScript Event Loop',
        question: 'Explain the JavaScript Event Loop, the difference between the microtask queue and macrotask queue, and what order setTimeout(0), Promise.resolve().then(), and synchronous logs execute in.',
        expectedAnswerPoints: [
          'Call stack runs synchronous code to completion first',
          'Microtask queue (Promise callbacks, queueMicrotask, MutationObserver) drains completely before the next macrotask',
          'Macrotask queue (setTimeout, setInterval, I/O) runs one task per loop turn',
          'Execution order: synchronous logs -> Promise.then -> setTimeout(0)'
        ],
        followUpQuestions: [
          'What happens if a microtask recursively schedules another microtask forever?'
        ],
        modelAnswer: 'JS executes synchronous frames on the single-threaded call stack first. Once the stack clears, the event loop drains the entire microtask queue (Promise .then/catch/finally, queueMicrotask) before running rendering updates and a single macrotask (setTimeout, setInterval). Therefore synchronous code logs first, Promise.resolve().then() second, and setTimeout(fn, 0) last. Recursive microtasks can starve UI rendering indefinitely.',
        sourceName: 'MDN Web Docs — The Event Loop',
        sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop',
        resourceType: 'Official Docs'
      },
      {
        category: 'Technical',
        difficulty: 'Hard',
        topic: 'Core Web Vitals & Performance',
        question: 'How would you diagnose and fix poor LCP (Largest Contentful Paint), INP (Interaction to Next Paint), and CLS (Cumulative Layout Shift) on a React SaaS dashboard?',
        expectedAnswerPoints: [
          'LCP: optimize hero images (WebP/AVIF, preload, fetchpriority), reduce render-blocking CSS/JS, SSR/streaming, code-splitting',
          'INP: break up long main-thread tasks, virtualize large lists, debounce expensive handlers, use startTransition/Web Workers',
          'CLS: reserve explicit width/height/aspect-ratio for images, skeletons, ads, and load fonts with font-display: swap/optional',
          'Measure with Lighthouse, Chrome DevTools Performance panel, and real-user Web Vitals (RUM)'
        ],
        followUpQuestions: [
          'Why did INP replace FID as a Core Web Vital?'
        ],
        modelAnswer: 'I measure real-user metrics via web-vitals and trace bottlenecks in Chrome DevTools. For LCP, I split bundles by route, preload critical fonts/images, eliminate request waterfalls, and inline critical CSS. For INP, I break up long JS tasks, virtualize large tables, avoid synchronous layout thrashing, and defer non-urgent updates with startTransition. For CLS, I set explicit dimensions/aspect-ratio on media and match skeleton heights to loaded content.',
        sourceName: 'Web.dev — Core Web Vitals',
        sourceUrl: 'https://web.dev/articles/vitals',
        resourceType: 'Official Guide'
      },
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'Browser Security',
        question: 'Explain Cross-Site Scripting (XSS) and Cross-Site Request Forgery (CSRF). How do you defend against both in a modern React + REST API app?',
        expectedAnswerPoints: [
          'XSS injects malicious JS into victim browsers; React escapes JSX by default, avoid dangerouslySetInnerHTML without sanitization (DOMPurify)',
          'Use strict Content-Security-Policy (CSP) headers and HttpOnly cookies so tokens cannot be stolen via JS',
          'CSRF tricks an authenticated browser into submitting unintended requests; defend with SameSite=Lax/Strict cookies, CSRF tokens, and Origin/Referer checks'
        ],
        followUpQuestions: [
          'Why is storing JWTs in HttpOnly cookies generally safer than localStorage?'
        ],
        modelAnswer: 'XSS executes attacker JavaScript inside the user origin, stealing data or session tokens. React escapes interpolated JSX automatically; never use dangerouslySetInnerHTML on untrusted HTML without DOMPurify, and enforce a strict Content-Security-Policy plus HttpOnly cookies. CSRF abuses automatic cookie attachment to forge state-changing requests. Defend with SameSite=Lax/Strict cookies, anti-CSRF tokens, and validating Origin headers on mutating endpoints.',
        sourceName: 'MDN Web Docs — Web Security',
        sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/Security',
        resourceType: 'Official Docs'
      },
      {
        category: 'Technical',
        difficulty: 'Hard',
        topic: 'Frontend System Design',
        question: 'Design a performant autocomplete search box for a web app with 1M+ items. Cover debouncing, caching, race conditions, and keyboard accessibility.',
        expectedAnswerPoints: [
          'Debouncing (200-300ms) + minimum character threshold to reduce API traffic',
          'Canceling stale in-flight requests via AbortController or sequence IDs to prevent out-of-order race conditions',
          'Client-side LRU/Map cache for repeated queries and prefix results',
          'WAI-ARIA combobox role, aria-expanded, aria-activedescendant, ArrowUp/Down/Enter/Escape keyboard navigation'
        ],
        followUpQuestions: [
          'How would you highlight matching substrings safely without risking XSS?'
        ],
        modelAnswer: 'I debounce input by 250ms, cache normalized query responses in an in-memory LRU cache, and cancel superseded fetches using AbortController (plus ignoring stale responses) to eliminate race conditions. On the UI side, I implement the WAI-ARIA combobox pattern with aria-expanded, aria-controls, aria-activedescendant, arrow-key cycling, Enter selection, and Escape dismissal. Matched text is highlighted via React spans rather than raw HTML strings.',
        sourceName: 'GreatFrontEnd — Frontend System Design',
        sourceUrl: 'https://www.greatfrontend.com/prepare/system-design',
        resourceType: 'System Design Guide'
      },
      {
        category: 'DSA',
        difficulty: 'Medium',
        topic: 'Closures & Timing',
        question: 'Implement debounce(fn, delay) and explain how it differs from throttle(fn, limit). State edge cases such as preserving `this` context and arguments, and cancelling pending calls.',
        expectedAnswerPoints: [
          'Debounce resets the timer on every call and executes once after delay ms of inactivity',
          'Throttle invokes at most once per limit ms window regardless of burst frequency',
          'Preserve `this` and arguments with `fn.apply(this, args)` and clear previous timer via `clearTimeout`',
          'Provide a `.cancel()` helper for unmount cleanup'
        ],
        followUpQuestions: [
          'When would you pick throttle over debounce (e.g., search input vs window scroll/resize)?'
        ],
        modelAnswer: 'Debounce stores a timerId in a closure; each invocation clears the previous timeout and schedules a new one so fn.apply(this, args) runs only after delay ms of quiet—ideal for search autocomplete. Throttle allows execution immediately then ignores/queues subsequent calls until the interval expires—ideal for scroll/resize listeners. Both should expose a cancel() method to prevent memory leaks on component unmount.',
        sourceName: 'LeetCode 2627 — Debounce',
        sourceUrl: 'https://leetcode.com/problems/debounce/',
        resourceType: 'Coding Practice'
      },
      {
        category: 'DSA',
        difficulty: 'Medium',
        topic: 'Recursion & Trees',
        question: 'Given a nested DOM-like tree object, write an algorithm to flatten or search for all nodes matching a given className. Analyze time and space complexity.',
        expectedAnswerPoints: [
          'DFS (recursive or iterative stack) or BFS (queue) traversal checking each node classList/className',
          'Handle missing/empty children arrays and prevent revisiting cycles if graph-like',
          'Time complexity O(N) visiting every node once; space O(H) for DFS stack (height H) or O(W) for BFS queue (max width W)'
        ],
        followUpQuestions: [],
        modelAnswer: 'Perform a pre-order DFS (or BFS for level-order DOM queries). For each node, check whether its class tokens include the target className (avoiding partial substring false matches) and push matches to a results array before recursing through children. Time complexity is O(N) for N nodes; space is O(H) where H is tree height (or O(N) worst case for a skewed tree).',
        sourceName: 'MDN — Traversing DOM Trees',
        sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model',
        resourceType: 'Official Docs'
      },
      {
        category: 'Behavioral',
        difficulty: 'Medium',
        topic: 'UX & Engineering Trade-offs',
        question: 'Describe a time you pushed back on a design or product requirement due to accessibility, performance, or technical debt. What happened?',
        expectedAnswerPoints: [
          'Specific Situation and competing priorities (deadline vs UX/a11y/perf)',
          'Objective evidence used (Lighthouse trace, WCAG contrast issue, bundle size impact)',
          'Collaborative compromise and delivered Result with measurable outcome'
        ],
        followUpQuestions: [],
        modelAnswer: 'Use STAR: explain the proposed UI feature and the concrete risk you spotted (e.g., severe CLS/bundle regression or keyboard-inaccessible modal). Show how you partnered with design/product using measurable data and proposed a pragmatic compromise that kept launch dates intact while preserving accessibility and performance.',
        sourceName: 'Web Accessibility Initiative (WAI-ARIA)',
        sourceUrl: 'https://www.w3.org/WAI/ARIA/apg/',
        resourceType: 'Standards Guide'
      },
      {
        category: 'HR',
        difficulty: 'Easy',
        topic: 'Product Quality & Craft',
        question: 'How do you stay current with fast-moving frontend ecosystems without introducing unnecessary churn into a production codebase?',
        expectedAnswerPoints: [
          'Evaluate new libraries on maturity, bundle cost, maintenance, and team ramp-up time',
          'Test experiments in isolated prototypes/side projects before adopting in production',
          'Prioritize web platform standards and core fundamentals over hype'
        ],
        followUpQuestions: [],
        modelAnswer: 'I anchor on fundamentals (HTML semantics, CSS layout, JS runtime, accessibility) and only adopt new libraries when they solve a clear pain point better than existing tools. Before migrating production code, I compare bundle size, maintenance health, and migration cost via a small RFC and prototype.',
        sourceName: 'MDN Web Docs',
        sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web',
        resourceType: 'Official Docs'
      }
    ]
  },

  backend: {
    label: 'Backend / Full-Stack Engineer',
    competencies: {
      technical: ['Database Indexing & ACID', 'Distributed Caching', 'REST API Design & Idempotency', 'Concurrency & Queues', 'Auth & Security'],
      dsa: ['Hash Maps & LRU Cache', 'Graphs & Topological Sort', 'Intervals & Concurrency'],
      behavioral: ['Incident Response & Postmortems', 'System Design Trade-offs'],
      hr: ['Ownership & Scalability Mindset', 'Career Motivation']
    },
    questions: [
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'Database Indexing & ACID',
        question: 'How do B-Tree indexes speed up SQL queries, when can an index hurt write performance, and how do you diagnose a slow query?',
        expectedAnswerPoints: [
          'B-Tree keeps keys sorted giving O(log N) lookups, range scans, and ORDER BY support',
          'Every INSERT/UPDATE/DELETE must update affected indexes, slowing write throughput and consuming disk/memory',
          'Composite index column order follows the leftmost-prefix rule',
          'Diagnose with EXPLAIN / EXPLAIN ANALYZE to catch full sequential scans, bad cardinality estimates, and N+1 queries'
        ],
        followUpQuestions: [
          'When would you choose a covering index versus a partial index?'
        ],
        modelAnswer: 'B-Tree indexes maintain balanced sorted keys for O(log N) point and range lookups. However, each index adds write amplification on INSERT/UPDATE/DELETE and consumes RAM/disk. Composite indexes follow the leftmost-prefix rule. To debug slow queries, I run EXPLAIN ANALYZE to inspect sequential scans, join strategies, row estimates, and buffer reads, then fix with targeted indexes or eliminating N+1 queries.',
        sourceName: 'Use The Index, Luke',
        sourceUrl: 'https://use-the-index-luke.com/',
        resourceType: 'Engineering Guide'
      },
      {
        category: 'Technical',
        difficulty: 'Hard',
        topic: 'Distributed Caching & Reliability',
        question: 'Explain cache-aside vs write-through caching. How do you prevent cache stampedes (thundering herd) and stale reads during high traffic?',
        expectedAnswerPoints: [
          'Cache-aside: app reads cache, on miss reads DB and writes cache; write-through writes cache & DB together',
          'Prevent stampede: request coalescing / singleflight mutex lock, jittered TTLs, background refresh-ahead',
          'Stale reads: write invalidation (delete on update), short TTLs, event-driven CDC invalidation'
        ],
        followUpQuestions: [],
        modelAnswer: 'In cache-aside, reads check Redis first and populate on miss; updates write to the DB and invalidate the cache key. To prevent cache stampedes when a hot key expires, I add jitter to TTLs, use distributed/singleflight locks so only one request recomputes from the DB, or proactively refresh hot keys asynchronously. Deleting cache keys on write avoids race conditions compared to overwriting stale values.',
        sourceName: 'Redis Caching Patterns Documentation',
        sourceUrl: 'https://redis.io/docs/latest/develop/use/patterns/',
        resourceType: 'Official Docs'
      },
      {
        category: 'Technical',
        difficulty: 'Medium',
        topic: 'API Design & Idempotency',
        question: 'How do you design an idempotent payment or job-creation REST API that safely handles client retries and network timeouts?',
        expectedAnswerPoints: [
          'Accept an Idempotency-Key header generated by the client',
          'Persist key + request hash + status/response atomically in DB with a unique constraint',
          'Return the original cached response on duplicate retries; return 409/422 if same key is reused with different payload',
          'Use transactional outbox or queue deduplication for downstream side effects'
        ],
        followUpQuestions: [],
        modelAnswer: 'Require a client-generated Idempotency-Key stored with a unique DB constraint alongside a hash of the request body. When a retry arrives, check the record inside a transaction: if already completed, replay the exact stored response; if in-flight, return 409 Conflict; if the payload hash differs, reject with 422. Downstream side effects run through a transactional outbox so failures never double-charge or lose jobs.',
        sourceName: 'Stripe Engineering — Designing Idempotent APIs',
        sourceUrl: 'https://stripe.com/blog/idempotency',
        resourceType: 'Engineering Blog'
      },
      {
        category: 'DSA',
        difficulty: 'Medium',
        topic: 'Hash Map + Doubly Linked List',
        question: 'Design an LRU Cache supporting get(key) and put(key, value) in O(1) average time complexity. Walk through the data structures and edge cases.',
        expectedAnswerPoints: [
          'Combine a Hash Map (key -> node pointer) with a Doubly Linked List ordered by recency',
          'Sentinel dummy head and tail nodes simplify insertions and removals without null checks',
          'On get/put hit: move node to head; on put overflow: evict tail.prev and delete from map',
          'Time O(1) for both operations, Space O(capacity); handle capacity=0/1 and key updates'
        ],
        followUpQuestions: [],
        modelAnswer: 'Pair a Hash Map mapping keys to doubly-linked-list nodes with dummy head/tail sentinels. get(key) returns -1 on miss or detaches and moves the node to head in O(1). put(key, val) updates and moves to head on hit; on miss, inserts at head and if size > capacity evicts tail.prev and deletes its key from the map. Both operations run O(1) time with O(capacity) space.',
        sourceName: 'LeetCode 146 — LRU Cache',
        sourceUrl: 'https://leetcode.com/problems/lru-cache/',
        resourceType: 'Coding Practice'
      },
      {
        category: 'Behavioral',
        difficulty: 'Medium',
        topic: 'Incident Response',
        question: 'Walk through a production outage or severe bug you helped resolve. How did you mitigate user impact quickly and prevent recurrence?',
        expectedAnswerPoints: [
          'Immediate triage & rollback/mitigation before deep debugging',
          'Clear stakeholder communication during the incident',
          'Root-cause analysis and blameless postmortem actions (alerts, tests, runbooks)',
          'Quantified recovery time / reliability improvement'
        ],
        followUpQuestions: [],
        modelAnswer: 'Lead with STAR: state the alert/customer impact, explain the immediate mitigation (feature flag off or rollback), walk through the logs/metrics used to isolate the root cause, and finish with the automated test/alert added in the postmortem plus resulting reliability metrics.',
        sourceName: 'Google SRE Workbook — Postmortem Culture',
        sourceUrl: 'https://sre.google/workbook/postmortem-culture/',
        resourceType: 'Engineering Guide'
      },
      {
        category: 'HR',
        difficulty: 'Easy',
        topic: 'Engineering Ownership',
        question: 'What kind of backend systems or engineering problems excite you most, and what do you look for in your next engineering team?',
        expectedAnswerPoints: [
          'Specific technical interest aligned with role (reliability, distributed systems, developer velocity, data scale)',
          'Appreciation for code reviews, observability, and collaborative product ownership'
        ],
        followUpQuestions: [],
        modelAnswer: 'I enjoy building dependable, observable APIs and data systems where performance and correctness directly impact users. I look for teams with strong code-review culture, clear ownership from design to production monitoring, and pragmatic engineering standards.',
        sourceName: 'The Twelve-Factor App',
        sourceUrl: 'https://12factor.net/',
        resourceType: 'Engineering Guide'
      }
    ]
  }
};

function detectRoleBank(roleTitle = '') {
  const low = (roleTitle || '').toLowerCase();
  if (/\b(ai|ml|aiml|ai\/ml|machine learning|deep learning|nlp|llm|data scien|computer vision)\b/.test(low)) {
    return ROLE_QUESTION_BANKS.aiml;
  }
  if (/\b(frontend|front-end|front end|ui|react|angular|vue|web designer)\b/.test(low)) {
    return ROLE_QUESTION_BANKS.frontend;
  }
  return ROLE_QUESTION_BANKS.backend;
}

module.exports = {
  ROLE_QUESTION_BANKS,
  detectRoleBank
};
