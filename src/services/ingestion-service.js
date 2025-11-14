require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { validateEvent } = require('../middleware/validation');
const Queue = require('../models/Queue');

const app = express();
const PORT = process.env.INGESTION_PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize queue
const queue = new Queue();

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

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', service: 'ingestion' });
});

const server = app.listen(PORT, () => {
  console.log(`Ingestion Service running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down ingestion service...');
  await queue.close();
  server.close(() => {
    console.log('Ingestion service closed');
    process.exit(0);
  });
});