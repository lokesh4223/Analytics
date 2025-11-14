const { Pool } = require('pg');

class Database {
  constructor() {
    // Configure PostgreSQL connection using environment variables or defaults
    this.pool = new Pool({
      user: process.env.DB_USER || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'analytics',
      password: process.env.DB_PASSWORD || 'loki@143',
      port: process.env.DB_PORT || 5432,
    });
    
    this.init();
  }

  async init() {
    try {
      // Create events table
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS events (
          id SERIAL PRIMARY KEY,
          site_id TEXT NOT NULL,
          event_type TEXT NOT NULL,
          path TEXT,
          user_id TEXT,
          timestamp TIMESTAMPTZ NOT NULL
        )
      `);

      // Create indexes for better query performance
      await this.pool.query(`
        CREATE INDEX IF NOT EXISTS idx_site_id ON events(site_id)
      `);
      await this.pool.query(`
        CREATE INDEX IF NOT EXISTS idx_timestamp ON events(timestamp)
      `);
      await this.pool.query(`
        CREATE INDEX IF NOT EXISTS idx_event_type ON events(event_type)
      `);
      
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Error initializing database:', error);
    }
  }

  async insertEvent(event) {
    const { site_id, event_type, path, user_id, timestamp } = event;
    
    try {
      const result = await this.pool.query(
        'INSERT INTO events (site_id, event_type, path, user_id, timestamp) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [site_id, event_type, path, user_id, timestamp]
      );
      
      return result.rows[0].id;
    } catch (error) {
      throw error;
    }
  }

  async getStats(siteId, date) {
    let query = `
      SELECT 
        COUNT(*) as total_views,
        COUNT(DISTINCT user_id) as unique_users
      FROM events 
      WHERE site_id = $1 AND event_type = 'page_view'`;
    
    const params = [siteId];
    
    if (date) {
      query += ` AND DATE(timestamp) = $2`;
      params.push(date);
    }
    
    try {
      const result = await this.pool.query(query, params);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  async getTopPaths(siteId, date) {
    let query = `
      SELECT 
        path,
        COUNT(*) as views
      FROM events 
      WHERE site_id = $1 AND event_type = 'page_view' AND path IS NOT NULL`;
    
    const params = [siteId];
    
    if (date) {
      query += ` AND DATE(timestamp) = $2`;
      params.push(date);
    }
    
    query += ` GROUP BY path ORDER BY views DESC LIMIT 10`;
    
    try {
      const result = await this.pool.query(query, params);
      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  async close() {
    await this.pool.end();
  }
}

module.exports = Database;