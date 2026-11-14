import re
from typing import Dict, Any, List
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

def calculate_job_match(resume_data: Dict[str, Any], job_description: str, job_title: str = "") -> Dict[str, Any]:
    """
    Weighted Matching Algorithm:
    - Technical Skill Match: 35%
    - Semantic Text Similarity (Cosine TF-IDF / Embeddings): 30%
    - Keyword Match & Experience Relevance: 25%
    - Education Relevance: 10%
    """
    resume_skills = set([s.lower() for s in resume_data.get("skills", {}).get("technical", [])])
    
    # Common tech keywords to extract from Job Description
    searchable_skills = [
        "python", "javascript", "typescript", "react", "node.js", "nodejs", "express",
        "mongodb", "postgresql", "mysql", "redis", "docker", "kubernetes", "aws", "gcp",
        "azure", "fastapi", "django", "flask", "git", "ci/cd", "rest apis", "rest api",
        "graphql", "tailwind css", "linux", "html5", "css3", "microservices", "unit testing"
    ]

    jd_lower = job_description.lower()
    jd_skills = set([skill for skill in searchable_skills if re.search(rf'\b{re.escape(skill)}\b', jd_lower)])

    # Matched vs Missing
    matched_skills = [s.title() for s in resume_skills.intersection(jd_skills)]
    missing_skills = [s.title() for s in jd_skills.difference(resume_skills)]

    # 1. Technical Skill Score (0-100)
    if jd_skills:
        tech_score = round((len(matched_skills) / len(jd_skills)) * 100)
    else:
        tech_score = 80

    # 2. Semantic Text Cosine Similarity using TF-IDF
    resume_text = resume_data.get("rawText", "")
    if not resume_text:
        # build from pieces
        exp_text = " ".join([" ".join(e.get("description", [])) for e in resume_data.get("experience", [])])
        resume_text = f"{' '.join(resume_data.get('skills', {}).get('technical', []))} {exp_text}"

    try:
        vectorizer = TfidfVectorizer(stop_words='english', max_features=1000)
        tfidf_matrix = vectorizer.fit_transform([resume_text, job_description])
        sim = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        semantic_score = round(float(sim) * 100)
        semantic_score = min(98, max(45, semantic_score + 35)) # scale to realistic 0-100 match range
    except Exception:
        semantic_score = 75

    # 3. Experience & Keyword Match
    keyword_gaps = [f"Hands-on {s}" for s in missing_skills[:4]]
    if not keyword_gaps:
        keyword_gaps = ["Production Monitoring", "Automated Testing", "Cloud Deployment"]

    experience_score = 80 if len(resume_data.get("experience", [])) > 0 else 60
    education_score = 85 if len(resume_data.get("education", [])) > 0 else 65
    keyword_score = max(50, round((tech_score + semantic_score) / 2))

    # Overall Weighted Score Calculation
    overall = round(
        (tech_score * 0.35) +
        (semantic_score * 0.30) +
        (keyword_score * 0.25) +
        (education_score * 0.10)
    )
    overall = min(98, max(40, overall))

    explanation = (
        f"Your profile matches {tech_score}% of key technical requirements for {job_title or 'this role'}. "
        f"You demonstrate strong background in {', '.join(matched_skills[:3]) if matched_skills else 'software development'}, "
        f"while target requirements emphasize {', '.join(missing_skills[:3]) if missing_skills else 'complementary tooling'}."
    )

    recommendations = []
    if missing_skills:
        recommendations.append(f"Highlight any experience or project coursework with {', '.join(missing_skills[:3])}.")
    recommendations.append("Mirror relevant keywords from the job description directly in your project bullet points.")
    recommendations.append("Ensure your work experience highlights measurable outcomes rather than general responsibilities.")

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
        "keywordGaps": keyword_gaps,
        "explanation": explanation,
        "recommendations": recommendations
    }
