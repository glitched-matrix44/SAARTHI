import re
from typing import Dict, Any, List


STRONG_VERBS = {
    "architected", "built", "created", "delivered", "designed", "developed",
    "drove", "engineered", "established", "executed", "implemented", "improved",
    "increased", "launched", "led", "migrated", "optimized", "orchestrated",
    "reduced", "refactored", "resolved", "scaled", "shipped", "spearheaded",
    "streamlined", "automated", "analyzed", "deployed", "integrated", "accelerated",
    "achieved", "authored", "configured", "coordinated", "managed", "mentored",
    "tested", "transformed", "upgraded", "validated"
}

WEAK_VERBS = [
    "helped", "assisted", "worked on", "handled", "responsible for",
    "participated in", "tasked with", "involved in", "did", "dealt with", "supported"
]

KNOWN_ISSUERS = [
    "Coursera", "NPTEL", "SWAYAM", "AWS", "Amazon", "Microsoft", "Azure", "Google",
    "Udemy", "edX", "LinkedIn Learning", "IBM", "Meta", "Oracle", "Cisco", "Red Hat",
    "HackerRank", "LeetCode", "freeCodeCamp", "Udacity", "Pluralsight", "DataCamp",
    "Kaggle", "Stanford", "MIT", "Harvard", "IIT", "Infosys", "TCS", "NVIDIA"
]

SKILL_CATEGORIES = {
    "languages": {"javascript", "typescript", "python", "java", "c++", "c#", "go", "rust", "ruby", "php", "swift", "kotlin", "scala", "r", "sql", "bash", "html", "css"},
    "frameworks": {"react", "next.js", "vue", "angular", "svelte", "redux", "tailwind css", "node.js", "express", "nestjs", "django", "flask", "fastapi", "spring boot", "pytorch", "tensorflow", "scikit-learn", "langchain"},
    "databases": {"mongodb", "postgresql", "mysql", "sqlite", "oracle", "redis", "elasticsearch", "dynamodb", "firebase", "supabase", "snowflake", "bigquery"},
    "cloud_tools": {"aws", "azure", "gcp", "docker", "kubernetes", "terraform", "jenkins", "github actions", "ci/cd", "git", "linux", "nginx", "grafana", "prometheus", "jira", "postman", "figma", "airflow", "kafka", "spark"},
}


def _rewrite_bullet_contextually(bullet: str, weak_phrase: str | None, tech_skills: List[str]) -> str:
    """Produce a concise, bullet-specific rewrite with zero boilerplate suffixes or placeholders."""
    cleaned = re.sub(r"^(?:[•●◦▪▫▸►‣⁃\-*+]|\d{1,2}[.)])\s+", "", bullet).strip().rstrip(".")
    lower = cleaned.lower()

    body = cleaned
    if weak_phrase:
        body = re.sub(rf"^{re.escape(weak_phrase)}\s+(?:in|with|on|for|to)?\s*", "", body, flags=re.I).strip()
        if body == cleaned:
            body = re.sub(rf"\b{re.escape(weak_phrase)}\b\s*", "", body, flags=re.I).strip()
    body = re.sub(r"^(the|a|an)\s+", "", body, flags=re.I).strip()

    if re.search(r"\b(test|qa|debug|bug|issue|defect|regression)\b", lower):
        verb = "Resolved defects and verified stability across"
    elif re.search(r"\b(api|endpoint|backend|server|service|microservice|database|sql)\b", lower):
        verb = "Co-engineered" if weak_phrase in ("helped", "assisted") else "Architected and implemented"
    elif re.search(r"\b(ui|ux|frontend|page|component|interface|css|layout|dashboard|responsive)\b", lower):
        verb = "Contributed to developing" if weak_phrase in ("helped", "assisted") else "Designed and implemented"
    elif re.search(r"\b(ml|model|train|predict|nlp|llm|rag|embedding|pipeline|etl|analytics|tableau|power bi)\b", lower):
        verb = "Collaborated on training and evaluating" if weak_phrase in ("helped", "assisted") else "Developed and evaluated"
    elif re.search(r"\b(deploy|docker|kubernetes|ci/cd|cloud|aws|azure|gcp|automate)\b", lower):
        verb = "Automated and deployed"
    elif weak_phrase == "responsible for":
        verb = "Owned"
    elif weak_phrase == "handled":
        verb = "Managed"
    elif weak_phrase in ("participated in", "involved in"):
        verb = "Contributed to"
    else:
        verb = "Delivered"

    if body and body[0].isupper() and len(body) > 1 and body[1].islower():
        if not any(body.startswith(s) for s in tech_skills):
            body = body[0].lower() + body[1:]

    return f"{verb} {body}.".strip()


def _audit_certifications(cert_lines: List[str]) -> List[Dict[str, Any]]:
    date_re = re.compile(r"\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|(?:0?[1-9]|1[0-2])/\d{4}|(?:19|20)\d{2})\b", re.I)
    score_re = re.compile(r"\b(\d{1,3}(?:\.\d+)?%\s*(?:score|marks|percentile)?|score\s*[:\-]?\s*\d{1,3}(?:\.\d+)?(?:\s*/\s*\d{2,3})?|grade\s*[:\-]?\s*[A-F][+-]?|cgpa\s*[:\-]?\s*\d(?:\.\d+)?|top\s+\d+%|elite(?:\s*\+\s*(?:gold|silver))?|distinction|honors?|merit|gold\s+medal|silver\s+medal)\b", re.I)
    link_re = re.compile(r"(https?://\S+|www\.\S+|credential\s*(?:id|#|no\.?)[:\s]*[\w\-]+|cert(?:ificate)?\s*(?:id|#|no\.?)[:\s]*[\w\-]+|verify[\w./\-]*)", re.I)

    out = []
    seen = set()
    for raw in cert_lines:
        cleaned = re.sub(r"^(?:[•●◦▪▫▸►‣⁃\-*+]|\d{1,2}[.)])\s+", "", raw).strip()
        if len(cleaned) < 4 or len(cleaned.split()) > 28 or cleaned.lower() in seen:
            continue
        seen.add(cleaned.lower())
        issuer = next((iss for iss in KNOWN_ISSUERS if re.search(rf"\b{re.escape(iss)}\b", cleaned, re.I)), "")
        date_m = date_re.search(cleaned)
        score_m = score_re.search(cleaned)
        link_m = link_re.search(cleaned)
        title = link_re.sub("", cleaned).rstrip(" |-–—").strip()[:100]

        missing = []
        parts = []
        if not issuer:
            missing.append("Issuing Organization / Platform")
            parts.append("issuing organization (e.g., Coursera, NPTEL, AWS, Microsoft)")
        if not date_m:
            missing.append("Completion Date")
            parts.append("completion date (Month & Year)")
        if not score_m:
            missing.append("Score / Grade")
            parts.append("score/grade or percentile")
        if not link_m:
            missing.append("Verification Link / Credential ID")
            parts.append("credential verification link or ID")

        suggestion = (
            f"Add {', '.join(parts)} for \"{title}\"."
            if parts
            else f"\"{title}\" includes complete, verifiable credential details."
        )
        out.append({
            "title": title,
            "hasIssuer": bool(issuer),
            "issuer": issuer,
            "hasDate": bool(date_m),
            "date": date_m.group(0) if date_m else "",
            "hasScore": bool(score_m),
            "score": score_m.group(0) if score_m else "",
            "hasLink": bool(link_m),
            "link": link_m.group(0) if link_m else "",
            "missing": missing,
            "suggestion": suggestion,
        })
        if len(out) >= 12:
            break
    return out


def analyze_resume_quality(parsed_data: Dict[str, Any], raw_text: str = "") -> Dict[str, Any]:
    """
    Strict 0-100 resume audit rubric.
    Weak bullets run strictly on Experience & Projects; Certifications are audited separately.
    """
    text = (raw_text or parsed_data.get("rawText") or "").strip()
    word_count = len(text.split()) if text else 0

    skills = parsed_data.get("skills", {}).get("technical", []) or []
    soft_skills = parsed_data.get("skills", {}).get("soft", []) or []
    experience = parsed_data.get("experience", []) or []
    education = parsed_data.get("education", []) or []
    projects = parsed_data.get("projects", []) or []
    certifications = parsed_data.get("certifications", []) or []
    contact = parsed_data.get("contact", {}) or {}
    detected_sections = parsed_data.get("detectedSections", []) or []
    skills_categorized = bool(parsed_data.get("skillsCategorized"))

    missing: List[str] = []
    if not contact.get("email"):
        missing.append("Contact Email")
    if not contact.get("phone"):
        missing.append("Phone Number")
    if not contact.get("linkedin"):
        missing.append("LinkedIn Profile")
    if not contact.get("github"):
        missing.append("GitHub / Portfolio URL")
    if not education:
        missing.append("Education")
    if not skills and not soft_skills:
        missing.append("Skills")
    if not experience and not projects:
        missing.append("Experience / Projects")

    # Contact Info (0-100)
    contact_score = 0
    if contact.get("name") and contact.get("email"):
        contact_score += 20
    elif contact.get("email"):
        contact_score += 12
    if contact.get("phone"):
        contact_score += 15
    if contact.get("location"):
        contact_score += 10
    if contact.get("linkedin"):
        contact_score += 25
    if contact.get("github"):
        contact_score += 30
    contact_score = min(100, contact_score)

    # Education (0-100)
    education_score = 0
    if education:
        if any(e.get("degree") for e in education):
            education_score += 25
        if any(e.get("institution") for e in education):
            education_score += 25
        if any(e.get("year") for e in education):
            education_score += 25
        if any(e.get("gpa") for e in education):
            education_score += 25

    # Skills (0-100)
    tech_count = len(skills)
    tech_low = {s.lower() for s in skills}
    cat_hits = sum(1 for c in SKILL_CATEGORIES.values() if tech_low & c)
    if tech_count == 0:
        skills_score = 0
    elif tech_count < 8:
        skills_score = min(34, tech_count * 4)
    else:
        depth = min(50, round((tech_count / 18) * 50))
        diversity = min(25, cat_hits * 6 + (1 if cat_hits == 4 else 0))
        bonus = 18 if skills_categorized else 0
        soft_b = min(7, len(soft_skills) * 2)
        skills_score = depth + diversity + bonus + soft_b - (0 if skills_categorized else 10)
        skills_score = max(0, min(100, skills_score))

    # Experience & Projects bullets ONLY
    exp_bullets = [d for e in experience for d in (e.get("description") or [])]
    proj_bullets = []
    for p in projects:
        if p.get("bullets"):
            proj_bullets.extend(p["bullets"])
        elif p.get("description"):
            proj_bullets.extend([s.strip() for s in p["description"].splitlines() if s.strip()])
    all_work_bullets = [b for b in (exp_bullets + proj_bullets) if len(b.split()) >= 4]

    quantified = [
        b for b in all_work_bullets
        if re.search(r"\b\d+(?:\.\d+)?%|\$\d+|\b\d+\s*(?:x|\+|users|clients|requests|ms|sec|hours|days|weeks|months|team|engineers|projects|features|customers|gb|tb|mb|k\b|records|rows|endpoints|models)", b, re.I)
    ]
    strong = [
        b for b in all_work_bullets
        if re.sub(r"[^a-z]", "", (b.split()[0] if b.split() else "").lower()) in STRONG_VERBS
    ]

    weak_bullets = []
    seen = set()
    for desc in all_work_bullets:
        if len(weak_bullets) >= 6 or desc.lower() in seen:
            continue
        desc_lower = desc.lower()
        found_wv = next((wv for wv in WEAK_VERBS if desc_lower.startswith(f"{wv} ") or f" {wv} " in desc_lower), None)
        first_w = re.sub(r"[^a-z]", "", (desc.split()[0] if desc.split() else "").lower())
        if found_wv:
            seen.add(desc.lower())
            weak_bullets.append({
                "original": desc,
                "critique": f"Uses passive phrasing '{found_wv}'. Lead with clear ownership and a specific action verb.",
                "suggestion": _rewrite_bullet_contextually(desc, found_wv, skills)
            })
        elif first_w not in STRONG_VERBS and not re.search(r"\d", desc) and len(desc.split()) <= 8:
            seen.add(desc.lower())
            weak_bullets.append({
                "original": desc,
                "critique": "Bullet lacks a strong action verb and measurable outcome.",
                "suggestion": _rewrite_bullet_contextually(desc, None, skills)
            })

    # Experience & Projects Score (0-100)
    if all_work_bullets:
        vol = min(25, len(all_work_bullets) * 4)
        s_pts = round((len(strong) / len(all_work_bullets)) * 25)
        m_pts = round((len(quantified) / len(all_work_bullets)) * 30)
        d_pts = 10 if any(e.get("duration") for e in experience) else 0
        l_pts = 10 if any(p.get("link") for p in projects) else 0
        penalty = min(25, len(weak_bullets) * 6)
        experience_score = max(0, min(100, vol + s_pts + m_pts + d_pts + l_pts - penalty))
    elif experience or projects:
        experience_score = 10
    else:
        experience_score = 0

    # Formatting & ATS Structure (0-100)
    if word_count == 0:
        formatting_score = 0
    else:
        std_hits = sum(1 for s in ("experience", "projects", "education", "skills") if s in detected_sections)
        formatting_score = std_hits * 10
        if 250 <= word_count <= 1100:
            formatting_score += 30
        elif 150 <= word_count < 250 or 1100 < word_count <= 1400:
            formatting_score += 15
        else:
            formatting_score += 5
        long_bullets = sum(1 for b in all_work_bullets if len(b) > 280)
        formatting_score += max(0, 20 - long_bullets * 6)
        has_date = bool(re.search(r"\b(19|20)\d{2}\s*[-–—to]+\s*(present|current|(19|20)\d{2})\b", text, re.I))
        if has_date:
            formatting_score += 10
        formatting_score = max(0, min(100, formatting_score))

    overall = (
        0
        if word_count == 0
        else round(
            experience_score * 0.35
            + skills_score * 0.25
            + formatting_score * 0.15
            + education_score * 0.15
            + contact_score * 0.10
        )
    )
    if experience_score < 25:
        overall = min(overall, 40)

    sec_cov = sum(1 for s in ("experience", "projects", "education", "skills") if s in detected_sections) / 4
    parsability = (
        (0.25 if contact.get("email") else 0)
        + (0.2 if contact.get("phone") else 0)
        + (0.2 if contact.get("linkedin") else 0)
        + (0.15 if contact.get("github") else 0)
        + (0.2 if re.search(r"\b(19|20)\d{2}\b", text) else 0)
    )
    ats_score = (
        0
        if word_count == 0
        else round(sec_cov * 30 + (skills_score / 100) * 25 + parsability * 25 + (formatting_score / 100) * 20)
    )

    certifications_audit = _audit_certifications(certifications)

    recommendations = []
    if not contact.get("linkedin"):
        recommendations.append("Add a clickable LinkedIn profile URL to your contact header.")
    if not contact.get("github"):
        recommendations.append("Add a clickable GitHub or portfolio URL for technical verification.")
    if tech_count < 8:
        recommendations.append(f"Only {tech_count} technical skill(s) detected (capped below 35%). Expand your categorized Skills section.")
    if not all_work_bullets:
        recommendations.append("Add concrete internships, work experience, or technical projects with quantified bullet points.")
    elif not quantified:
        recommendations.append("Add measurable metrics (%, latency, users, accuracy) to your Experience/Project bullets.")
    if weak_bullets:
        recommendations.append(f"Strengthen {len(weak_bullets)} flagged Experience/Project bullet(s).")
    if any(c["missing"] for c in certifications_audit):
        recommendations.append("Add missing issuer, date, score/grade, or verification link to your certifications.")

    return {
        "overallScore": overall,
        "atsScore": ats_score,
        "sectionScores": {
            "contact": contact_score,
            "education": education_score,
            "skills": skills_score,
            "experience": experience_score,
            "formatting": formatting_score
        },
        "missingSections": missing,
        "weakBulletPoints": weak_bullets,
        "certificationsAudit": certifications_audit,
        "detectedSkills": skills,
        "detectedSoftSkills": soft_skills,
        "recommendations": recommendations
    }
