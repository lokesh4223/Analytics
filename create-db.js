require('dotenv').config();
const { Client } = require('pg');

async function createDatabase() {
  // Connect to PostgreSQL without specifying a database
  const client = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    password: process.env.DB_PASSWORD || 'loki@143',
    port: process.env.DB_PORT || 5432,
    database: 'postgres' // Connect to default postgres database
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL');
    
    // Check if analytics database exists
    const checkResult = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = 'analytics'"
    );
    
    if (checkResult.rows.length === 0) {
      // Create the analytics database
      await client.query('CREATE DATABASE analytics');
      console.log('Database "analytics" created successfully');
    } else {
      console.log('Database "analytics" already exists');
    }
  } catch (err) {
    console.error('Error creating database:', err);
  } finally {
    await client.end();
  }
}

createDatabase();