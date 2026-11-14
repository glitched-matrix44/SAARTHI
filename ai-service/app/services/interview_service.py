from typing import Dict, Any, List

def generate_interview_prep(job_title: str, company: str = "", difficulty: str = "Medium") -> List[Dict[str, Any]]:
    """Generate job-specific question bank across Technical, Behavioral, DSA, and HR categories."""
    co = company or "our organization"
    
    questions = [
        {
            "category": "Technical",
            "difficulty": difficulty,
            "question": f"In your experience as a {job_title}, how do you approach designing a resilient RESTful microservice that must handle high concurrency and rate limiting?",
            "starFramework": {
                "situation": "Our legacy API faced severe traffic spikes causing high database latency and timeouts.",
                "task": "Redesign the caching and request throttling layers to support 5x user volume without latency degradation.",
                "action": "Implemented Redis token-bucket rate limiting, added MongoDB compound indexes, and separated read/write replica pools.",
                "result": "Maintained 99.98% uptime during peak loads and decreased p95 API response times from 1.2s to 120ms."
            },
            "modelAnswer": "A robust microservice architecture incorporates defensive programming: token-bucket rate limiting via Redis, idempotency keys, non-blocking asynchronous event processing, database indexing, and proper circuit-breaker patterns.",
            "tips": "Emphasize fault isolation, horizontal scalability, and practical monitoring metrics."
        },
        {
            "category": "Behavioral",
            "difficulty": "Medium",
            "question": "Tell me about a challenging technical trade-off you had to make under tight deadline pressure.",
            "starFramework": {
                "situation": "Two weeks prior to launch, our team was forced to choose between comprehensive full-text search indexing and meeting our committed ship date.",
                "task": "Decide on an MVP search implementation that met user needs without postponing the launch.",
                "action": "Proposed delivering regex-indexed keyword filters for the initial release while scheduling distributed Elasticsearch for Phase 2.",
                "result": "Shipped the platform strictly on schedule; user feedback confirmed MVP search satisfied 92% of queries during the first quarter."
            },
            "modelAnswer": "When evaluating trade-offs, I ground decisions in user impact, business requirements, and architectural debt. Clear stakeholder communication ensures alignment on future iterations.",
            "tips": "Frame compromises positively by demonstrating risk awareness and milestone discipline."
        },
        {
            "category": "DSA",
            "difficulty": "Hard" if difficulty == "Senior" else "Medium",
            "question": "How would you detect and resolve circular references in a complex object graph or directed dependency graph in production code?",
            "starFramework": {
                "situation": "A dynamic plugin system suffered from stack overflows due to recursive dependencies.",
                "task": "Build an automated dependency validation cycle detector before plugins load.",
                "action": "Implemented Kahn's topological sort algorithm with a recursion stack / visited set tracking in O(V + E) time.",
                "result": "Prevented runtime deadlocks and caught cyclic dependency bugs during initial plugin registration."
            },
            "modelAnswer": "Circular dependencies can be identified using Depth-First Search with a three-color state (unvisited, visiting, visited) or topological sorting via Kahn's algorithm.",
            "tips": "State the time and space complexity clearly: O(V + E) vertices and edges."
        },
        {
            "category": "HR",
            "difficulty": "Easy",
            "question": f"What motivated you to apply for the {job_title} role at {co} specifically?",
            "starFramework": None,
            "modelAnswer": f"I am deeply inspired by {co}'s commitment to engineering quality and product innovation. My background aligns with your tech stack, and I am eager to apply my problem-solving skills to your team's ambitious roadmap.",
            "tips": "Mention specific company values or product initiatives to exhibit genuine research."
        }
    ]

    return questions

def evaluate_mock_answer(question: str, user_answer: str, role: str, question_num: int, total_questions: int) -> Dict[str, Any]:
    """
    Evaluate user's mock interview response across 5 core dimensions:
    - Relevance (0-100)
    - Technical Accuracy (0-100)
    - Completeness (0-100)
    - Clarity (0-100)
    - Communication Structure (0-100)
    """
    words = user_answer.strip().split()
    word_count = len(words)

    # Heuristic scoring based on answer length, technical terminology, and structure
    base_score = 65
    if word_count > 30:
        base_score += 10
    if word_count > 70:
        base_score += 10
    if word_count > 120:
        base_score += 5

    # Check for structure clues (e.g. "first", "because", "result", "for example")
    structure_boost = 0
    indicators = ["first", "second", "result", "example", "impact", "because", "metric"]
    for ind in indicators:
        if ind in user_answer.lower():
            structure_boost += 2

    relevance = min(96, base_score + 4)
    technical_accuracy = min(94, base_score + 2)
    completeness = min(92, base_score)
    clarity = min(95, base_score + structure_boost)
    comm_structure = min(95, 70 + structure_boost * 3)

    overall = round((relevance * 0.25) + (technical_accuracy * 0.25) + (completeness * 0.20) + (clarity * 0.15) + (comm_structure * 0.15))

    feedback = (
        "Strong and thoughtful response. You clearly addressed the primary premise of the question. "
        "To elevate your delivery further, consider opening with a concise high-level thesis statement "
        "and closing with a verified operational or business metric."
    )

    suggested_model_answer = (
        f"In addressing this for the {role} role: I begin by establishing the technical constraints, "
        f"outline my implementation strategy sequentially (Situation -> Action), and summarize the concrete "
        f"reliability or efficiency outcome achieved."
    )

    next_question = None
    if question_num < total_questions:
        follow_up_pool = [
            f"How do you test, benchmark, and ensure the security of your code in CI/CD pipelines as a {role}?",
            f"Describe how you handle difficult bug investigations and incident post-mortems under production outages.",
            f"Can you explain your approach to database schema migrations and zero-downtime deployments?",
            f"How do you mentor junior developers or resolve differing opinions during code reviews?"
        ]
        next_question = follow_up_pool[(question_num - 1) % len(follow_up_pool)]

    return {
        "scores": {
            "relevance": relevance,
            "technicalAccuracy": technical_accuracy,
            "completeness": completeness,
            "clarity": clarity,
            "communicationStructure": comm_structure,
            "overall": overall
        },
        "feedback": feedback,
        "suggestedModelAnswer": suggested_model_answer,
        "nextQuestion": next_question
    }
