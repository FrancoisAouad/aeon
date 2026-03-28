import logging
from typing import List, Optional
import httpx

logger = logging.getLogger("app.modules.ollama")


class OllamaEmbeddingService:
    """
    Manages embeddings using Ollama's local embedding models.
    Integrates with your existing Ollama ServiceFactory configuration.
    """
    
    def __init__(
        self,
        base_url: str = "http://127.0.0.1:11434",
        model_name: str = "nomic-embed-text",
        timeout_seconds: int = 500
    ):
        """
        Initialize the Ollama embedding service.
        
        Args:
            base_url: The base URL for your Ollama instance
            model_name: The embedding model to use (e.g., nomic-embed-text, mxbai-embed-large)
            timeout_seconds: Request timeout in seconds
        
        Recommended embedding models for Ollama:
        - "nomic-embed-text": 768 dim, excellent for semantic search
        - "mxbai-embed-large": 1024 dim, very good quality
        - "all-minilm": 384 dim, fast and lightweight
        """
        self.base_url = base_url.rstrip('/')
        self.model_name = model_name
        self.timeout_seconds = timeout_seconds
        self.client = httpx.AsyncClient(timeout=float(timeout_seconds))
        
        logger.info(
            f"OllamaEmbeddingService initialized - "
            f"base_url: {self.base_url}, model: {self.model_name}, timeout: {timeout_seconds}s"
        )

    async def generate_embedding(self, text: str) -> List[float]:
        """
        Generates a semantic vector representation for the given text using Ollama.
        
        Args:
            text: The input text to embed
            
        Returns:
            A list of floats representing the embedding vector
            
        Raises:
            httpx.HTTPError: If the request to Ollama fails
            ValueError: If the response format is unexpected
        """
        if not text or not text.strip():
            logger.warning("Empty text provided for embedding, returning zero vector")
            return [0.0] * 768 

        try:
            logger.debug(f"Generating embedding for text of length {len(text)} using model {self.model_name}")
            
            response = await self.client.post(
                f"{self.base_url}/api/embeddings",
                json={
                    "model": self.model_name,
                    "prompt": text
                }
            )
            response.raise_for_status()
            
            data = response.json()
            
            if "embedding" not in data:
                raise ValueError(f"Unexpected response format from Ollama: {data}")
            
            vector = data["embedding"]
            
            logger.debug(
                f"Successfully generated embedding. "
                f"Vector dimension: {len(vector)}, first 3 values: {vector[:3]}"
            )
            
            return vector
            
        except httpx.HTTPStatusError as e:
            logger.error(
                f"HTTP error from Ollama API: {e.response.status_code} - {e.response.text}",
                exc_info=True
            )
            raise
        except httpx.RequestError as e:
            logger.error(
                f"Request error when calling Ollama API at {self.base_url}: {e}",
                exc_info=True
            )
            raise
        except Exception as e:
            logger.error(f"Unexpected error generating embedding: {e}", exc_info=True)
            raise

    async def generate_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
        """
        Generates embeddings for multiple texts.
        
        Args:
            texts: List of input texts to embed
            
        Returns:
            List of embedding vectors
        """
        if not texts:
            return []
        
        logger.info(f"Generating embeddings for {len(texts)} texts")
        
        embeddings = []
        for i, text in enumerate(texts):
            try:
                embedding = await self.generate_embedding(text)
                embeddings.append(embedding)
            except Exception as e:
                logger.error(f"Failed to generate embedding for text {i}: {e}")
                embeddings.append([0.0] * 768)
        
        logger.info(f"Successfully generated {len(embeddings)} embeddings")
        return embeddings

    async def health_check(self) -> bool:
        """
        Checks if the Ollama service is available and the model is loaded.
        
        Returns:
            True if service is healthy, False otherwise
        """
        try:
            response = await self.client.get(f"{self.base_url}/api/tags")
            response.raise_for_status()
            
            data = response.json()
            models = [model.get("name", "") for model in data.get("models", [])]
            
            if self.model_name in models:
                logger.info(f"Health check passed - model {self.model_name} is available")
                return True
            else:
                logger.warning(
                    f"Health check failed - model {self.model_name} not found. "
                    f"Available models: {models}"
                )
                return False
                
        except Exception as e:
            logger.error(f"Health check failed: {e}", exc_info=True)
            return False

    async def get_model_info(self) -> Optional[dict]:
        """
        Retrieves information about the current embedding model.
        
        Returns:
            Dictionary with model information or None if unavailable
        """
        try:
            response = await self.client.post(
                f"{self.base_url}/api/show",
                json={"name": self.model_name}
            )
            response.raise_for_status()
            return response.json()
            
        except Exception as e:
            logger.error(f"Failed to get model info: {e}", exc_info=True)
            return None

    async def close(self):
        """
        Closes the HTTP client connection.
        Call this when shutting down your application.
        """
        logger.info("Closing OllamaEmbeddingService HTTP client")
        await self.client.aclose()

    async def __aenter__(self):
        """Async context manager entry."""
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Async context manager exit."""
        await self.close()