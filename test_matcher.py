import unittest
from app import JobDescription, predict


class MatcherTest(unittest.TestCase):
    def test_coverage(self):
        cases = [
            ("Workflow automation with n8n and N8N", 100, 1),
            ("Automating workflows and Docker", 50, 2),
            ("who having knowledge in api", 100, 1),
            ("REST APIs, API, application programming interface and Docker", 50, 2),
            ("API, RESTful endpoints, Fast API, FastAPI, Docker", 50, 2),
            ("API, GraphQL", 0, 1),
            ("backend developer with knowledge of databases, ML and version control", 100, 4),
            ("Python and FastAPI, SQL, Git and Docker", 80, 5),
            ("React JS, Node.js, JavaScript, MySQL", 100, 4),
            ("work with the rest of the team in rapid iterations", None, 0),
        ]
        for description, score, count in cases:
            with self.subTest(description=description):
                result = predict(JobDescription(job_description=description))
                self.assertEqual((result["match_score"], result["recognized_count"]), (score, count))
