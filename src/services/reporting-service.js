require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Database = require('../models/Database');

const app = express();
const PORT = process.env.REPORTING_PORT || 3002;

// Middleware
app.use(cors());

// Initialize database
const db = new Database();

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
  res.status(200).json({ status: 'OK', service: 'reporting' });
});

const server = app.listen(PORT, () => {
  console.log(`Reporting Service running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down reporting service...');
  await db.close();
  server.close(() => {
    console.log('Reporting service closed');
    process.exit(0);
  });
});