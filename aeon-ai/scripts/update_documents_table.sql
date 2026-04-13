DROP TABLE IF EXISTS chatbot.documents CASCADE;
CREATE TABLE chatbot.documents (
    id INT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_aeon_category ON chatbot.documents (category);
INSERT INTO chatbot.documents (id, title, content, category)
VALUES
(1, 'FastAPI JWT Authentication Guide', 'Detailed guide on setting up a custom OAuth2 Bearer scheme in FastAPI for stateless JWT validation. Includes token creation using PyJWT and dependency injection for security checks.', 'authentication'),
(2, 'Python Async/Await Best Practices', 'Tutorial on Python''s asyncio module, explaining the non-blocking nature of ''await'' and how the event loop manages concurrent I/O operations without relying on threads.', 'python'),
(3, 'Alembic Async Migration Setup', 'Configuration steps for Alembic to work with asynchronous database drivers like asyncpg and SQLAlchemy 2.0. Focuses on the ''env.py'' setup and handling async transactions.', 'database'),
(4, 'FastAPI Mocking and Testing Guide', 'Conceptual overview of writing unit tests for FastAPI endpoints that depend on external HTTP services. Uses ''pytest-asyncio'' and the ''httpx.Responses'' library for mock responses.', 'testing'),
(5, 'Scalable FastAPI Project Structure', 'Explains how to organize FastAPI applications using domain, service, and infrastructure layers. Covers dependency injection patterns and avoiding tight coupling.', 'architecture'),
(6, 'Gunicorn + Uvicorn Production Setup', 'Describes optimal Gunicorn configurations, worker classes, and tuning settings when serving FastAPI with Uvicorn workers in production.', 'deployment'),
(7, 'Kubernetes Health Probes Explained', 'Detailed explanation of liveness, readiness, and startup probes in Kubernetes, including common misconfigurations and best practices.', 'kubernetes'),
(8, 'FastAPI API Key Security', 'Walkthrough of implementing API key authentication, dependency-based authorization, and request throttling using Redis-backed rate limiters.', 'security'),
(9, 'Python GIL Deep Dive', 'Explains the Global Interpreter Lock, when it becomes a bottleneck, and how multiprocessing or async I/O can mitigate limitations.', 'python'),
(10, 'REST API Versioning Strategies', 'Covers URI-based, header-based, and media-type API versioning approaches with pros, cons, and real-world examples.', 'api'),
(11, 'Terraform State Management', 'Explains Terraform state files, locking mechanisms, remote backends, and best practices for collaborative infrastructure development.', 'devops'),
(12, 'Python Memory Leak Debugging', 'Shows how to use tracemalloc, objgraph, and container-level metrics to identify memory leaks in long-running Python services.', 'performance'),
(13, 'Redis Caching for APIs', 'Discusses cache-aside patterns, TTL strategies, serialization formats, and cache invalidation techniques using Redis.', 'database'),
(14, 'Eventual Consistency Explained', 'Conceptual explanation of eventual consistency, trade-offs, and how systems like DynamoDB and Cassandra apply it.', 'distributed-systems'),
(15, 'Structured Logging in Python', 'Covers JSON-based logging, correlation IDs, and integration with log aggregation systems like Loki or ELK.', 'observability'),
(16, 'CI/CD for Dockerized Apps', 'Explains build, test, scan, and deploy stages in CI/CD pipelines with Docker and Kubernetes as deployment targets.', 'cicd'),
(17, 'OAuth2 Authorization Code Flow', 'Step-by-step explanation of the OAuth2 authorization code grant, including tokens, redirects, and scopes.', 'authentication'),
(18, 'Distributed Tracing with OpenTelemetry', 'Shows how to instrument FastAPI services with OpenTelemetry for tracing requests across microservices.', 'observability'),
(19, 'RabbitMQ Async Processing', 'Explains producers, consumers, exchanges, and queues, with examples of decoupling services using message brokers.', 'messaging'),
(20, 'SQL vs NoSQL Databases', 'Compares relational and non-relational databases, use cases, scaling models, and data consistency trade-offs.', 'database'),
(21, 'Kubernetes Secrets Management', 'Covers Kubernetes Secrets, external secret managers, encryption at rest, and RBAC best practices.', 'security'),
(22, 'Layer 4 vs Layer 7 Load Balancing', 'Explains TCP vs HTTP load balancing, performance implications, and common implementations.', 'networking'),
(23, 'Feature Flags and Progressive Delivery', 'Discusses feature flag strategies, rollout control, and minimizing deployment risk in production environments.', 'deployment'),
(24, 'SQL Query Optimization', 'Covers indexing strategies, query plans, and common performance pitfalls when dealing with large tables.', 'database'),
(25, 'Docker Image Layer Optimization', 'Explains Docker layer caching, ordering instructions, and reducing image size for faster builds and deployments.', 'containers'),
(26, 'Rate Limiting Algorithms Explained', 'Explains token bucket, leaky bucket, and fixed window algorithms with practical API examples.', 'api'),
(27, 'Idempotency in API Design', 'Explains why idempotency matters and how to implement it using request IDs and database constraints.', 'api'),
(28, 'Kubernetes Horizontal Pod Autoscaler', 'Explains metrics-based scaling, CPU vs custom metrics, and tuning HPA behavior.', 'kubernetes'),
(29, 'Blue-Green Deployment Strategy', 'Describes blue-green deployment workflows, traffic switching, and rollback strategies.', 'deployment'),
(30, 'SLI and SLO Monitoring', 'Explains service-level indicators, objectives, and how they guide reliability engineering decisions.', 'reliability'),
(31, 'Vector Databases for Semantic Search', 'Explains embeddings, similarity search, and use cases for vector databases in AI-powered applications.', 'ai'),
(32, 'TLS for API Security', 'Explains TLS handshakes, certificates, and why HTTPS is mandatory for modern APIs.', 'security'),
(33, 'FastAPI Background Tasks', 'Explains FastAPI background task execution and when to use task queues instead.', 'fastapi'),
(34, 'Microservices Resilience Patterns', 'Covers retries, circuit breakers, timeouts, and bulkheads for building resilient services.', 'architecture');

INSERT INTO aeon.documents (title, content) VALUES
('Aeon AI Assistant', 'Aeon is an AI-powered enterprise assistant named Astora. It helps teams answer questions from a knowledge base using RAG (Retrieval-Augmented Generation). Aeon embeds documents into a vector store using Ollama and retrieves relevant context to generate accurate answers with tinyllama.');
ANALYZE chatbot.documents;