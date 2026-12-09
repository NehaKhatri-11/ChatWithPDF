from services.embedding_service import (
    collection,
    generate_embedding
)

# --------------------------------
# 1. Retrieve relevant chunks
#    from multiple PDFs
# --------------------------------

def retrieve_chunks(question, session_id, top_k=5):

    # Check how many chunks belong to this session
    existing = collection.get(
        where={"session_id": session_id},
        include=[]
    )

    total_chunks = len(existing["ids"])

    if total_chunks == 0:
        return []

    # Generate question embedding
    question_vector = generate_embedding(
        "search_query: " + question
    )

    # Search across all PDFs in this session
    results = collection.query(
        query_embeddings=[question_vector],
        n_results=min(top_k, total_chunks),
        where={"session_id": session_id},
        include=[
            "documents",
            "metadatas",
            "distances"
        ]
    )

    # Organize the retrieved information
    retrieved_chunks = []

    documents = results["documents"][0]
    metadatas = results["metadatas"][0]
    distances = results["distances"][0]

    for document, metadata, distance in zip(
        documents,
        metadatas,
        distances
    ):

        retrieved_chunks.append({
            "text": document,
            "filename": metadata["filename"],
            "doc_id": metadata["doc_id"],
            "chunk_index": metadata["chunk_index"],
            "distance": distance
        })

    return retrieved_chunks
