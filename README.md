# Analytics Backend System

This is a Node.js-based analytics backend system that handles event ingestion, processing, and reporting. It consists of three main services that work together to collect, process, and report on website analytics data.

## 1. Architecture Decision: Asynchronous Processing Implementation

### Implementation

We've implemented asynchronous processing using an in-memory queue system with the following characteristics:

1. **In-Memory Queue**: Events received by the [ingestion service](file:///c%3A/loki/Backend1/src/services/ingestion-service.js#L1-L53) are placed in an in-memory queue ([Queue.js](file:///c%3A/loki/Backend1/src/models/Queue.js)) rather than being processed synchronously.

2. **Separate Processing Service**: A dedicated [processing service](file:///c%3A/loki/Backend1/src/services/processing-service.js#L1-L78) continuously polls the queue for events and persists them to the database.

3. **Immediate Response**: The ingestion service responds to clients immediately after queuing the event, without waiting for database persistence.

### Why This Approach?

1. **Performance**: Clients receive immediate acknowledgment that their event was received, improving user experience.

2. **Scalability**: The ingestion service can handle high volumes of incoming events without being bottlenecked by database writes.

3. **Fault Tolerance**: If the database is temporarily unavailable, events remain in the queue until the database is accessible again.

4. **Decoupling**: Separation of concerns allows each service to be scaled and maintained independently.

5. **Simplicity**: For this implementation, an in-memory queue provides adequate reliability without the operational overhead of external queue systems like Redis or RabbitMQ.

## 2. Database Schema

### Events Table

The system uses a single table to store all events:

```sql
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  site_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  path TEXT,
  user_id TEXT,
  timestamp TIMESTAMPTZ NOT NULL
);
```

### Indexes

To optimize query performance, we've created indexes on frequently queried columns:

```sql
CREATE INDEX idx_site_id ON events(site_id);
CREATE INDEX idx_timestamp ON events(timestamp);
CREATE INDEX idx_event_type ON events(event_type);
```

### Database Schema Diagram

```mermaid
graph TD
    A[events] --> B[id: SERIAL PRIMARY KEY]
    A --> C[site_id: TEXT NOT NULL]
    A --> D[event_type: TEXT NOT NULL]
    A --> E[path: TEXT]
    A --> F[user_id: TEXT]
    A --> G[timestamp: TIMESTAMPTZ NOT NULL]
```

## 3. Setup Instructions

### Prerequisites

1. Node.js (version 14 or higher)
2. PostgreSQL database
3. npm or yarn package manager

### Database Setup

1. Install PostgreSQL on your system
2. Update the [.env](file:///c%3A/loki/Backend1/.env) file with your database credentials (copy [.env.example](file:///c%3A/loki/Backend1/.env.example) as a template):
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=analytics
   DB_USER=postgres
   DB_PASSWORD=your_password
   ```

3. Create the analytics database:
   ```bash
   npm run create-db
   ```

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd backend1
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Services

The system consists of three separate services that must be run independently:

1. **Ingestion Service** (port 3000 by default):
   ```bash
   npm run ingest
   ```

2. **Processing Service** (background worker):
   ```bash
   npm run process
   ```

3. **Reporting Service** (port 3002 by default):
   ```bash
   npm run report
   ```

Alternatively, you can run all services together using:
```bash
npm run combined
```

## 4. API Usage

### Ingestion API (`POST /event`)

Send website events to be recorded:

```bash
curl -X POST http://localhost:3000/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "mywebsite.com",
    "event_type": "page_view",
    "path": "/home",
    "user_id": "user123",
    "timestamp": "2023-10-10T10:00:00Z"
  }'
```

Expected response:
```json
{
  "message": "Event received successfully"
}
```

### Reporting API (`GET /stats`)

Retrieve statistics for a specific site:

```bash
curl "http://localhost:3002/stats?site_id=mywebsite.com"
```

Optional date parameter to filter by specific date:
```bash
curl "http://localhost:3002/stats?site_id=mywebsite.com&date=2023-10-10"
```

Expected response:
```json
{
  "site_id": "mywebsite.com",
  "date": "all",
  "total_views": 42,
  "unique_users": 15,
  "top_paths": [
    {
      "path": "/home",
      "views": 20
    },
    {
      "path": "/about",
      "views": 15
    }
  ]
}
```

### Health Checks

Each service provides a health check endpoint:

```bash
# Ingestion service health check
curl http://localhost:3000/health

# Reporting service health check
curl http://localhost:3002/health
```

Expected response:
```json
{
  "status": "OK",
  "service": "ingestion"  # or "reporting"
}
```