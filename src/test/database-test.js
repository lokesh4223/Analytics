require('dotenv').config();
const Database = require('../models/Database');

async function testDatabase() {
  try {
    const db = new Database();
    
    // Wait a bit for the database to initialize
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Test inserting an event
    const testEvent = {
      site_id: 'test-site-123',
      event_type: 'page_view',
      path: '/test',
      user_id: 'test-user-456',
      timestamp: new Date().toISOString()
    };
    
    const eventId = await db.insertEvent(testEvent);
    console.log('Inserted event with ID:', eventId);
    
    // Test retrieving stats
    const stats = await db.getStats('test-site-123');
    console.log('Stats:', stats);
    
    // Test retrieving top paths
    const topPaths = await db.getTopPaths('test-site-123');
    console.log('Top paths:', topPaths);
    
    await db.close();
    console.log('Database test completed successfully');
  } catch (error) {
    console.error('Database test failed:', error);
  }
}

testDatabase();