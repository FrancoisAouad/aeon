import logging

from qdrant_client import QdrantClient


logger = logging.getLogger(__name__)

class QdrantConnector:
    """
    Manages the connection and lifecycle of the Qdrant Vector Database client.
    Intended to be registered as a Singleton in the Dependency ServiceFactory.
    """
    def __init__(self, host: str, port: int = 6333, api_key: str | None = None) -> None:
        """
        Initializes the Qdrant client connection parameters.
        
        Args:
            host (str): The Qdrant server host (e.g., 'qdrant.aeon.local').
            port (int): The Qdrant server port.
            api_key (str | None): Optional API key for cloud or secure deployments.
        """
        self._host = host
        self._port = port
        self._api_key = api_key
        self._client: QdrantClient | None = None
        
    async def initialize(self) -> None:
        """
        Creates and establishes the connection to the Qdrant server.
        Called once during application startup.
        """
        logger.info(f"Initializing Qdrant client connecting to {self._host}:{self._port}")
        self._client = QdrantClient(
            host=self._host,
            port=self._port,
            api_key=self._api_key,
            prefer_grpc=True 
        )
        try:
            self._client.get_collections()
            logger.info("Qdrant connection successful and collections fetched.")
        except Exception as e:
            logger.error(f"Failed to connect to Qdrant: {e}")

    def get_client(self) -> QdrantClient:
        """
        Returns the single, initialized QdrantClient instance.
        """
        if self._client is None:
            raise RuntimeError("Qdrant client accessed before initialization.")
        return self._client