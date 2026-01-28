// Central STOMP Client - Singleton Pattern
// This is like @Configuration in Spring Boot

let stompClient = null;
let isConnected = false;
const reconnectionCallbacks = [];

// Initialize the WebSocket connection
function initializeWebSocket(serverUrl = 'ws://localhost:8094/ws') {
  if (stompClient) {
    console.log('STOMP client already initialized');
    return stompClient;
  }

  console.log('Initializing STOMP client...');

  stompClient = new StompJs.Client({
    brokerURL: serverUrl,
    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,

    debug: function (str) {
      console.log('STOMP DEBUG:', str);
      logToUI('DEBUG: ' + str, 'info');
    },

    onConnect: function (frame) {
      console.log('✅ Connected to WebSocket');
      logToUI('✅ Connected - Session: ' + (frame.headers['session'] || 'N/A'), 'success');
      isConnected = true;

      // Notify all modules about reconnection
      notifyReconnection();
    },

    onStompError: function (frame) {
      console.error('❌ STOMP Error:', frame.headers['message']);
      logToUI('❌ STOMP Error: ' + frame.headers['message'], 'error');
    },

    onWebSocketClose: function (event) {
      console.log('🔌 Connection closed');
      logToUI('🔌 Connection CLOSED - Code: ' + event.code, 'error');
      isConnected = false;

      if (!event.wasClean) {
        logToUI('⚠️ Abnormal disconnection - will auto-reconnect in 5s', 'error');
      }
    },

    onWebSocketError: function (error) {
      console.error('❌ WebSocket Error:', error);
      logToUI('❌ WebSocket Error', 'error');
    }
  });

  stompClient.activate();
  return stompClient;
}

// Get the existing STOMP client instance
function getStompClient() {
  if (!stompClient) {
    throw new Error('STOMP client not initialized. Call initializeWebSocket() first.');
  }
  return stompClient;
}

// Check if connected
function isWebSocketConnected() {
  return isConnected;
}

// Disconnect
function disconnectWebSocket() {
  if (stompClient) {
    stompClient.deactivate();
    logToUI('👋 Disconnected', 'info');
    isConnected = false;
  }
}

// Register a callback to be notified on reconnection
function onReconnect(callback) {
  reconnectionCallbacks.push(callback);
}

// Notify all registered callbacks about reconnection
function notifyReconnection() {
  logToUI('🔄 Notifying modules about reconnection...', 'info');
  reconnectionCallbacks.forEach(callback => {
    try {
      callback();
    } catch (error) {
      console.error('Error in reconnection callback:', error);
    }
  });
}

// Utility function to log to UI (will be set by index.html)
let logToUI = (message, type) => console.log(message);

function setLogFunction(logFunction) {
  logToUI = logFunction;
}

// Export functions
export {
  initializeWebSocket,
  getStompClient,
  isWebSocketConnected,
  disconnectWebSocket,
  onReconnect,
  setLogFunction
};
