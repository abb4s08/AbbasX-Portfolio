import re
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI(title="AbbasX Portfolio API", version="2.0")


@app.get("/api/about")
def about():
    return {
        "name": "Mohamed Abbas S",
        "alias": "AbbasX",
        "role": "Python Backend Developer",
        "goal": "AI Engineer",
        "location": "Chennai, India",
        "degree": "B.Tech in AI and Data Science",
        "college": "Rajalakshmi Engineering College",
        "cgpa": 8.82,
        "open_to_internships": True,
    }


@app.get("/api/skills")
def skills():
    return {
        "languages": ["Python", "SQL", "Java", "TypeScript", "JavaScript"],
        "machine_learning": ["pandas", "NumPy", "scikit-learn", "CatBoost", "XGBoost"],
        "web": ["FastAPI", "Spring Boot", "Node.js", "Express", "React", "Next.js"],
        "data_and_tools": ["PostgreSQL", "MySQL", "Supabase", "Firebase", "Git", "n8n"],
    }


@app.get("/api/projects")
def projects():
    items = [
        ("Steel Plant Energy Forecasting", "steel-energy-forecasting", ["Python", "CatBoost", "XGBoost"]),
        ("CanteenX", "CanteenX", ["Java", "Spring Boot", "MySQL"]),
        ("NoteVerse", "NoteVerse", ["Next.js", "Firebase", "Gemini"]),
        ("NyayaGraph", "NyayaGraph", ["TypeScript", "Express", "Supabase"]),
    ]
    return [{"name": name, "stack": stack, "repo": f"https://github.com/abb4s08/{slug}"}
            for name, slug, stack in items]


@app.get("/api/experience")
def experience():
    return [
        {"role": "Full Stack Developer Intern", "organization": "SWITCH Mobility", "since": "2026-12"},
        {"role": "AI Co-Lead", "organization": "Intellexa REC", "since": "2026-05"},
        {"role": "Google Student Ambassador", "organization": "Google Student Ambassadors, India",
         "from": "2026-11", "to": "2026-12"},
    ]


class JobDescription(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)
    job_description: str = Field(min_length=1, max_length=5000,
                                 examples=["Python, FastAPI, SQL, Git and Docker"])


# Count a technology once, even if the posting uses several spellings.
ALIASES = {
    "Python": r"python(?:\s?3(?:\.\d+)?)?", "FastAPI": r"fast[ -]?api",
    "JavaScript": r"javascript|js", "TypeScript": r"typescript|ts",
    "PostgreSQL": r"postgres(?:ql)?", "scikit-learn": r"scikit[ -]?learn|sklearn",
    "Node.js": r"node[ .-]?js", "Next.js": r"next[ .-]?js",
    "React": r"react(?:[ .-]?js)?", "Express": r"express(?:[ .-]?js)?",
    "Spring Boot": r"spring[ -]?boot", "AWS": r"aws|amazon web services",
    "Kubernetes": r"kubernetes|k8s", "GCP": r"gcp|google cloud(?: platform)?",
    "Vue.js": r"vue(?:[ .-]?js)?",
    "C++": r"c\+\+", "C#": r"c#", ".NET": r"\.net|dotnet",
}
OTHER = (
    "Docker", "AWS", "Kubernetes", "GCP", "Azure", "Redis", "MongoDB", "Django",
    "Flask", "GraphQL", "TensorFlow", "PyTorch", "Keras", "Spark",
    "Airflow", "Kafka", "Linux", "Terraform", "Jenkins", "CI/CD", "RabbitMQ",
    "SQLAlchemy", "SQLite", "Oracle", "Elasticsearch", "GitHub Actions", "Nginx",
    "Angular", "Vue.js", "HTML", "CSS", "Tailwind", "C++", "C#", ".NET", "Rust",
    "Golang", "Ruby", "PHP", "Swift", "Kotlin", "Power BI", "Tableau", "Excel",
    "Hugging Face", "LangChain", "Snowflake", "Pydantic", "pytest", "Pinecone",
)
PROFILE = [name for group in skills().values() for name in group]
# Match whole technology names so JavaScript and MySQL don't count as Java or SQL.
PATTERNS = {
    name: re.compile(r"(?<!\w)(?:" + ALIASES.get(name, re.escape(name)) + r")(?!\w)", re.I)
    for name in [*PROFILE, *OTHER]
}


# Broad requirements are supported by public skills, not inferred expertise
# in every tool in that category. Specific tools take precedence.
AREAS = {
    "Workflow automation": (r"workflow automation|automating workflows?|automated workflows?", ("n8n",)),
    "API development": (
        r"apis?|(?-i:REST)|restful|rest(?:ful)?[ -]?(?:apis?|services?|endpoints?)|"
        r"application programming interfaces?|web services?|api endpoints?|http endpoints?",
        ("FastAPI", "Express", "Spring Boot", "GraphQL", "Flask", "Django"),
    ),
    "Backend development": (
        r"back[ -]?end|server[ -]?side",
        ("Python", "Node.js", "FastAPI", "Express", "Spring Boot", "Flask", "Django"),
    ),
    "Databases": (
        r"data[ -]?bases?|dbms|rdbms|relational data[ -]?bases?|structured query language",
        ("SQL", "PostgreSQL", "MySQL", "Supabase", "Firebase", "MongoDB", "SQLite", "Oracle"),
    ),
    "Machine learning": (
        r"machine[ -]?learning|ml|predictive modell?ing|model training|energy forecasting",
        ("scikit-learn", "CatBoost", "XGBoost", "TensorFlow", "PyTorch", "Keras"),
    ),
    "Data analysis": (
        r"data (?:analysis|analytics|cleaning|preprocessing|manipulation)",
        ("pandas", "NumPy", "Power BI", "Tableau", "Excel"),
    ),
    "Version control": (r"(?:version|source)[ -]?control|distributed vcs", ("Git",)),
    "Frontend development": (
        r"front[ -]?end|client[ -]?side",
        ("React", "Next.js", "Angular", "Vue.js"),
    ),
}
AREA_PATTERNS = {name: re.compile(r"\b(?:" + phrase + r")\b", re.I)
                 for name, (phrase, _) in AREAS.items()}


@app.post("/api/predict")
def predict(job: JobDescription):
    """Compare named tools and recognized skill areas with the portfolio."""
    text = job.job_description
    found = []
    # Consume multiword aliases before looking for shorter names such as JS or API.
    for name in sorted(PATTERNS, key=lambda key: key in ("JavaScript", "TypeScript")):
        text, hits = PATTERNS[name].subn(" ", text)
        if hits:
            found.append(name)
    matched = [name for name in PROFILE if name in found]
    unlisted = [name for name in found if name not in PROFILE]
    evidence = {}
    for area, pattern in AREA_PATTERNS.items():
        tools = AREAS[area][1]
        if pattern.search(text) and not any(tool in found for tool in tools):
            evidence[area] = [tool for tool in tools if tool in PROFILE]
            matched.append(area)
            found.append(area)
    return {
        "match_score": round(100 * len(matched) / len(found)) if found else None,
        "recognized_count": len(found),
        "matched_skills": matched,
        "not_listed": unlisted,
        "related_skills": evidence,
    }


# Vercel serves public assets directly. Mount them for local Uvicorn runs.
public = Path(__file__).resolve().parent / "public"
if public.is_dir():
    app.mount("/", StaticFiles(directory=public, html=True))
