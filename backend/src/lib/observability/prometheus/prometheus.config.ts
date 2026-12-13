/**
 * Prometheus Metric Definitions
 *
 * CARDINALITY RULES:
 *  - Core HTTP metrics use [method, route, status_code] only.
 *  - tenant_id is tracked on a DEDICATED low-cardinality counter
 *    to avoid exploding the main histograms.
 */
import { Histogram, Counter, Gauge, Summary } from 'prom-client';

// ── HTTP ────────────────────────────────────────────────────────────────────
export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
});

export const httpRequestTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

export const httpRequestsInFlight = new Gauge({
  name: 'http_requests_in_flight',
  help: 'Number of HTTP requests currently being processed',
  labelNames: ['method'],
});

export const httpRequestSize = new Histogram({
  name: 'http_request_size_bytes',
  help: 'Size of HTTP request bodies in bytes',
  labelNames: ['method', 'route'],
  buckets: [100, 1000, 10000, 100000, 1000000],
});

export const httpResponseSize = new Histogram({
  name: 'http_response_size_bytes',
  help: 'Size of HTTP response bodies in bytes',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [100, 1000, 10000, 100000, 1000000],
});

export const httpErrorsTotal = new Counter({
  name: 'http_errors_total',
  help: 'Total number of HTTP errors',
  labelNames: ['method', 'route', 'status_code', 'error_type'],
});

export const httpRequestDurationSummary = new Summary({
  name: 'http_request_duration_summary_seconds',
  help: 'Summary of HTTP request durations for percentile calculations',
  labelNames: ['method', 'route'],
  percentiles: [0.5, 0.9, 0.95, 0.99],
  maxAgeSeconds: 600,
  ageBuckets: 5,
});

// ── Tenant-specific (dedicated low-cardinality counter) ─────────────────────
export const tenantRequestTotal = new Counter({
  name: 'tenant_http_requests_total',
  help: 'Total HTTP requests per tenant — use for tenant dashboards',
  labelNames: ['tenant_id', 'method', 'status_code'],
});

export const tenantErrorTotal = new Counter({
  name: 'tenant_http_errors_total',
  help: 'Total HTTP errors per tenant',
  labelNames: ['tenant_id', 'status_code'],
});

// ── Database ────────────────────────────────────────────────────────────────
export const dbQueryDuration = new Histogram({
  name: 'db_query_duration_seconds',
  help: 'Duration of database queries in seconds',
  labelNames: ['operation', 'table', 'success'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5],
});

export const dbConnectionPoolSize = new Gauge({
  name: 'db_connection_pool_size',
  help: 'Current number of connections in the database pool',
  labelNames: ['state'],
});

export const dbQueryTotal = new Counter({
  name: 'db_queries_total',
  help: 'Total number of database queries',
  labelNames: ['operation', 'table', 'success'],
});

// ── External services ───────────────────────────────────────────────────────
export const externalRequestDuration = new Histogram({
  name: 'external_request_duration_seconds',
  help: 'Duration of outbound HTTP calls to external services',
  labelNames: ['service', 'method', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
});

export const externalRequestTotal = new Counter({
  name: 'external_requests_total',
  help: 'Total outbound requests to external services',
  labelNames: ['service', 'method', 'status_code'],
});

// ── Auth ────────────────────────────────────────────────────────────────────
export const authAttemptsTotal = new Counter({
  name: 'auth_attempts_total',
  help: 'Total authentication attempts',
  labelNames: ['method', 'success'],
});

// ── Cache ────────────────────────────────────────────────────────────────────
export const cacheHitsTotal = new Counter({
  name: 'cache_hits_total',
  help: 'Total cache hits',
  labelNames: ['cache_name'],
});

export const cacheMissesTotal = new Counter({
  name: 'cache_misses_total',
  help: 'Total cache misses',
  labelNames: ['cache_name'],
});

// ── Jobs ────────────────────────────────────────────────────────────────────
export const jobDuration = new Histogram({
  name: 'job_duration_seconds',
  help: 'Duration of background job execution',
  labelNames: ['job_name', 'success'],
  buckets: [0.1, 0.5, 1, 5, 10, 30, 60],
});

export const jobQueueSize = new Gauge({
  name: 'job_queue_size',
  help: 'Current number of jobs waiting in queue',
  labelNames: ['queue_name'],
});

// ── Application ─────────────────────────────────────────────────────────────
export const appInfo = new Gauge({
  name: 'app_info',
  help: 'Application metadata (always 1)',
  labelNames: ['version', 'node_env'],
});

export const processStartTime = new Gauge({
  name: 'app_start_timestamp_seconds',
  help: 'Unix timestamp of when the process started',
});
