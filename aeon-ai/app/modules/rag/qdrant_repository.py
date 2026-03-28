import logging
from typing import List, Tuple
from qdrant_client import AsyncQdrantClient 
from qdrant_client.models import PointStruct, models, SearchParams

logger = logging.getLogger("app.repository.qdrant")

class QdrantRepository:
    """
    Repository for Vector Database operations.
    Abstracts the specific Qdrant client details from the service layer.
    """
    
    COLLECTION_NAME = "aeon_vector_index" 
    VECTOR_DIMENSION = 768 

    def __init__(self, client: AsyncQdrantClient):
        self.client = client
        
    async def initialize(self):
        """
        Infrastructure / Migration helper:
        Connects to Qdrant and ensures the required vector collection exists.
        """
        try:
            collections = await self.client.get_collections()
            collection_names = [c.name for c in collections.collections]
            
            if self.COLLECTION_NAME not in collection_names:
                logger.info(f"Collection '{self.COLLECTION_NAME}' missing. Creating...")
                
                await self.client.recreate_collection(
                    collection_name=self.COLLECTION_NAME,
                    vectors_config=models.VectorParams(
                        size=self.VECTOR_DIMENSION, 
                        distance=models.Distance.COSINE
                    ),
                )
                logger.info(f"Collection '{self.COLLECTION_NAME}' created.")
            else:
                logger.info(f"Collection '{self.COLLECTION_NAME}' verified.")
            
        except Exception as e:
            logger.error(f"Failed to initialize Qdrant repository: {e}", exc_info=True)
            raise

    async def upsert_vector(self, object_id: int, vector: List[float], payload: dict):
        """
        Persist a single vector embedding.
        """
        point = PointStruct(
            id=object_id,
            vector=vector,
            payload=payload
        )
        await self.client.upsert(
            collection_name=self.COLLECTION_NAME,
            points=[point],
            wait=True
        )

    async def search_similar(self, query_vector: List[float], limit: int = 5) -> List[Tuple[int, float]]:
        """
        Finds the nearest neighbors for the given vector.
        Returns: List of (id, similarity_score)
        """
        try:
            search_result = await self.client.query_points(
                collection_name=self.COLLECTION_NAME,
                query=query_vector,
                limit=limit,
                with_vectors=False,
                with_payload=False,
                search_params=SearchParams(
                    exact=False, 
                )
            )
            
            return [(point.id, point.score) for point in search_result.points]

        except Exception as e:
            logger.error(f"Vector search failed: {e}", exc_info=True)
            raise

    async def clear_index(self):
        """Deletes the main vector index collection."""
        await self.client.delete_collection(collection_name=self.COLLECTION_NAME)