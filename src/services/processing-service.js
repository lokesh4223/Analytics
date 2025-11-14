require('dotenv').config();
const Queue = require('../models/Queue');
const Database = require('../models/Database');

class ProcessingService {
  constructor() {
    this.queue = new Queue();
    this.db = new Database();
    this.running = false;
  }

  async start() {
    this.running = true;
    console.log('Processing Service started');
    
    // Process events continuously
    while (this.running) {
      try {
        // Dequeue an event
        const event = this.queue.dequeue('events');
        
        if (event) {
          // Process and store the event
          await this.processEvent(event);
        } else {
          // No events in queue, wait a bit before checking again
          await this.sleep(1000);
        }
      } catch (error) {
        console.error('Error processing event:', error);
        // Wait before retrying
        await this.sleep(5000);
      }
    }
  }

  async processEvent(eventData) {
    try {
      // Ensure timestamp is properly formatted
      if (eventData.timestamp) {
        eventData.timestamp = new Date(eventData.timestamp).toISOString();
      } else {
        eventData.timestamp = new Date().toISOString();
      }
      
      // Insert event into database
      const eventId = await this.db.insertEvent(eventData);
      console.log(`Processed event ${eventId}: ${eventData.site_id} - ${eventData.event_type}`);
    } catch (error) {
      console.error('Error storing event:', error);
      // In a production environment, we might want to move failed events to a dead letter queue
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async stop() {
    this.running = false;
    await this.queue.close();
    await this.db.close();
    console.log('Processing Service stopped');
  }
}

// Start the processor
const processor = new ProcessingService();

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down processing service...');
  await processor.stop();
  process.exit(0);
});

// Start processing
processor.start();