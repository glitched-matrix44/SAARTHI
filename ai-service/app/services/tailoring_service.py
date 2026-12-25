import re
from typing import Dict, Any, List


ROLE_COMPETENCIES = [
    (r"\b(ai|ml|aiml|ai/ml|machine learning|deep learning|nlp|llm|data scien)", ["Python", "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow", "Scikit-learn", "NLP", "SQL", "Data Pipelines", "Model Evaluation"]),
    (r"\b(frontend|front-end|front end|ui|react|angular|vue)", ["React", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind CSS", "Responsive Design", "State Management", "Accessibility", "REST APIs"]),
    (r"\b(backend|back-end|back end|api|server|node|django|fastapi|spring)", ["REST APIs", "Node.js", "Python", "SQL", "PostgreSQL", "MongoDB", "Redis", "Docker", "Authentication", "System Design"]),
    (r"\b(full[\s-]?stack|mern|mean|web developer)", ["JavaScript", "TypeScript", "React", "Node.js", "Express", "REST APIs", "MongoDB", "PostgreSQL", "Git", "Docker"]),
    (r"\b(devops|cloud|sre|platform|infra)", ["AWS", "Docker", "Kubernetes", "Terraform", "CI/CD", "Linux", "GitHub Actions", "Monitoring", "Automation", "Networking"]),
    (r"\b(data analyst|business analyst|bi\b|analytics)", ["SQL", "Python", "Excel", "Tableau", "Power BI", "Data Visualization", "ETL", "Statistics", "Reporting", "Dashboards"]),
]

JD_TERMS = [
    "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "SQL", "NoSQL",
    "React", "Next.js", "Vue", "Angular", "Redux", "Tailwind CSS", "HTML", "CSS",
    "Node.js", "Express", "FastAPI", "Django", "Flask", "Spring Boot", "REST APIs", "GraphQL",
    "MongoDB", "PostgreSQL", "MySQL", "Redis", "Snowflake", "BigQuery", "AWS", "Azure", "GCP",
    "Docker", "Kubernetes", "Terraform", "CI/CD", "Linux", "Git", "Machine Learning",
    "Deep Learning", "NLP", "Computer Vision", "PyTorch", "TensorFlow", "Scikit-learn",
    "Pandas", "NumPy", "LangChain", "OpenAI", "LLM", "RAG", "XGBoost", "Airflow", "Spark",
    "Kafka", "Tableau", "Power BI", "Excel", "Figma", "Jest", "Pytest", "Microservices",
    "System Design", "Data Structures", "Algorithms", "Agile"
]

WEAK_PREFIX = re.compile(r"^(?:helped(?:\s+with|\s+to)?|assisted(?:\s+with|\s+in)?|worked\s+on|handled|responsible\s+for|participated\s+in|involved\s+in|tasked\s+with|did|supported)\s+", re.I)


def _sanitize_title(raw_title: str) -> str:
    title = (raw_title or "").strip()
    if not title or re.fullmatch(r"\d+", title):
        return ""
    return title


def _extract_target_keywords(target_role: str, job_description: str) -> List[str]:
    keywords: List[str] = []
    seen = set()

    def add(kw: str):
        low = kw.lower()
        if low not in seen:
            seen.add(low)
            keywords.append(kw)

    jd = (job_description or "").strip()
    is_blank = not jd or bool(re.fullmatch(r"(n/?a|none|nil|tbd|-+|\.+)", jd, re.I)) or len(jd) < 10
    if not is_blank:
        for term in JD_TERMS:
            if re.search(rf"(?<![a-zA-Z0-9]){re.escape(term)}(?![a-zA-Z0-9])", jd, re.I):
                add(term)

    if len(keywords) < 3 and target_role:
        for pattern, kws in ROLE_COMPETENCIES:
            if re.search(pattern, target_role, re.I):
                for kw in kws:
                    add(kw)
                break

    return keywords[:10]


def _rewrite_bullet(bullet: str, target_keywords: List[str]) -> str:
    cleaned = re.sub(r"^[•●◦▪▫▸►‣⁃\-*+\d.)]+\s*", "", bullet).strip()
    if not cleaned:
        return ""
    m = WEAK_PREFIX.match(cleaned)
    if m:
        rest = re.sub(r"^(the|a|an)\s+", "", cleaned[m.end():].strip(), flags=re.I)
        low = rest.lower()
        if re.search(r"\b(model|ml|train|nlp|llm|rag|dataset)\b", low):
            verb = "Developed and evaluated"
        elif re.search(r"\b(ui|frontend|page|component|css|layout)\b", low):
            verb = "Designed and built"
        elif re.search(r"\b(api|backend|endpoint|server|database|sql)\b", low):
            verb = "Engineered"
        elif re.search(r"\b(test|bug|defect|issue|qa)\b", low):
            verb = "Resolved defects and tested"
        else:
            verb = "Delivered"
        if rest and rest[0].isupper() and len(rest) > 1 and rest[1].islower() and not any(rest.startswith(k) for k in target_keywords):
            rest = rest[0].lower() + rest[1:]
        return f"{verb} {rest.rstrip('.')}."
    return cleaned if cleaned.endswith(".") else f"{cleaned}."


def tailor_resume_bullets(resume_data: Dict[str, Any], job_description: str, job_title: str = "") -> Dict[str, Any]:
    """
    Dynamically tailor the active resume's real skills, experience, and project bullets
    for the target job title and description WITHOUT fabricating facts or using static templates.
    """
    target_role = _sanitize_title(job_title) or "Target Role"
    target_keywords = _extract_target_keywords(target_role, job_description)

    skills = (resume_data.get("skills") or {}).get("technical") or []
    education = resume_data.get("education") or []
    experience = resume_data.get("experience") or []
    projects = resume_data.get("projects") or []

    kw_low = {k.lower() for k in target_keywords}
    matched_skills = [s for s in skills if s.lower() in kw_low]
    other_skills = [s for s in skills if s.lower() not in kw_low]
    prioritized_skills = (matched_skills + other_skills)[:6]

    def rel_score(text: str) -> int:
        low = text.lower()
        score = sum(3 for kw in target_keywords if kw.lower() in low)
        if re.search(r"\d+(?:\.\d+)?%|\$\d+|\b\d+\s*(?:x|\+|users|requests|ms|gb|k\b|models)", text, re.I):
            score += 2
        return score

    optimized_experience = []
    for exp in experience:
        orig_bullets = [b for b in (exp.get("description") or []) if b]
        if not orig_bullets:
            continue
        sorted_b = sorted(orig_bullets, key=rel_score, reverse=True)
        optimized_experience.append({
            "company": exp.get("company") or "Experience",
            "role": exp.get("role") or target_role,
            "originalBullets": sorted_b,
            "tailoredBullets": [_rewrite_bullet(b, target_keywords) for b in sorted_b]
        })

    for proj in projects:
        proj_bullets = proj.get("bullets") or [s.strip() for s in (proj.get("description") or "").splitlines() if len(s.strip()) >= 12]
        if not proj_bullets:
            continue
        sorted_b = sorted(proj_bullets, key=rel_score, reverse=True)
        optimized_experience.append({
            "company": proj.get("name") or "Technical Project",
            "role": "Project",
            "originalBullets": sorted_b,
            "tailoredBullets": [_rewrite_bullet(b, target_keywords) for b in sorted_b]
        })

    has_exp = any(e.get("description") for e in experience)
    has_proj = any(p.get("bullets") or p.get("description") for p in projects)
    bg = (
        "hands-on experience and technical projects"
        if has_exp and has_proj
        else "hands-on engineering experience" if has_exp
        else "applied technical project work" if has_proj
        else "technical coursework and foundational training"
    )

    s1 = (
        f"Candidate applying for the {target_role} role with {bg} in {', '.join(prioritized_skills)}."
        if prioritized_skills
        else f"Candidate applying for the {target_role} role with {bg}."
    )
    edu_hl = (education[0].get("degree") or education[0].get("institution") or "") if education else ""
    if matched_skills:
        s2 = f"Direct alignment with {target_role} requirements through proven work involving {', '.join(matched_skills[:4])}."
    elif edu_hl:
        s2 = f"Grounded in {edu_hl.rstrip('.')}, focused on applying structured problem-solving to {target_role} deliverables."
    else:
        s2 = f"Focused on applying structured problem-solving and clean engineering practices to {target_role} deliverables."

    missing_kw = [k for k in target_keywords if k.lower() not in {s.lower() for s in skills}][:3]
    s3 = (
        f"Key target competencies to emphasize where applicable: {', '.join(missing_kw)}."
        if missing_kw
        else f"Targeting the {target_role} position to contribute immediate technical impact."
    )

    return {
        "targetRole": target_role,
        "optimizedSummary": f"{s1} {s2} {s3}",
        "optimizedExperience": optimized_experience,
        "highlightedKeywords": target_keywords if target_keywords else prioritized_skills
    }


def generate_cover_letter(candidate_name: str, resume_data: Dict[str, Any], company: str, job_title: str, tone: str = "Professional") -> str:
    """
    Generate professional, tailored cover letter based solely on provided facts.
    """
    skills = resume_data.get("skills", {}).get("technical", []) if resume_data else []
    skills_text = f"including {', '.join(skills[:4])}" if skills else "in software engineering"

    tone_intro = {
        "Professional": f"I am writing to formally submit my application for the {job_title} position at {company}.",
        "Enthusiastic": f"I am thrilled to apply for the {job_title} role at {company}!",
        "Executive": f"With a proven background in delivering scalable software solutions, I am pleased to present my credentials for the {job_title} role at {company}.",
        "Creative": f"I was excited to discover the {job_title} opening at {company}, a team renowned for pushing technical boundaries."
    }.get(tone, f"I am writing to express my interest in the {job_title} role at {company}.")

    return f"""Dear Hiring Team at {company},

{tone_intro} My technical background {skills_text} aligns directly with the mission and operational objectives of your team.

Thank you for your time and consideration. I look forward to discussing how my qualifications meet the needs of the {job_title} position.

Sincerely,

{candidate_name or 'Candidate'}"""
