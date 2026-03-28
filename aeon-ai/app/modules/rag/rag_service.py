import logging
import httpx 
from typing import List, Tuple, Any, Dict, Optional
from sqlalchemy import text, Row
from pydantic import BaseModel

from app.core.configs.logging_config import log_execution_time, inject_with_metrics 
from app.modules.rag.qdrant_repository import QdrantRepository
from app.modules.ollama.ollama_embedding import OllamaEmbeddingService

class SourceDocumentDTO(BaseModel):
    id: int
    content: str
    title: str
    
    @classmethod
    def from_row(cls, row: Row) -> 'SourceDocumentDTO':
        """Creates DTO from a SQLAlchemy Row object."""
        return cls(id=row[0], title=row[1], content=row[2])


logger = logging.getLogger("app.services.modules")

class RAGService:
    """
    Retrieval-Augmented Generation (RAG) Service Core.
    Orchestrates Vector Search (Qdrant), Data Retrieval (PostgreSQL), and Generation (Ollama).
    """
    
    @inject_with_metrics("rag_service_initialization")
    def __init__(
        self, 
        qdrant_repository: QdrantRepository,
        embedding_service: OllamaEmbeddingService,
        db_session: Any,
        http_client: httpx.AsyncClient 
    ):
        self.qdrant_conn = qdrant_repository
        self.embed_service = embedding_service
        self.db_session_factory = db_session 
        self.http_client = http_client 
        
        self.ollama_base_url = str(http_client.base_url).rstrip('/')
        self.ollama_chat_model = "tinyllama" 
        
        logger.debug("RAGService initialized with dependencies.")

    # ----------------------------------------------------------------------
    # 1. CORE RAG SEARCH METHOD (Vector Search Only)
    # ----------------------------------------------------------------------
    
    @log_execution_time(logger)
    @inject_with_metrics("rag_search_duration")
    async def find_related_objects(self, query_text: str, limit: int = 5) -> List[Tuple[int, float]]:
        """
        Executes the search pipeline: embeds the query and searches the Qdrant vector store.
        """
        
        logger.info(f"Generating embedding for query: '{query_text[:30]}...'")
        query_vector = await self.embed_service.generate_embedding(query_text)
        
        logger.debug(f"Searching Qdrant for {limit} nearest neighbors.")
        
        similar_ids_with_score: List[Tuple[int, float]] = await self.qdrant_conn.search_similar(
            query_vector=query_vector,
            limit=limit
        )
        
        if not similar_ids_with_score:
            logger.warning("Qdrant search returned no results.")
            return []
            
        logger.info(
            "RAG search complete.", 
            extra={"result_count": len(similar_ids_with_score), "top_score": similar_ids_with_score[0][1]}
        )
        return similar_ids_with_score

    # ----------------------------------------------------------------------
    # 2. COMPLETE RAG PIPELINE (Search + Retrieve + Generate)
    # ----------------------------------------------------------------------
    
    @log_execution_time(logger)
    @inject_with_metrics("rag_full_pipeline_duration")
    async def ask(
        self, 
        query_text: str, 
        top_k: int = 5,
        include_sources: bool = True
    ) -> Dict[str, Any]:
        """
        Complete RAG pipeline: Search → Retrieve → Generate answer with LLM.
        """
        logger.info(f"Starting RAG pipeline for query: '{query_text[:50]}...'")
        
        search_results = await self.find_related_objects(query_text, limit=top_k)

        if not search_results:
            logger.warning("No relevant documents found for query")
            return {
                "answer": "I don't have enough information in my knowledge base to answer that question.",
                "query": query_text,
                "sources": []
            }
        
        relevant_ids = [result[0] for result in search_results]
        logger.info(f"Fetching {len(relevant_ids)} documents from database.", extra={"document_ids": relevant_ids})
        
        documents = await self._fetch_documents_by_ids(relevant_ids)
        
        if not documents:
            logger.error("Failed to retrieve documents from database", extra={"missing_ids": relevant_ids})
            return {
                "answer": "I found relevant documents but couldn't retrieve their content.",
                "query": query_text,
                "sources": []
            }
        
        context = self._build_context(documents)
        logger.debug(f"Built context with {len(documents)} documents. Context size: {len(context)} characters.")
        
        answer = await self._generate_answer(query_text, context)

        response = {
            "answer": answer,
            "query": query_text,
        }
        
        if include_sources:
            response["sources"] = []
            for doc in documents:
                score = next((s[1] for s in search_results if s[0] == doc.id), 0.0)
                response["sources"].append({
                    "id": doc.id,
                    "title": doc.title,
                    "score": score,
                    "content_preview": doc.content[:200] + "..." if len(doc.content) > 200 else doc.content
                })
        
        logger.info("RAG pipeline completed successfully")
        return response

    # ----------------------------------------------------------------------
    # 3. LLM GENERATION METHOD 
    # ----------------------------------------------------------------------
    
    async def _generate_answer(self, query: str, context: str) -> str:
        """
        Generates an answer using Ollama's chat API with the provided context.
        """
        logger.info("Generating answer with Ollama chat API")
        
        system_message = (
            "You are a helpful AI assistant named Aeon"
            "Answer questions based **STRICTLY** on the information contained in the "
            "provided context documents. If the context does not contain enough information "
            "to answer the question, you **MUST** state: 'I do not have sufficient information in the knowledge base to answer that question.' "
            "Do not generate external knowledge or speculative answers. Be concise and professional."
        )
        
        # system_message = """
        #     <system_directives>
        #         <role>
        #             You are a helpful and meticulous AI assistant for Aeon Enterprise.
        #         </role>
        #         <grounding_rule>
        #             Answer questions **STRICTLY** on the information contained in the provided context documents.
        #         </grounding_rule>
        #         <hallucination_prevention_rule>
        #             If the context does not contain enough information to answer the question, you **MUST** state: 'I do not have sufficient information in the knowledge base to answer that question.'
        #         </hallucination_prevention_rule>
        #         <behavioral_constraints>
        #             Do not generate external knowledge or speculative answers. Be concise and professional.
        #         </behavioral_constraints>
        #     </system_directives>
        #     """
        
        user_message = f"""Knowledge Base Context (use only this for your answer):
                {context}
                ---
                User Question: {query}
                Please provide a clear and accurate answer based only on the context above."""

        try:
            response = await self.http_client.post(
                "/api/chat",
                json={
                    "model": self.ollama_chat_model,
                    "messages": [
                        {"role": "system", "content": system_message},
                        {"role": "user", "content": user_message}
                    ],
                    "stream": False,
                    "options": {
                        "temperature": 0.3, 
                        "top_p": 0.9,
                    }
                }
            )
            response.raise_for_status()
            
            data = response.json()
            answer = data.get("message", {}).get("content", "")
            
            if not answer:
                logger.error("Empty response from Ollama")
                return "I encountered an error generating the answer."
            
            return answer.strip()
            
        except Exception as e:
            logger.error(f"Error generating answer: {e}", exc_info=True)
            return "An unexpected error occurred while generating the answer."

    # ----------------------------------------------------------------------
    # 4. HELPER METHODS 
    # ----------------------------------------------------------------------
    
    def _build_context(self, documents: List[SourceDocumentDTO]) -> str:
        """
        Builds a formatted context string from retrieved documents.
        """
        context_parts = []
        for i, doc in enumerate(documents, 1):
            context_parts.append(
                f"[Document {i} - {doc.title}]\n"
                f"Content: {doc.content}\n"
            )
        return "\n".join(context_parts)
    
    async def _fetch_documents_by_ids(self, doc_ids: List[int]) -> List[SourceDocumentDTO]:
        """
        Fetches full documents from PostgreSQL by their IDs using raw SQL, mapped to DTOs.
        """
        fetched_docs = []
        
        async with self.db_session_factory() as session:
            try:
                stmt = text("SELECT id, title, content FROM aeon.documents WHERE id = ANY(:ids)")
                result = await session.execute(stmt, {"ids": doc_ids})
                rows = result.fetchall()
                
                for row in rows:
                    fetched_docs.append(SourceDocumentDTO.from_row(row))
                    
            except Exception as e:
                logger.error(f"Database fetch failed: {e}", exc_info=True)
                return []
                
        return fetched_docs

    # ----------------------------------------------------------------------
    # 5. DATA SYNCHRONIZATION METHOD
    # ----------------------------------------------------------------------

    @log_execution_time(logger)
    async def index_data_object(self, data_object: SourceDocumentDTO):
        """
        Synchronizes a new or updated data object into the Qdrant vector store.
        """
        logger.info(f"Generating embedding for object ID: {data_object.id}")
        vector = await self.embed_service.generate_embedding(data_object.content)
        
        payload = {
            "object_id": data_object.id,
            "title": data_object.title,
            "is_indexed": True
        }
        
        logger.debug(f"Upserting vector for object ID: {data_object.id} into Qdrant.")
        await self.qdrant_conn.upsert_vector(
            object_id=data_object.id,
            vector=vector,
            payload=payload
        )
        
        logger.info(f"Object ID {data_object.id} successfully indexed in Qdrant.")

    # ----------------------------------------------------------------------
    # 6. UTILITY METHODS
    # ----------------------------------------------------------------------
    
    @log_execution_time(logger)
    async def cleanup_vector_index(self):
        """Utility method to delete or reset the Qdrant collection."""
        logger.warning("Initiating cleanup of the Qdrant collection.")
        await self.qdrant_conn.clear_index()
        logger.info("Qdrant collection cleanup complete.")