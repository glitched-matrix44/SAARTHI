from app.services.matching_service import calculate_job_match

def test_calculate_job_match():
    resume_data = {
        "skills": {
            "technical": ["JavaScript", "React", "Node.js", "MongoDB", "Git"]
        },
        "experience": [
            {"company": "Tech Labs", "description": ["Built REST APIs with Node.js and React."]}
        ],
        "education": [{"institution": "State University"}],
        "rawText": "JavaScript React Node.js MongoDB Git full stack developer"
    }

    job_description = "We are seeking a Full Stack Developer skilled in React, Node.js, and Docker to build modern web solutions."

    result = calculate_job_match(resume_data, job_description, "Full Stack Developer")
    assert result["overallMatchScore"] > 0
    assert "React" in result["matchedSkills"]
    assert "Docker" in result["missingSkills"]
    assert len(result["recommendations"]) > 0
