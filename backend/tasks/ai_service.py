
import json

from django.conf import settings
from google import genai


def generate_tasks_from_description(project_description):

    api_key = settings.GEMINI_API_KEY

    if not api_key:
        raise ValueError(
            "Gemini API key is missing. Check your root .env file."
        )

    client = genai.Client(api_key=api_key)

    prompt = f"""
    You are an expert project manager.

    Generate 5 practical development tasks based on this project description:

    {project_description}

    Return ONLY valid JSON in this exact format:

    {{
        "tasks": [
            {{
                "title": "Task title",
                "description": "Detailed task description",
                "priority": "HIGH",
                "suggested_days": 3
            }}
        ]
    }}

    Rules:
    1. Generate exactly 5 tasks.
    2. Each task must have a clear title.
    3. Each task must have a useful description.
    4. Priority must be LOW, MEDIUM, or HIGH.
    5. suggested_days must be an integer between 1 and 14.
    6. Tasks must be realistic and related to the project.
    7. Return JSON only, without Markdown code fences.
    """

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    response_text = response.text.strip()

    if response_text.startswith("```"):
        response_text = response_text.replace("```json", "")
        response_text = response_text.replace("```", "")
        response_text = response_text.strip()

    result = json.loads(response_text)

    if not isinstance(result, dict) or not isinstance(result.get('tasks'), list):
        raise ValueError("Gemini returned an invalid task format.")

    if len(result['tasks']) != 5:
        raise ValueError("Gemini did not generate exactly 5 tasks.")

    for task in result['tasks']:

        if not all(
            key in task
            for key in ['title', 'description', 'priority', 'suggested_days']
        ):
            raise ValueError("A generated task is missing required fields.")

        if task['priority'] not in ['LOW', 'MEDIUM', 'HIGH']:
            raise ValueError("Gemini returned an invalid priority.")

        if (
            not isinstance(task['suggested_days'], int)
            or not 1 <= task['suggested_days'] <= 14
        ):
            raise ValueError("Gemini returned an invalid suggested deadline.")

    return result['tasks']
