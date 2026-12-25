import re
from typing import Dict, Any, List, Tuple


SKILL_CATALOG: List[Tuple[str, List[str], List[str]]] = [
    # (Display Label, regex patterns, coreFor domains)
    ("Python", ["python"], []),
    ("JavaScript", ["javascript", "js", "es6"], []),
    ("TypeScript", ["typescript", "ts"], []),
    ("Java", ["java"], []),
    ("C++", [r"c\+\+"], []),
    ("C#", ["c#", "csharp"], []),
    ("Go", ["golang", "go language"], []),
    ("Rust", ["rust"], []),
    ("SQL", ["sql", "structured query language"], []),
    ("HTML", ["html", "html5"], []),
    ("CSS", ["css", "css3"], []),
    # AI / ML
    ("Machine Learning", ["machine learning", "ml algorithms"], ["aiml"]),
    ("Deep Learning", ["deep learning", "neural networks", "cnn", "rnn", "transformers"], ["aiml"]),
    ("PyTorch", ["pytorch"], ["aiml"]),
    ("TensorFlow", ["tensorflow", "tf2"], ["aiml"]),
    ("Keras", ["keras"], ["aiml"]),
    ("Scikit-learn", ["scikit-learn", "sklearn", "scikit learn"], ["aiml"]),
    ("NLP", ["nlp", "natural language processing"], ["aiml"]),
    ("Generative AI", ["generative ai", "gen ai", "genai"], ["aiml"]),
    ("LLMs", ["llms", "llm", "large language models", "large language model"], ["aiml"]),
    ("RAG", ["rag", "retrieval-augmented generation", "retrieval augmented generation"], ["aiml"]),
    ("Hugging Face", ["hugging face", "huggingface"], ["aiml"]),
    ("LangChain", ["langchain"], ["aiml"]),
    ("OpenAI API", ["openai api", "openai"], []),
    ("Computer Vision", ["computer vision", "opencv", "yolo"], ["aiml"]),
    ("Pandas", ["pandas"], ["aiml", "data"]),
    ("NumPy", ["numpy"], ["aiml", "data"]),
    ("XGBoost", ["xgboost", "lightgbm", "catboost"], []),
    ("Model Deployment / MLOps", ["model deployment", "mlops", "mlflow", "model serving"], []),
    ("Vector Databases", ["vector database", "vector db", "pinecone", "faiss", "chroma", "chromadb", "weaviate"], []),
    ("Statistics", ["statistics", "statistical modeling", "a/b testing"], []),
    ("Data Pipelines / ETL", ["etl", "data pipelines", "data pipeline", "airflow", "dbt"], []),
    ("Apache Spark", ["apache spark", "pyspark", "spark"], []),
    ("Tableau", ["tableau"], []),
    ("Power BI", ["power bi", "powerbi"], []),
    # Frontend
    ("React", ["react", r"react\.js", "reactjs"], ["frontend"]),
    ("Next.js", [r"next\.js", "nextjs"], ["frontend"]),
    ("Vue", ["vue", r"vue\.js", "vuejs"], ["frontend"]),
    ("Angular", ["angular"], ["frontend"]),
    ("Redux", ["redux", "zustand"], []),
    ("Tailwind CSS", ["tailwind css", "tailwind", "tailwindcss"], []),
    ("Responsive Design", ["responsive design", "mobile-first"], []),
    ("Accessibility", ["accessibility", "wcag", "a11y"], []),
    ("Figma", ["figma"], []),
    # Backend & DB
    ("Node.js", [r"node\.js", "nodejs"], ["backend"]),
    ("Express.js", [r"express\.js", "expressjs", "express"], []),
    ("FastAPI", ["fastapi"], []),
    ("Django", ["django"], []),
    ("Flask", ["flask"], []),
    ("Spring Boot", ["spring boot"], []),
    ("REST APIs", ["rest apis", "rest api", "restful apis", "restful api"], []),
    ("GraphQL", ["graphql"], []),
    ("Microservices", ["microservices", "microservice"], []),
    ("PostgreSQL", ["postgresql", "postgres"], []),
    ("MySQL", ["mysql"], []),
    ("MongoDB", ["mongodb", "mongoose"], []),
    ("Redis", ["redis"], []),
    # Cloud / DevOps
    ("Cloud Platforms", ["cloud platforms", "cloud platform", "cloud infrastructure", "cloud services", "aws", "azure", "gcp", "google cloud"], []),
    ("AWS", ["aws", "amazon web services"], []),
    ("Azure", ["azure", "microsoft azure"], []),
    ("GCP", ["gcp", "google cloud platform", "google cloud"], []),
    ("Docker", ["docker", "containerization"], []),
    ("Kubernetes", ["kubernetes", "k8s"], []),
    ("CI/CD", ["ci/cd", "cicd", "github actions", "jenkins"], []),
    ("Linux", ["linux", "unix"], []),
    ("Git", ["git", "github", "gitlab"], []),
]

DOMAIN_SIGNALS = {
    "aiml": ["machine learning", "deep learning", "pytorch", "tensorflow", "scikit-learn", "nlp", "llm", "llms", "rag", "generative ai", "hugging face", "ai/ml", "aiml", "ml engineer", "ai engineer"],
    "frontend": ["frontend", "front-end", "react", "next.js", "vue", "angular", "tailwind", "css", "html", "ui developer", "figma", "responsive design"],
    "backend": ["backend", "back-end", "node.js", "express", "fastapi", "django", "flask", "spring boot", "microservices", "postgresql", "mongodb", "redis"],
    "data": ["data analyst", "data engineer", "etl", "airflow", "snowflake", "tableau", "power bi", "spark"],
}

DOMAIN_LABELS = {
    "aiml": "AI / ML Engineering",
    "frontend": "Frontend Development",
    "backend": "Backend Development",
    "data": "Data Engineering / Analytics",
    "general": "Software Engineering",
}

STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "have", "will", "your", "about",
    "into", "more", "than", "also", "such", "when", "where", "which", "their", "they",
    "been", "being", "were", "using", "used", "work", "working", "team", "role", "ability",
    "strong", "experience", "years", "year", "required", "preferred", "plus", "must",
    "should", "good", "skills", "skill", "knowledge", "understanding", "build", "building",
    "develop", "developing", "design", "create", "maintain", "support", "collaborate",
    "looking", "seeking", "responsibilities", "requirements", "qualifications", "company",
    "position", "job", "including", "degree", "computer", "science", "engineering", "software",
    "engineer", "developer"
}


def _match_pattern(text: str, pattern: str) -> bool:
    plain = pattern.replace("\\", "")
    prefix = r"(?<![a-zA-Z0-9])" if plain and plain[0].isalnum() else ""
    suffix = r"(?![a-zA-Z0-9])" if plain and plain[-1].isalnum() else r"(?![a-zA-Z0-9+#])"
    return bool(re.search(f"{prefix}{pattern}{suffix}", text, re.I))


def _entry_matches(patterns: List[str], text: str) -> bool:
    return any(_match_pattern(text, p) for p in patterns)


def _detect_domain(text: str) -> Tuple[str, Dict[str, int]]:
    low = text.lower()
    scores: Dict[str, int] = {}
    for dom, terms in DOMAIN_SIGNALS.items():
        scores[dom] = sum(1 for t in terms if _match_pattern(low, re.escape(t)))
    best = max(scores.items(), key=lambda kv: kv[1])
    return (best[0] if best[1] > 0 else "general"), scores


def _tokenize(text: str) -> set:
    return {t for t in re.findall(r"[a-z][a-z0-9+#.\-]{2,}", text.lower()) if t not in STOP_WORDS}


def calculate_job_match(resume_data: Dict[str, Any], job_description: str, job_title: str = "") -> Dict[str, Any]:
    """
    Strict 0-100 Resume-to-JD Matching Engine:
    - Technical Skills Match (50%): matched / total required JD skills
    - Semantic & Role Alignment Fit (30%): domain overlap + lexical similarity
    - Keyword & Experience Depth Alignment (20%): rewards skills proven inside Experience/Projects
    - Hard Cap: if < 30% of required JD skills match, overall score is capped at 25% max.
    """
    jd_text = f"{job_title or ''}\n{job_description or ''}".strip()

    skills_flat = " ".join((resume_data.get("skills") or {}).get("technical") or [])
    exp_chunks: List[str] = []
    for exp in (resume_data.get("experience") or []):
        desc = exp.get("description") or []
        if isinstance(desc, list):
            exp_chunks.extend(desc)
        elif isinstance(desc, str):
            exp_chunks.append(desc)
    for proj in (resume_data.get("projects") or []):
        if proj.get("bullets"):
            exp_chunks.extend(proj["bullets"])
        if isinstance(proj.get("description"), str):
            exp_chunks.append(proj["description"])
    work_text = " \n ".join(exp_chunks)
    full_resume = f"{resume_data.get('rawText') or ''}\n{skills_flat}\n{work_text}".strip()

    jd_entries = [e for e in SKILL_CATALOG if _entry_matches(e[1], jd_text)]
    has_specific_cloud = any(e[0] in ("AWS", "Azure", "GCP") for e in jd_entries)
    jd_entries = [e for e in jd_entries if not (e[0] == "Cloud Platforms" and has_specific_cloud)]

    matched = [e for e in jd_entries if _entry_matches(e[1], full_resume)]
    missing = [e for e in jd_entries if not _entry_matches(e[1], full_resume)]

    matched_skills = [e[0] for e in matched]
    missing_skills = [e[0] for e in missing]

    jd_dom, jd_scores = _detect_domain(jd_text)
    res_dom, _ = _detect_domain(full_resume)

    # 1. Technical Skills (50%)
    if jd_entries:
        tech_score = round((len(matched) / len(jd_entries)) * 100)
    else:
        jt, rt = _tokenize(jd_text), _tokenize(full_resume)
        tech_score = round((len(jt & rt) / len(jt)) * 100) if jt else 0

    core_jd = [e for e in jd_entries if jd_dom in e[2]]
    missing_core = [e for e in core_jd if e[0] not in matched_skills]
    core_ratio = (len(core_jd) - len(missing_core)) / len(core_jd) if core_jd else (len(matched) / len(jd_entries) if jd_entries else 0)

    # 2. Semantic & Role Fit (30%)
    jt, rt = _tokenize(jd_text), _tokenize(full_resume)
    lex_fit = (len(jt & rt) / len(jt)) * 100 if jt else 0
    domain_mismatch = jd_dom != "general" and res_dom != "general" and jd_dom != res_dom and jd_scores.get(res_dom, 0) <= 1

    semantic_score = round(lex_fit * 0.55 + tech_score * 0.45)
    if domain_mismatch:
        semantic_score = min(22, max(0, round(lex_fit * 0.5 + core_ratio * 20)))
    elif core_jd and core_ratio < 0.30:
        semantic_score = min(25, semantic_score)
    else:
        semantic_score = min(100, max(0, semantic_score))

    # 3. Keyword & Experience Depth (20%)
    proven = [e for e in matched if _entry_matches(e[1], work_text)]
    listed_only = [e for e in matched if not _entry_matches(e[1], work_text)]
    if jd_entries:
        weighted = len(proven) + len(listed_only) * 0.35
        keyword_score = min(100, round((weighted / len(jd_entries)) * 100))
        experience_score = min(100, round((len(proven) / len(jd_entries)) * 100))
    else:
        keyword_score = round(lex_fit)
        experience_score = round(lex_fit)

    education_score = 75 if (resume_data.get("education") or []) else 0

    overall = round(tech_score * 0.50 + semantic_score * 0.30 + keyword_score * 0.20)
    tech_ratio = (len(matched) / len(jd_entries)) if jd_entries else (tech_score / 100)
    if jd_entries and tech_ratio < 0.30:
        overall = min(overall, 25)
    overall = max(0, min(100, overall))

    role_display = (job_title or "").strip() or DOMAIN_LABELS.get(jd_dom, "this role")
    if not jd_entries:
        explanation = f"Evaluated against {role_display}: weighted compatibility is {overall}% based on text alignment."
    elif tech_ratio < 0.30:
        dom_note = f"Your resume reflects {DOMAIN_LABELS[res_dom]}, not {DOMAIN_LABELS[jd_dom]}. " if domain_mismatch else ""
        explanation = (
            f"Critical mismatch for {role_display}: {dom_note}"
            f"You matched {len(matched)} of {len(jd_entries)} required JD skills "
            f"({', '.join(matched_skills) if matched_skills else 'none'}) and are missing {len(missing)}, "
            f"including {', '.join(missing_skills[:6])}. Score is capped due to severe core-skill gaps."
        )
    elif tech_ratio < 0.65:
        explanation = (
            f"Partial match for {role_display}: your resume covers {len(matched)} of {len(jd_entries)} JD requirements ({tech_score}%), "
            f"with {len(proven)} proven in Experience/Projects. Missing {len(missing)}, notably {', '.join(missing_skills[:5])}."
        )
    else:
        explanation = (
            f"Strong match for {role_display}: {len(matched)} of {len(jd_entries)} JD requirements matched ({tech_score}%), "
            f"with {len(proven)} proven in Experience/Projects."
            + (f" Remaining gaps: {', '.join(missing_skills[:5])}." if missing_skills else "")
        )

    recommendations: List[str] = []
    if domain_mismatch:
        recommendations.append(
            f"Your resume targets {DOMAIN_LABELS[res_dom]}, while this JD targets {DOMAIN_LABELS[jd_dom]}. Reframe your projects or target aligned roles."
        )
    if missing_core:
        recommendations.append(
            f"Build hands-on projects demonstrating missing core {DOMAIN_LABELS[jd_dom]} requirements: {', '.join(e[0] for e in missing_core[:6])}."
        )
    elif missing_skills:
        recommendations.append(
            f"Add verifiable project or work evidence for missing JD requirements: {', '.join(missing_skills[:6])}."
        )
    if listed_only:
        recommendations.append(
            f"These matched skills lack Experience/Project proof: {', '.join(e[0] for e in listed_only[:5])}. Reference them inside quantified bullets."
        )
    if not recommendations:
        recommendations.append(f"All {len(jd_entries)} extracted JD skills are present. Quantify outcomes around {', '.join(matched_skills[:3])}.")

    return {
        "overallMatchScore": overall,
        "breakdown": {
            "technicalSkillScore": tech_score,
            "experienceRelevanceScore": experience_score,
            "educationScore": education_score,
            "keywordMatchScore": keyword_score,
            "semanticSimilarity": semantic_score
        },
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "keywordGaps": missing_skills[:8],
        "explanation": explanation,
        "recommendations": recommendations
    }
