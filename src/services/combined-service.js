require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { validateEvent } = require('../middleware/validation');
const Queue = require('../models/Queue');
const Database = require('../models/Database');

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize shared services
const queue = new Queue();
const db = new Database();

// Ingestion endpoint
app.post('/event', validateEvent, (req, res) => {
  try {
    // Add event to queue for processing
    const success = queue.enqueue('events', req.body);
    
    if (success) {
      // Immediately return success
      res.status(200).json({ message: 'Event received successfully' });
    } else {
      res.status(500).json({ error: 'Failed to queue event' });
    }
  } catch (error) {
    console.error('Error ingesting event:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reporting endpoint
app.get('/stats', async (req, res) => {
  try {
    const { site_id, date } = req.query;
    
    // Check required parameter
    if (!site_id) {
      return res.status(400).json({
        error: 'Missing required parameter: site_id'
      });
    }
    
    // Get stats
    const stats = await db.getStats(site_id, date);
    
    // Get top paths
    const topPaths = await db.getTopPaths(site_id, date);
    
    // Format response
    const response = {
      site_id,
      date: date || 'all',
      total_views: stats ? parseInt(stats.total_views) : 0,
      unique_users: stats ? parseInt(stats.unique_users) : 0,
      top_paths: topPaths || []
    };
    
    res.status(200).json(response);
  } catch (error) {
    console.error('Error retrieving stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', service: 'combined' });
});

const server = app.listen(PORT, () => {
  console.log(`Combined Service running on port ${PORT}`);
  console.log('- POST /event (Ingestion)');
  console.log('- GET /stats (Reporting)');
  console.log('- GET /health (Health check)');
});

// Processing function that runs in the background
let processing = true;

const processEvents = async () => {
  while (processing) {
    try {
      // Dequeue an event
      const event = queue.dequeue('events');
      
      if (event) {
        // Process and store the event
        await processEvent(event);
      } else {
        // No events in queue, wait a bit before checking again
        await sleep(100);
      }
    } catch (error) {
      console.error('Error processing event:', error);
      // Wait before retrying
      await sleep(5000);
    }
  }
};

const processEvent = async (eventData) => {
  try {
    // Ensure timestamp is properly formatted
    if (eventData.timestamp) {
      eventData.timestamp = new Date(eventData.timestamp).toISOString();
    } else {
      eventData.timestamp = new Date().toISOString();
    }
    
    // Insert event into database
    const eventId = await db.insertEvent(eventData);
    console.log(`Processed event ${eventId}: ${eventData.site_id} - ${eventData.event_type}`);
  } catch (error) {
    console.error('Error storing event:', error);
    // In a production environment, we might want to move failed events to a dead letter queue
  }
};

const sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// Start background processing
processEvents();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down combined service...');
  processing = false;
  await db.close();
  server.close(() => {
    console.log('Combined service closed');
    process.exit(0);
  });
});