// Module 2 - Manages /queue/user.testuser2.test
// This is like a @Service in Spring Boot

import {getStompClient, onReconnect, isWebSocketConnected} from './websocket-client.js';

const USERNAME = 'testuser2';
const DESTINATION = `/queue/user.${USERNAME}.test`;

let subscription = null;
let isActive = false;
let messageCallback = null;

// Initialize the module
function init(onMessageReceived) {
  messageCallback = onMessageReceived;

  // Register for reconnection events
  onReconnect(() => {
    console.log('[Module2] Reconnection detected');
    if (isActive) {
      console.log('[Module2] Re-subscribing to:', DESTINATION);
      resubscribe();
    }
  });
}

// Activate this module (subscribe)
function activate() {
  if (isActive) {
    console.log('[Module2] Already active');
    return;
  }

  if (!isWebSocketConnected()) {
    console.error('[Module2] Cannot activate - not connected');
    return;
  }

  console.log('[Module2] Activating - subscribing to:', DESTINATION);

  const client = getStompClient();
  subscription = client.subscribe(DESTINATION, (message) => {
    console.log('[Module2] Message received:', message.body);
    if (messageCallback) {
      messageCallback(USERNAME, message.body);
    }
  });

  isActive = true;
  console.log('[Module2] Active ✅');
}

// Deactivate this module (unsubscribe)
function deactivate() {
  if (!isActive) {
    console.log('[Module2] Already inactive');
    return;
  }

  console.log('[Module2] Deactivating...');

  if (subscription) {
    subscription.unsubscribe();
    subscription = null;
  }

  isActive = false;
  console.log('[Module2] Inactive ❌');
}

// Resubscribe (used on reconnection)
function resubscribe() {
  if (subscription) {
    subscription.unsubscribe();
    subscription = null;
  }

  const client = getStompClient();
  subscription = client.subscribe(DESTINATION, (message) => {
    console.log('[Module2] Message received:', message.body);
    if (messageCallback) {
      messageCallback(USERNAME, message.body);
    }
  });
}

// Check if module is active
function isModuleActive() {
  return isActive;
}

export {init, activate, deactivate, isModuleActive};
