const validateEvent = (req, res, next) => {
  const { site_id, event_type } = req.body;
  
  // Check required fields
  if (!site_id || !event_type) {
    return res.status(400).json({
      error: 'Missing required fields: site_id and event_type are required'
    });
  }
  
  // Validate timestamp format if present
  if (req.body.timestamp) {
    const timestamp = new Date(req.body.timestamp);
    if (isNaN(timestamp.getTime())) {
      return res.status(400).json({
        error: 'Invalid timestamp format. Use ISO 8601 format (e.g., 2025-11-12T19:30:01Z)'
      });
    }
  }
  
  next();
};

module.exports = { validateEvent };