"""
Script to generate helpful and detailed test data for the RAG system's Qdrant index.

It includes two modes:
1. DELETE_AND_RECREATE_COLLECTION = True: Cleans the index for a fresh start. (Recommended for testing)
2. DELETE_AND_RECREATE_COLLECTION = False: Uses upsert logic to add/update points.
"""
import asyncio
import httpx
from typing import List, Dict, Any
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import PointStruct, VectorParams, Distance

# --- Configuration ---
OLLAMA_API_URL = "http://localhost:11434/api/embeddings"
OLLAMA_EMBEDDING_MODEL = "nomic-embed-text"
QDRANT_HOST = "localhost"
QDRANT_PORT = 6333
COLLECTION_NAME = "aeon_vector_index"
VECTOR_DIMENSION = 768 
DELETE_AND_RECREATE_COLLECTION = True 


async def get_embedding(client: httpx.AsyncClient, prompt: str) -> List[float]:
    """Helper function to fetch an embedding vector from Ollama."""
    try:
        response = await client.post(
            OLLAMA_API_URL,
            json={
                "model": OLLAMA_EMBEDDING_MODEL,
                "prompt": prompt
            },
            timeout=30.0 
        )
        response.raise_for_status()
        return response.json()["embedding"]
    except httpx.HTTPStatusError as e:
        print(f"Error getting embedding: HTTP Status {e.response.status_code}. Response: {e.response.text}")
        raise
    except Exception as e:
        print(f"An unexpected error occurred during embedding generation: {e}")
        raise


async def prepare_test_collection(qdrant: AsyncQdrantClient):
    """Deletes and recreates the collection for a fresh test run."""
    
    print(f"🗑️ Deleting collection '{COLLECTION_NAME}'...")
    try:
        await qdrant.delete_collection(collection_name=COLLECTION_NAME)
        print("   Collection deleted.")
    except Exception as e:
        print(f"   Collection deletion failed (may not exist): {e}")

    print(f"✨ Creating new collection '{COLLECTION_NAME}'...")
    await qdrant.recreate_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=VectorParams(
            size=VECTOR_DIMENSION, 
            distance=Distance.COSINE
        ),
    )
    print("   Collection recreated successfully.")


async def add_real_test_data():
    """Generates embeddings and upserts diverse data points into Qdrant."""
    qdrant = AsyncQdrantClient(host=QDRANT_HOST, port=QDRANT_PORT)
    
    if DELETE_AND_RECREATE_COLLECTION:
        await prepare_test_collection(qdrant)

    test_data = [
        {
            "id": 1,
            "prompt": "How to implement JWT authentication in FastAPI using OAuth2 and a custom bearer scheme.",
            "title": "FastAPI JWT Authentication Guide",
            "content": "Detailed guide on setting up a custom OAuth2 Bearer scheme in FastAPI for stateless JWT validation. Includes token creation using PyJWT and dependency injection for security checks.",
            "category": "authentication",
            "keywords": ["JWT", "OAuth2", "FastAPI", "Security"]
        },
        {
            "id": 2,
            "prompt": "Understanding async and await keywords in Python for concurrent programming, specifically focusing on event loops and non-blocking I/O.",
            "title": "Python Async/Await Best Practices",
            "content": "Tutorial on Python's asyncio module, explaining the non-blocking nature of 'await' and how the event loop manages concurrent I/O operations without relying on threads.",
            "category": "python",
            "keywords": ["asyncio", "concurrency", "event loop", "I/O"]
        },
        {
            "id": 3,
            "prompt": "Performing Alembic database migrations in a SQLAlchemy 2.0 async environment using asyncio and asyncpg.",
            "title": "Alembic Async Migration Setup",
            "content": "Configuration steps for Alembic to work with asynchronous database drivers like asyncpg and SQLAlchemy 2.0. Focuses on the 'env.py' setup and handling async transactions.",
            "category": "database",
            "keywords": ["SQLAlchemy", "Alembic", "asyncpg", "Migration"]
        },
        {
            "id": 4,
            "prompt": "Best practices for mocking external API calls in FastAPI using pytest and the httpx resonses library.",
            "title": "FastAPI Mocking and Testing Guide",
            "content": "Conceptual overview of writing unit tests for FastAPI endpoints that depend on external HTTP services. Uses 'pytest-asyncio' and the 'httpx.Responses' library for mock responses.",
            "category": "testing",
            "keywords": ["pytest", "mocking", "httpx", "unit testing"]
        },
        {
            "id": 5,
            "prompt": "How to structure a large FastAPI project using clean architecture and dependency injection.",
            "title": "Scalable FastAPI Project Structure",
            "content": "Explains how to organize FastAPI applications using domain, service, and infrastructure layers. Covers dependency injection patterns and avoiding tight coupling.",
            "category": "architecture",
            "keywords": ["FastAPI", "Clean Architecture", "DI", "Project Structure"]
        },
        {
            "id": 6,
            "prompt": "How to configure Gunicorn with Uvicorn workers for production FastAPI deployments.",
            "title": "Gunicorn + Uvicorn Production Setup",
            "content": "Describes optimal Gunicorn configurations, worker classes, and tuning settings when serving FastAPI with Uvicorn workers in production.",
            "category": "deployment",
            "keywords": ["Gunicorn", "Uvicorn", "FastAPI", "Production"]
        },
        {
            "id": 7,
            "prompt": "How Kubernetes liveness and readiness probes work and how to configure them properly.",
            "title": "Kubernetes Health Probes Explained",
            "content": "Detailed explanation of liveness, readiness, and startup probes in Kubernetes, including common misconfigurations and best practices.",
            "category": "kubernetes",
            "keywords": ["Kubernetes", "Probes", "Health Checks", "Containers"]
        },
        {
            "id": 8,
            "prompt": "How to secure FastAPI applications using API keys and rate limiting.",
            "title": "FastAPI API Key Security",
            "content": "Walkthrough of implementing API key authentication, dependency-based authorization, and request throttling using Redis-backed rate limiters.",
            "category": "security",
            "keywords": ["FastAPI", "API Keys", "Rate Limiting", "Security"]
        },
        {
            "id": 9,
            "prompt": "Understanding Python GIL and its impact on multithreaded applications.",
            "title": "Python GIL Deep Dive",
            "content": "Explains the Global Interpreter Lock, when it becomes a bottleneck, and how multiprocessing or async I/O can mitigate limitations.",
            "category": "python",
            "keywords": ["GIL", "Multithreading", "Python", "Performance"]
        },
        {
            "id": 10,
            "prompt": "How to design REST APIs that are versioned and backward compatible.",
            "title": "REST API Versioning Strategies",
            "content": "Covers URI-based, header-based, and media-type API versioning approaches with pros, cons, and real-world examples.",
            "category": "api",
            "keywords": ["REST", "API Design", "Versioning", "Backward Compatibility"]
        },
        {
            "id": 11,
            "prompt": "How Terraform manages state and how to safely work with remote backends.",
            "title": "Terraform State Management",
            "content": "Explains Terraform state files, locking mechanisms, remote backends, and best practices for collaborative infrastructure development.",
            "category": "devops",
            "keywords": ["Terraform", "State", "Infrastructure as Code", "DevOps"]
        },
        {
            "id": 12,
            "prompt": "How to debug memory leaks in Python applications running inside Docker containers.",
            "title": "Python Memory Leak Debugging",
            "content": "Shows how to use tracemalloc, objgraph, and container-level metrics to identify memory leaks in long-running Python services.",
            "category": "performance",
            "keywords": ["Python", "Memory Leak", "Docker", "Debugging"]
        },
        {
            "id": 13,
            "prompt": "How Redis can be used as a cache layer to improve API performance.",
            "title": "Redis Caching for APIs",
            "content": "Discusses cache-aside patterns, TTL strategies, serialization formats, and cache invalidation techniques using Redis.",
            "category": "database",
            "keywords": ["Redis", "Caching", "Performance", "API"]
        },
        {
            "id": 14,
            "prompt": "Understanding eventual consistency in distributed systems.",
            "title": "Eventual Consistency Explained",
            "content": "Conceptual explanation of eventual consistency, trade-offs, and how systems like DynamoDB and Cassandra apply it.",
            "category": "distributed-systems",
            "keywords": ["Consistency", "Distributed Systems", "CAP Theorem"]
        },
        {
            "id": 15,
            "prompt": "How to implement structured logging in Python using JSON logs.",
            "title": "Structured Logging in Python",
            "content": "Covers JSON-based logging, correlation IDs, and integration with log aggregation systems like Loki or ELK.",
            "category": "observability",
            "keywords": ["Logging", "JSON", "Observability", "Python"]
        },
        {
            "id": 16,
            "prompt": "How CI/CD pipelines work for containerized applications.",
            "title": "CI/CD for Dockerized Apps",
            "content": "Explains build, test, scan, and deploy stages in CI/CD pipelines with Docker and Kubernetes as deployment targets.",
            "category": "cicd",
            "keywords": ["CI/CD", "Docker", "Automation", "Pipelines"]
        },
        {
            "id": 17,
            "prompt": "How OAuth2 authorization code flow works in practice.",
            "title": "OAuth2 Authorization Code Flow",
            "content": "Step-by-step explanation of the OAuth2 authorization code grant, including tokens, redirects, and scopes.",
            "category": "authentication",
            "keywords": ["OAuth2", "Authorization", "Security", "Tokens"]
        },
        {
            "id": 18,
            "prompt": "How to use OpenTelemetry to trace distributed FastAPI services.",
            "title": "Distributed Tracing with OpenTelemetry",
            "content": "Shows how to instrument FastAPI services with OpenTelemetry for tracing requests across microservices.",
            "category": "observability",
            "keywords": ["OpenTelemetry", "Tracing", "FastAPI", "Microservices"]
        },
        {
            "id": 19,
            "prompt": "How message queues like RabbitMQ enable asynchronous processing.",
            "title": "RabbitMQ Async Processing",
            "content": "Explains producers, consumers, exchanges, and queues, with examples of decoupling services using message brokers.",
            "category": "messaging",
            "keywords": ["RabbitMQ", "Queues", "Async", "Messaging"]
        },
        {
            "id": 20,
            "prompt": "Understanding the difference between SQL and NoSQL databases.",
            "title": "SQL vs NoSQL Databases",
            "content": "Compares relational and non-relational databases, use cases, scaling models, and data consistency trade-offs.",
            "category": "database",
            "keywords": ["SQL", "NoSQL", "Databases", "Scalability"]
        },
        {
            "id": 21,
            "prompt": "How to secure secrets in Kubernetes without hardcoding them.",
            "title": "Kubernetes Secrets Management",
            "content": "Covers Kubernetes Secrets, external secret managers, encryption at rest, and RBAC best practices.",
            "category": "security",
            "keywords": ["Kubernetes", "Secrets", "Security", "Vault"]
        },
        {
            "id": 22,
            "prompt": "How load balancing works at Layer 4 and Layer 7.",
            "title": "Layer 4 vs Layer 7 Load Balancing",
            "content": "Explains TCP vs HTTP load balancing, performance implications, and common implementations.",
            "category": "networking",
            "keywords": ["Load Balancing", "Networking", "L4", "L7"]
        },
        {
            "id": 23,
            "prompt": "How feature flags enable safer deployments.",
            "title": "Feature Flags and Progressive Delivery",
            "content": "Discusses feature flag strategies, rollout control, and minimizing deployment risk in production environments.",
            "category": "deployment",
            "keywords": ["Feature Flags", "Deployment", "Release Strategy"]
        },
        {
            "id": 24,
            "prompt": "How to optimize SQL queries for large datasets.",
            "title": "SQL Query Optimization",
            "content": "Covers indexing strategies, query plans, and common performance pitfalls when dealing with large tables.",
            "category": "database",
            "keywords": ["SQL", "Performance", "Indexes", "Optimization"]
        },
        {
            "id": 25,
            "prompt": "How container image layers affect build performance.",
            "title": "Docker Image Layer Optimization",
            "content": "Explains Docker layer caching, ordering instructions, and reducing image size for faster builds and deployments.",
            "category": "containers",
            "keywords": ["Docker", "Images", "Optimization", "Containers"]
        },
        {
            "id": 26,
            "prompt": "How rate limiting algorithms like token bucket work.",
            "title": "Rate Limiting Algorithms Explained",
            "content": "Explains token bucket, leaky bucket, and fixed window algorithms with practical API examples.",
            "category": "api",
            "keywords": ["Rate Limiting", "Algorithms", "API"]
        },
        {
            "id": 27,
            "prompt": "How to design idempotent APIs.",
            "title": "Idempotency in API Design",
            "content": "Explains why idempotency matters and how to implement it using request IDs and database constraints.",
            "category": "api",
            "keywords": ["Idempotency", "API Design", "Reliability"]
        },
        {
            "id": 28,
            "prompt": "How autoscaling works in Kubernetes using HPA.",
            "title": "Kubernetes Horizontal Pod Autoscaler",
            "content": "Explains metrics-based scaling, CPU vs custom metrics, and tuning HPA behavior.",
            "category": "kubernetes",
            "keywords": ["Kubernetes", "Autoscaling", "HPA"]
        },
        {
            "id": 29,
            "prompt": "How to perform blue-green deployments safely.",
            "title": "Blue-Green Deployment Strategy",
            "content": "Describes blue-green deployment workflows, traffic switching, and rollback strategies.",
            "category": "deployment",
            "keywords": ["Deployment", "Blue-Green", "Release"]
        },
        {
            "id": 30,
            "prompt": "How to monitor application SLIs and SLOs.",
            "title": "SLI and SLO Monitoring",
            "content": "Explains service-level indicators, objectives, and how they guide reliability engineering decisions.",
            "category": "reliability",
            "keywords": ["SRE", "SLO", "SLI", "Monitoring"]
        },
        {
            "id": 31,
            "prompt": "How vector databases support semantic search.",
            "title": "Vector Databases for Semantic Search",
            "content": "Explains embeddings, similarity search, and use cases for vector databases in AI-powered applications.",
            "category": "ai",
            "keywords": ["Vector DB", "Embeddings", "Semantic Search"]
        },
        {
            "id": 32,
            "prompt": "How to secure REST APIs using HTTPS and TLS.",
            "title": "TLS for API Security",
            "content": "Explains TLS handshakes, certificates, and why HTTPS is mandatory for modern APIs.",
            "category": "security",
            "keywords": ["TLS", "HTTPS", "API Security"]
        },
        {
            "id": 33,
            "prompt": "How background tasks work in FastAPI.",
            "title": "FastAPI Background Tasks",
            "content": "Explains FastAPI background task execution and when to use task queues instead.",
            "category": "fastapi",
            "keywords": ["FastAPI", "Background Tasks", "Async"]
        },
        {
            "id": 34,
            "prompt": "How to design resilient microservices.",
            "title": "Microservices Resilience Patterns",
            "content": "Covers retries, circuit breakers, timeouts, and bulkheads for building resilient services.",
            "category": "architecture",
            "keywords": ["Microservices", "Resilience", "Fault Tolerance"]
        },
        {
            "id": 36,
            "title": "Aeon AI Assistant",
            "content": "Aeon is an AI-powered enterprise assistant named Astora. It helps teams answer questions from a knowledge base using RAG (Retrieval-Augmented Generation). Aeon embeds documents into a vector store using Ollama and retrieves relevant context to generate accurate answers with tinyllama."
        }
    ]
    
    points_to_upsert: List[PointStruct] = []

    print(f"🤖 Generating {len(test_data)} embeddings via Ollama...")
    
    # Generate all embeddings concurrently/in a single client session
    async with httpx.AsyncClient() as client:
        
        for data in test_data:
            embedding_vector = await get_embedding(client, data["prompt"])
            
            # Create PointStruct for upsert
            points_to_upsert.append(
                PointStruct(
                    id=data["id"],
                    vector=embedding_vector,
                    # Remove the prompt field from the final payload
                    payload={k: v for k, v in data.items() if k not in ("id", "prompt")}
                )
            )
            print(f"   [ID {data['id']}] Embedding generated for '{data['title']}'")

    print(f"🚀 Upserting {len(points_to_upsert)} points to Qdrant...")
    await qdrant.upsert(
        collection_name=COLLECTION_NAME,
        points=points_to_upsert,
        wait=True
    )
    
    await qdrant.close()
    print("✅ Indexing complete. Test data is ready!")


if __name__ == "__main__":
    try:
        asyncio.run(add_real_test_data())
    except Exception as e:
        print(f"\n❌ Script failed: {e}")