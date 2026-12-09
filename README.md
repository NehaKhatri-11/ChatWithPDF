# **ChatWithPDF**

ChatWithPDF is an AI-powered application that allows users to upload PDF documents and ask questions about their content.



It uses Retrieval-Augmented Generation (RAG) to retrieve relevant information from PDFs and generate answers using locally running AI models.



**Features**

* Upload multiple PDF documents.
* Extract and process PDF text.
* Split documents into smaller chunks.
* Generate text embeddings.
* Store embeddings in ChromaDB.
* Search relevant content using semantic search.
* Ask questions and receive AI-generated answers.
* Stream responses in the chat interface.



#### **Tech Stack**

* Python – Backend programming
* FastAPI – Backend framework
* Ollama – Local AI model integration
* Qwen –  Large Language model
* Nomic Embed Text – Embedding model
* ChromaDB – Vector database
* PyPDF – PDF text extraction
* HTML, Tailwind CSS, JavaScript – Frontend

#### 

#### **Project Structure**

```
ChatWithPDF/

├── main.py

├── routers/

├── services/

├── templates/

├── static/

├── requirements.txt

├── .gitignore

└── README.md
```


#### **Installation**

##### **1. Clone the repository**

```
git clone https://github.com/NehaKhatri-11/ChatWithPDF.git

cd ChatWithPDF
```

##### **2. Create a virtual environment**

```
python -m venv venv
```

##### **3. Activate the environment**

```
.\\venv\\Scripts\\Activate.ps1
```

##### **4. Install dependencies**

```
pip install -r requirements.txt
```

##### **5. Install Ollama models**

```
ollama pull qwen3.5:2b

ollama pull nomic-embed-text:latest
```

##### **6. Configure environment variables**

Create a .env file:

```
OLLAMA\_BASE\_URL=http://localhost:11434

LLM\_MODEL=qwen3.5:2b

EMBEDDING\_MODEL=nomic-embed-text:latest
```


##### **7. Run the application**

```
uvicorn main:app --reload
```

**Open: *http://127.0.0.1:8000/***



#### **How It Works**

1. Upload PDF documents.
2. Extract and split PDF text into chunks.
3. Generate embeddings using Ollama.
4. Store embeddings in ChromaDB.
5. Retrieve relevant chunks for user questions.
6. Generate answers using the Qwen model.

