import os
import requests
import chromadb

from pathlib import Path
from dotenv import load_dotenv

# --------------------------------
# 1. Project configuration
# --------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

OLLAMA_BASE_URL = os.getenv(
    "OLLAMA_BASE_URL",
    "http://localhost:11434"
)

EMBEDDING_MODEL = os.getenv(
    "EMBEDDING_MODEL",
    "nomic-embed-text:latest"
)

# --------------------------------
# 2. ChromaDB configuration
# --------------------------------

CHROMA_PATH = BASE_DIR / "chroma_db"

client = chromadb.PersistentClient(
    path=str(CHROMA_PATH)
)

collection = client.get_or_create_collection(
    name="pdf_documents",
    metadata={"hnsw:space": "cosine"}
)


# --------------------------------
# 3. Generate embeddings
# --------------------------------

def generate_embedding(text: str):

    url = f"{OLLAMA_BASE_URL}/api/embed"

    payload = {
        "model": EMBEDDING_MODEL,
        "input": text
    }

    try:
        response = requests.post(
            url,
            json=payload,
            timeout=120
        )

        response.raise_for_status()

        result = response.json()

        return result["embeddings"][0]

    except requests.RequestException as error:
        raise RuntimeError(
            f"Ollama embedding API error: {error}"
        )

    except (KeyError, IndexError) as error:
        raise RuntimeError(
            f"Invalid embedding API response: {error}"
        )


# --------------------------------
# 4. Store PDF chunks in ChromaDB
# --------------------------------

def store_embeddings(
    chunks,
    doc_id,
    filename,
    session_id=None
):

    if not chunks:
        raise ValueError("No text chunks provided")

    # Backward compatibility:
    # If no session ID is supplied, use the document ID.
    if session_id is None:
        session_id = doc_id

    ids = []
    embeddings = []
    metadatas = []

    for index, chunk in enumerate(chunks):

        chunk_id = f"{doc_id}_{index}"

        vector = generate_embedding(
            "search_document: " + chunk
        )

        ids.append(chunk_id)
        embeddings.append(vector)

        metadatas.append({
            "doc_id": doc_id,
            "session_id": session_id,
            "filename": filename,
            "chunk_index": index
        })

    collection.add(
        ids=ids,
        documents=chunks,
        embeddings=embeddings,
        metadatas=metadatas
    )

    return len(ids)


# --------------------------------
# 5. Legacy single-PDF search
# --------------------------------
# Keep this temporarily so the existing
# chat router continues working.

def search_embeddings(question, doc_id, top_k=3):

    existing = collection.get(
        where={"doc_id": doc_id},
        include=[]
    )

    total_chunks = len(existing["ids"])

    if total_chunks == 0:
        return []

    question_vector = generate_embedding(
        "search_query: " + question
    )

    results = collection.query(
        query_embeddings=[question_vector],
        n_results=min(top_k, total_chunks),
        where={"doc_id": doc_id}
    )

    return results["documents"][0]
