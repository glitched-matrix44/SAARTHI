from app.services.parser_service import parse_resume_sections

def test_parse_resume_sections():
    sample_text = """John Doe
    john.doe@example.com | +1 555-0199 | linkedin.com/in/johndoe | github.com/johndoe
    
    Education:
    State University, Bachelor of Science in Computer Science, 2023
    
    Skills:
    JavaScript, React, Node.js, Python, MongoDB, Docker, Git
    
    Experience:
    Software Engineer at Tech Labs
    - Developed full-stack web applications with high performance.
    """
    parsed = parse_resume_sections(sample_text)
    assert parsed["contact"]["name"] == "John Doe"
    assert parsed["contact"]["email"] == "john.doe@example.com"
    assert "React" in parsed["skills"]["technical"]
    assert "Python" in parsed["skills"]["technical"]
    assert len(parsed["education"]) > 0
