require('dotenv').config();
const http = require('http');
const { spawn } = require('child_process');

// Start the combined service
const service = spawn('node', ['src/services/combined-service.js']);

console.log('Starting integration test...');

service.stdout.on('data', (data) => {
  console.log(`Service: ${data}`);
  
  // When service is ready, run tests
  if (data.toString().includes('Combined Service running on port')) {
    console.log('Service is ready, running tests...');
    setTimeout(runTests, 2000); // Wait a bit more for DB init
  }
});

service.stderr.on('data', (data) => {
  console.error(`Service Error: ${data}`);
});

function runTests() {
  // Test 1: Health check
  console.log('Test 1: Health check');
  sendRequest('/health', 'GET', null, (statusCode, data) => {
    if (statusCode === 200) {
      console.log('✓ Health check passed');
    } else {
      console.log('✗ Health check failed');
    }
    
    // Test 2: Send event
    console.log('Test 2: Send event');
    const eventData = {
      site_id: 'test-site-123',
      event_type: 'page_view',
      path: '/test',
      user_id: 'test-user-456',
      timestamp: new Date().toISOString()
    };
    
    sendRequest('/event', 'POST', eventData, (statusCode, data) => {
      if (statusCode === 200) {
        console.log('✓ Event ingestion passed');
      } else {
        console.log('✗ Event ingestion failed');
      }
      
      // Test 3: Get stats (wait a bit for processing)
      console.log('Test 3: Get stats');
      setTimeout(() => {
        sendRequest('/stats?site_id=test-site-123', 'GET', null, (statusCode, data) => {
          if (statusCode === 200) {
            console.log('✓ Stats retrieval passed');
            console.log('Stats:', data);
          } else {
            console.log('✗ Stats retrieval failed');
          }
          
          // Clean up
          console.log('Stopping service...');
          service.kill();
        });
      }, 3000);
    });
  });
}

function sendRequest(path, method, data, callback) {
  const options = {
    hostname: 'localhost',
    port: process.env.PORT || 3000,
    path: path,
    method: method,
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  const req = http.request(options, (res) => {
    let responseData = '';
    
    res.on('data', (chunk) => {
      responseData += chunk;
    });
    
    res.on('end', () => {
      try {
        const parsedData = JSON.parse(responseData);
        callback(res.statusCode, parsedData);
      } catch (e) {
        callback(res.statusCode, responseData);
      }
    });
  });
  
  req.on('error', (error) => {
    console.error('Request error:', error);
    callback(500, { error: error.message });
  });
  
  if (data) {
    req.write(JSON.stringify(data));
  }
  
  req.end();
}