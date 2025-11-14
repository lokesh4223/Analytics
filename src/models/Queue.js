// In-memory queue implementation

class Queue {
  constructor() {
    this.queues = {};
  }

  enqueue(queueName, data) {
    try {
      if (!this.queues[queueName]) {
        this.queues[queueName] = [];
      }
      this.queues[queueName].unshift(JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Error enqueueing data:', error);
      return false;
    }
  }

  dequeue(queueName) {
    try {
      if (!this.queues[queueName] || this.queues[queueName].length === 0) {
        return null;
      }
      const data = this.queues[queueName].pop();
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error dequeueing data:', error);
      return null;
    }
  }

  close() {
    // Nothing to close for in-memory queue
    return Promise.resolve();
  }
}

module.exports = Queue;