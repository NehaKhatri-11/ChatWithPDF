import json

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from starlette.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from services.retrieval_service import retrieve_chunks
from services.llm_service import generate_answer

# Helper function to get the next LLM response chunk
def get_next_chunk(answer_generator):

    try:
        return True, next(answer_generator)

    except StopIteration:
        return False, None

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

# ==========================================
# WebSocket - JSON Communication
# ==========================================

@router.websocket("/ws")
async def chat_websocket(websocket: WebSocket):

    await websocket.accept()

    print("WebSocket connection established")

    try:
        while True:

            # Receive JSON message
            data = await websocket.receive_json()

            if not isinstance(data, dict):
                await websocket.send_json({
                    "type": "error",
                    "message": "Invalid message format"
                })
                continue

            question = data.get("question", "").strip()
            session_id = data.get("session_id", "").strip()

            print("Question:", question)
            print("Session ID:", session_id)

            # Step 1: Retrieve relevant PDF chunks
            try:
                relevant_chunks = await run_in_threadpool(
                    retrieve_chunks,
                    question,
                    session_id,
                    top_k=5
                )

            except Exception as error:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Document search failed: {str(error)}"
                })
                continue

            # Step 2: Check whether relevant content was found
            if not relevant_chunks:
                await websocket.send_json({
                    "type": "error",
                    "message": "No relevant content found in these PDFs"
                })
                continue

            # Step 3: Prepare context with PDF filenames
            context_parts = []

            for chunk in relevant_chunks:
                context_parts.append(
                    f"Source PDF: {chunk['filename']}\n"
                    f"Content: {chunk['text']}"
                )

            context = "\n\n".join(context_parts)

            # Step 4: Start generating the answer
            answer_generator = generate_answer(question, context)

            try:

                while True:

                    # Get the next generated chunk in a worker thread
                    has_chunk, chunk = await run_in_threadpool(
                        get_next_chunk,
                        answer_generator
                    )

                    # Stop when Qwen finishes generating
                    if not has_chunk:
                        break

                    # Send each generated chunk to frontend
                    await websocket.send_json({
                        "type": "token",
                        "content": chunk
                    })

                # Tell frontend that answer generation is complete
                await websocket.send_json({
                    "type": "done"
                })

            except Exception as error:

                await websocket.send_json({
                    "type": "error",
                    "message": f"Answer generation failed: {str(error)}"
                })

    except WebSocketDisconnect:
        print("WebSocket client disconnected")