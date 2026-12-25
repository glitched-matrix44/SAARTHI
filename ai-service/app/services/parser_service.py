import re
import io
import zipfile
import xml.etree.ElementTree as ET
from typing import Dict, Any, List


def extract_text_from_pdf(file_bytes: bytes, filename: str = "") -> str:
    """Extract raw text from PDF (PyMuPDF), DOCX (zip/XML), or plain text."""
    ext = (filename.rsplit(".", 1)[-1].lower() if "." in filename else "")

    if ext == "txt":
        return file_bytes.decode("utf-8", errors="ignore").strip()

    if ext == "docx" or file_bytes[:2] == b"PK":
        try:
            with zipfile.ZipFile(io.BytesIO(file_bytes)) as zf:
                if "word/document.xml" in zf.namelist():
                    xml_content = zf.read("word/document.xml")
                    root = ET.fromstring(xml_content)
                    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
                    paragraphs = []
                    for para in root.iterfind(".//w:p", ns):
                        texts = [t.text for t in para.iterfind(".//w:t", ns) if t.text]
                        if texts:
                            paragraphs.append("".join(texts))
                    return "\n".join(paragraphs).strip()
        except Exception:
            pass

    # PDF via PyMuPDF
    try:
        import fitz  # PyMuPDF
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        text = "\n".join(page.get_text() for page in doc)
        return text.strip()
    except Exception:
        return file_bytes.decode("utf-8", errors="ignore").strip()


def _match_skill(text: str, skill: str) -> bool:
    escaped = re.escape(skill)
    prefix = r"(?<![a-zA-Z0-9])" if skill[0].isalnum() else ""
    suffix = r"(?![a-zA-Z0-9])" if skill[-1].isalnum() else r"(?![a-zA-Z0-9+#])"
    return bool(re.search(f"{prefix}{escaped}{suffix}", text, re.IGNORECASE))


def parse_resume_sections(raw_text: str) -> Dict[str, Any]:
    """
    Parse extracted resume text into structured sections using only real content.
    No hardcoded fallback skills, institutions, companies, or projects.
    """
    text = (raw_text or "").strip()
    lines = [line.strip() for line in text.splitlines() if line.strip()]

    # 1. Contact Info
    email_match = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text)
    phone_match = re.search(r"(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\d{5}[-.\s]?\d{5})", text)
    linkedin_match = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[\w\-]+", text, re.IGNORECASE)
    github_match = re.search(r"(?:https?://)?(?:www\.)?github\.com/[\w\-]+", text, re.IGNORECASE)

    name = ""
    for line in lines[:5]:
        if 2 <= len(line) <= 50 and not re.search(r"@|http|linkedin|github|\d{4}", line, re.IGNORECASE):
            if not re.match(r"^(resume|curriculum vitae|cv)$", line, re.IGNORECASE):
                name = line
                break

    contact = {
        "name": name,
        "email": email_match.group(0) if email_match else "",
        "phone": phone_match.group(0).strip() if phone_match else "",
        "location": "",
        "linkedin": linkedin_match.group(0) if linkedin_match else "",
        "github": github_match.group(0) if github_match else "",
    }

    # 2. Extract Skills from actual resume text
    common_tech_skills = [
        "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "PHP", "Ruby",
        "Swift", "Kotlin", "Scala", "R", "MATLAB", "SQL", "Bash", "HTML5", "CSS3", "HTML", "CSS",
        "React", "Redux", "Vue", "Angular", "Next.js", "Svelte", "React Native", "Flutter",
        "Node.js", "Express", "NestJS", "FastAPI", "Django", "Flask", "Spring Boot", ".NET", "Laravel",
        "MongoDB", "PostgreSQL", "MySQL", "Redis", "SQLite", "DynamoDB", "Firebase", "Supabase",
        "Elasticsearch", "Prisma", "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Terraform",
        "Jenkins", "GitHub Actions", "Git", "REST APIs", "GraphQL", "gRPC", "Microservices",
        "Tailwind CSS", "Bootstrap", "Sass", "Linux", "CI/CD", "Nginx",
        "Machine Learning", "Deep Learning", "NLP", "TensorFlow", "PyTorch", "Scikit-learn",
        "Pandas", "NumPy", "OpenAI", "LangChain", "Spark", "Kafka", "Airflow", "Tableau", "Power BI",
        "Excel", "Figma", "Jest", "Pytest", "Selenium", "Cypress", "Playwright", "Jira", "Postman",
        "System Design", "Data Structures", "Algorithms", "OOP"
    ]
    seen_tech = set()
    detected_tech: List[str] = []
    for skill in common_tech_skills:
        low = skill.lower()
        canonical = "html" if low == "html5" else "css" if low == "css3" else low
        if canonical in seen_tech:
            continue
        if _match_skill(text, skill):
            seen_tech.add(canonical)
            detected_tech.append(skill)

    common_soft_skills = [
        "Communication", "Leadership", "Problem Solving", "Teamwork", "Agile", "Scrum",
        "Critical Thinking", "Time Management", "Adaptability", "Collaboration", "Mentoring",
        "Project Management", "Stakeholder Management", "Analytical Thinking"
    ]
    detected_soft = [s for s in common_soft_skills if _match_skill(text, s)]

    # 3. Section splitting
    section_patterns = {
        "summary": re.compile(r"^(professional\s+)?(summary|profile|objective|about(\s+me)?)\b", re.I),
        "experience": re.compile(r"^(work\s+|professional\s+|relevant\s+)?(experience|employment|work\s+history|internships?)\b", re.I),
        "education": re.compile(r"^(education|academic|qualifications)\b", re.I),
        "skills": re.compile(r"^(technical\s+|core\s+|key\s+)?(skills|competencies|technologies|tech\s+stack)\b", re.I),
        "projects": re.compile(r"^(academic\s+|personal\s+|key\s+|selected\s+|technical\s+)?projects\b", re.I),
        "certifications": re.compile(r"^(certifications?|certificates?|courses?|online\s+courses?|licenses?(\s*&\s*certifications?)?|training(\s*&\s*certifications?)?|professional\s+development)\b", re.I),
        "other": re.compile(r"^(awards?|honors?|achievements?|accomplishments?|scholarships?|recognition|extra[\s-]?curricular(\s+activities)?|co[\s-]?curricular(\s+activities)?|activities|positions?\s+of\s+responsibility|leadership(\s+roles?)?|volunteer(ing|\s+experience)?|community(\s+involvement)?|clubs?(\s*&\s*societies)?|hackathons?|competitions?|publications?|research(\s+papers?|\s+work)?|patents?|conferences?|talks?|languages?(\s+known)?|spoken\s+languages?|interests?|hobbies|personal\s+(details?|information|profile)|declaration|references?|additional\s+information|strengths?|misc(ellaneous)?)\b", re.I),
    }
    sections: Dict[str, List[str]] = {k: [] for k in section_patterns}
    current = None
    for line in lines:
        cleaned = re.sub(r"[:\-–—_]+$", "", line).strip()
        if 0 < len(cleaned) <= 50:
            matched = next((k for k, p in section_patterns.items() if p.match(cleaned)), None)
            if matched:
                current = matched
                continue
            if current == "certifications" and len(cleaned.split()) <= 5 and cleaned == cleaned.upper() and re.search(r"[A-Z]{3,}", cleaned) and not re.search(r"\d{4}", cleaned):
                current = "other"
                continue
        if current:
            sections[current].append(line)

    # 4. Education (only from real content)
    edu_regex = re.compile(r"\b(university|college|institute|school|bachelor|master|b\.?tech|m\.?tech|b\.?s\.?|m\.?s\.?|b\.?sc|m\.?sc|bca|mca|mba|ph\.?d|diploma|degree)\b", re.I)
    edu_source = sections["education"] if sections["education"] else [l for l in lines if edu_regex.search(l)]
    education = []
    for line in edu_source:
        if edu_regex.search(line):
            year_match = re.search(r"\b(19|20)\d{2}\b", line)
            education.append({
                "institution": line[:100],
                "degree": line[:80] if re.search(r"(bachelor|master|b\.?tech|m\.?tech|b\.?s\.?|m\.?s\.?|b\.?sc|m\.?sc|bca|mca|mba|ph\.?d|diploma)", line, re.I) else "",
                "year": year_match.group(0) if year_match else "",
                "gpa": ""
            })
            if len(education) >= 4:
                break

    # 5. Experience (only true reconstructed bullet points — filter headers, dates, titles, companies)
    bullet_marker_re = re.compile(r"^(?:[•●◦▪▫▸►‣⁃\-*+]|\d{1,2}[.)])\s+")
    date_range_re = re.compile(r"\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|(?:0?[1-9]|1[0-2])/\d{4}|(?:19|20)\d{2})\s*[-–—to]+\s*(present|current|expected|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|(?:0?[1-9]|1[0-2])/\d{4}|(?:19|20)\d{2})\b", re.I)
    contact_re = re.compile(r"(@[\w.\-]+\.\w+|linkedin\.com|github\.com|https?://|www\.)", re.I)
    degree_re = re.compile(r"\b(bachelor|master|b\.?tech|m\.?tech|b\.?s\.?|m\.?s\.?|b\.?e\.?|b\.?sc|m\.?sc|bca|mca|mba|ph\.?d|diploma|cgpa|gpa|university|college|institute)\b", re.I)

    def is_metadata_line(line: str) -> bool:
        t = line.strip()
        if not t or contact_re.search(t) or date_range_re.search(t):
            return True
        if "|" in t and len(t.split()) <= 16:
            return True
        if len(t) <= 40 and t == t.upper() and any(c.isalpha() for c in t):
            return True
        if degree_re.search(t) and not bullet_marker_re.match(t) and len(t.split()) <= 16:
            return True
        if re.match(r"^[A-Z][A-Za-z0-9&.,'() ]{1,45}\s*[–—\-|,]\s*[A-Z][A-Za-z\s,]{1,35}$", t):
            return True
        return False

    def extract_bullets(src_lines: List[str]) -> List[str]:
        out: List[str] = []
        seen_b = set()
        current = None
        has_marker = False

        def flush():
            nonlocal current, has_marker
            if not current:
                return
            cleaned = re.sub(r"\s+", " ", current).strip()
            wc = len(cleaned.split())
            if len(cleaned) >= 12 and ((has_marker and wc >= 3) or (not has_marker and wc >= 4)):
                if not contact_re.search(cleaned) and not date_range_re.search(cleaned):
                    low = cleaned.lower()
                    if low not in seen_b:
                        seen_b.add(low)
                        out.append(cleaned)
            current = None
            has_marker = False

        for raw in src_lines:
            l = raw.strip()
            if not l:
                flush()
                continue
            if bullet_marker_re.match(l):
                flush()
                current = bullet_marker_re.sub("", l).strip()
                has_marker = True
                continue
            if is_metadata_line(l):
                flush()
                continue
            if current and has_marker and not re.search(r"[.!?]$", current):
                if re.match(r"^[a-z(,;:]", l) or len(current) < 180:
                    current = f"{current} {l}"
                    continue
            flush()
        flush()
        return out

    experience = []
    if sections["experience"]:
        bullets = extract_bullets(sections["experience"])
        first_header = next((l for l in sections["experience"] if not bullet_marker_re.match(l) and len(l) <= 80), "")
        dur_match = date_range_re.search(" ".join(sections["experience"]))
        experience.append({
            "company": first_header,
            "role": "",
            "duration": dur_match.group(0) if dur_match else "",
            "description": bullets[:25]
        })

    # 6. Projects (strictly from sections.projects — separate from certifications)
    projects = []
    if sections["projects"]:
        proj_bullets = extract_bullets(sections["projects"])
        proj_text = " ".join(sections["projects"])
        link_match = re.search(r"(?:https?://)?(?:www\.)?github\.com/[\w.\-/]+|https?://\S+", proj_text, re.I)
        projects.append({
            "name": next((l for l in sections["projects"] if not bullet_marker_re.match(l) and len(l) <= 80), ""),
            "description": "\n".join(proj_bullets),
            "bullets": proj_bullets[:20],
            "technologies": [s for s in detected_tech if _match_skill(proj_text, s)],
            "link": link_match.group(0) if link_match else ""
        })

    certifications = sections["certifications"]
    skills_categorized = any(re.match(r"^[A-Za-z &/]{3,28}:\s+\S", l) for l in sections["skills"])
    detected_sections = [k for k, v in sections.items() if v]

    return {
        "contact": contact,
        "education": education,
        "skills": {
            "technical": detected_tech,
            "soft": detected_soft
        },
        "skillsCategorized": skills_categorized,
        "experience": experience,
        "projects": projects,
        "certifications": certifications,
        "detectedSections": detected_sections,
        "wordCount": len(text.split()),
        "rawText": text
    }
