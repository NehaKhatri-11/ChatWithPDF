import os
import time
import json
import requests

from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

OLLAMA_BASE_URL = os.getenv(
    "OLLAMA_BASE_URL",
    "http://localhost:11434"
)

LLM_MODEL = os.getenv(
    "LLM_MODEL",
    "qwen3.5:2b"
)


def generate_answer(question, context):

    url = f"{OLLAMA_BASE_URL}/api/chat"

    # Prepare prompt
    prompt = f"""
You are a concise PDF question-answering assistant.

Use only the information in the PDF context to answer.

Instructions:
- Give direct answers in simple language.
- Do not explain your internal reasoning.
- Do not repeat the question.
- Avoid unnecessary details.
- If the answer is unavailable, say:
  "I could not find this information in the PDF."

PDF Context:
{context}

Question:
{question}

Answer:
"""

    # Ollama request payload
    payload = {
        "model": LLM_MODEL,
        "messages": [
            {
                "role": "user",
                "content": prompt
            }
        ],
        "stream": True,
        "think": False,
        "keep_alive": "10m",
        "options": {
            "num_predict": 200,
            "temperature": 0.5
        }
    }

    start_time = time.time()
    first_token = True

    try:

        with requests.post(
            url,
            json=payload,
            stream=True,
            timeout=(30, 300)
        ) as response:

            response.raise_for_status()

            for line in response.iter_lines():

                if not line:
                    continue

                # Parse streaming JSON response
                data = json.loads(line)

                if "error" in data:
                    raise RuntimeError(data["error"])

                # Extract generated text
                content = data.get(
                    "message", {}
                ).get("content", "")

                if content:

                    # Measure time until first generated content
                    if first_token:

                        elapsed_time = time.time() - start_time

                        print(
                            f"\nFirst response time: {elapsed_time:.2f} seconds",
                            flush=True
                        )

                        first_token = False

                    # Send generated text to caller
                    yield content

    except requests.Timeout:
        raise RuntimeError(
            "Ollama request timed out. Please try again."
        )

    except requests.RequestException as error:
        raise RuntimeError(
            f"Ollama chat API error: {error}"
        )

    except json.JSONDecodeError as error:
        raise RuntimeError(
            f"Invalid JSON received from Ollama: {error}"
        )
