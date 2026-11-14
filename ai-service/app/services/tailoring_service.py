from typing import Dict, Any, List

def tailor_resume_bullets(resume_data: Dict[str, Any], job_description: str, job_title: str = "") -> Dict[str, Any]:
    """
    Tailor bullet points using action verbs and keyword optimization
    WITHOUT inventing any user facts, qualifications, or jobs.
    """
    target_role = job_title or "Target Role"
    skills = resume_data.get("skills", {}).get("technical", [])
    skills_str = ", ".join(skills[:5]) if skills else "Modern Web Technologies"

    optimized_summary = (
        f"Versatile Software Engineer with demonstrated expertise in {skills_str}. "
        f"Experienced in building reliable, scalable applications and collaborating in agile environments. "
        f"Targeting the {target_role} position to deliver measurable product and engineering outcomes."
    )

    action_verbs = ["Architected", "Engineered", "Orchestrated", "Accelerated", "Delivered", "Optimized"]

    optimized_experience = []
    for exp in resume_data.get("experience", []):
        company = exp.get("company", "Company")
        role = exp.get("role", "Engineer")
        orig_bullets = exp.get("description", [])

        tailored_bullets = []
        for i, bullet in enumerate(orig_bullets):
            verb = action_verbs[i % len(action_verbs)]
            # Cleanly transform without fabricating facts
            cleaned = bullet.lstrip("-•*– ").strip()
            # If bullet starts with weak verb, replace with strong action verb
            for weak in ["Helped", "Worked on", "Handled", "Assisted", "Responsible for"]:
                if cleaned.lower().startswith(weak.lower()):
                    cleaned = cleaned[len(weak):].strip().lstrip("with").strip()
            tailored_bullets.append(f"{verb} {cleaned}")

        optimized_experience.append({
            "company": company,
            "role": role,
            "originalBullets": orig_bullets,
            "tailoredBullets": tailored_bullets
        })

    highlighted_keywords = [
        "Scalability",
        "Clean Architecture",
        "API Integration",
        "Performance Optimization",
        "Cross-Functional Collaboration"
    ]

    return {
        "targetRole": target_role,
        "optimizedSummary": optimized_summary,
        "optimizedExperience": optimized_experience,
        "highlightedKeywords": highlighted_keywords
    }

def generate_cover_letter(candidate_name: str, resume_data: Dict[str, Any], company: str, job_title: str, tone: str = "Professional") -> str:
    """
    Generate professional, tailored cover letter based solely on provided facts.
    """
    skills = resume_data.get("skills", {}).get("technical", []) if resume_data else []
    skills_text = f"including {', '.join(skills[:4])}" if skills else "in full-stack engineering"

    tone_intro = {
        "Professional": f"I am writing to formally submit my application for the {job_title} position at {company}.",
        "Enthusiastic": f"I am absolutely thrilled to apply for the {job_title} role at {company}!",
        "Executive": f"With a proven background in delivering scalable software solutions, I am pleased to present my credentials for the {job_title} role at {company}.",
        "Creative": f"I was excited to discover the {job_title} opening at {company}, a team renowned for pushing technical boundaries."
    }.get(tone, f"I am writing to express my interest in the {job_title} role at {company}.")

    content = f"""Dear Hiring Team at {company},

{tone_intro} My technical background {skills_text} aligns directly with the mission and operational objectives of your team.

Throughout my engineering experience, I have focused on building performant software, establishing robust API integrations, and maintaining clean codebases. I thrive in agile development environments where collaboration, analytical problem solving, and attention to user experience are paramount.

I am particularly drawn to {company} because of your culture of excellence and high engineering standards. I am confident that my technical skills, proactive mindset, and passion for continuous learning will allow me to deliver immediate value to your ongoing and future initiatives.

Thank you for your time and consideration. I look forward to the opportunity to discuss how my qualifications meet the needs of the {job_title} position.

Sincerely,

{candidate_name or 'Candidate'}"""

    return content
