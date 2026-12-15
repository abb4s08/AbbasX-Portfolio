# AbbasX Portfolio

Mohamed Abbas S's portfolio includes an animated knight intro, project case studies, events, and a FastAPI playground. The contact form sends messages directly to Formspree.

## Run locally

From the repository root with Python 3.12, run

    python -m pip install -r requirements.txt
    python -m uvicorn app:app --reload

Open http://127.0.0.1:8000/ for the portfolio and http://127.0.0.1:8000/docs for the API. Contact submissions go to the configured Formspree inbox even on localhost.

## Deploy on Vercel

Import the repository with the root directory set to the repository root and the FastAPI framework preset. Leave the build and output overrides unset. Vercel serves static assets from public/ and runs the Python application in app.py. See the [FastAPI deployment guide](https://vercel.com/docs/frameworks/backend/fastapi).

The canonical URL and social metadata in public/index.html use the existing portfolio domain. Update those URLs if you switch domains.

## Check the skill matcher

Run python -m unittest test_matcher. POST /api/predict expects a JSON object such as {"job_description":"Python, FastAPI, Git and Docker"}. The score measures coverage of recognized keywords. A job description without recognized terms returns a null score. The app does not persist job descriptions.
