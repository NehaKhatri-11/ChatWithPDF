
import json

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from services.retrieval_service import retrieve_chunks
from services.llm_service import generate_answer


router = APIRouter(
    prefix="/chat",
    tags=["PDF Chat"]
)


class ChatRequest(BaseModel):
    question: str
    session_id: str


@router.post("/")
def chat_with_pdf(request: ChatRequest):

    question = request.question.strip()
    session_id = request.session_id.strip()

    # Validate question
    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    # Validate session ID
    if not session_id:
        raise HTTPException(
            status_code=400,
            detail="Session ID is required"
        )

    # Step 1: Retrieve relevant chunks from all PDFs
    try:
        relevant_chunks = retrieve_chunks(
            question,
            session_id,
            top_k=5
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Document search failed: {str(error)}"
        )

    if not relevant_chunks:
        raise HTTPException(
            status_code=404,
            detail="No relevant content found in these PDFs"
        )

    # Step 2: Prepare context with PDF filenames
    context_parts = []

    for chunk in relevant_chunks:
        context_parts.append(
            f"Source PDF: {chunk['filename']}\n"
            f"Content: {chunk['text']}"
        )

    context = "\n\n".join(context_parts)

    # Step 3: Stream answer from Qwen
    def response_generator():

        try:
            for chunk in generate_answer(question, context):
                yield chunk

        except Exception as error:
            error_data = json.dumps({
                "error": str(error)
            })

            yield f"\n\n[ERROR] {error_data}"

    return StreamingResponse(
        response_generator(),
        media_type="text/plain",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )
