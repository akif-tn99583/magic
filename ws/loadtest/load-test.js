const StompJs = require('@stomp/stompjs');
const WebSocket = require('ws');

Object.assign(global, { WebSocket });

const TARGET_CONNECTIONS = 1;
const BATCH_SIZE = 50;
const BATCH_DELAY = 100; // ms
// https://dev.portyou.com/websocket-api/ws
const SERVER_URL = 'ws://dev.portyou.com/websocket-api/ws';

let connections = [];
let stats = {
  attempted: 0,
  connected: 0,
  failed: 0,
  active: 0
};

function createConnection(id) {
  return new Promise((resolve) => {
    const client = new StompJs.Client({
      brokerURL: SERVER_URL,
      reconnectDelay: 0,
      heartbeatIncoming: 5000,
      heartbeatOutgoing: 5000,

      onConnect: () => {
        stats.connected++;
        stats.active++;
        console.log(`✅ Connection #${id} established (Active: ${stats.active})`);
        resolve(client);
      },

      onStompError: (frame) => {
        stats.failed++;
        console.log(`❌ Connection #${id} STOMP error`);
        resolve(null);
      },

      onWebSocketClose: () => {
        stats.active--;
        console.log(`🔌 Connection #${id} closed (Active: ${stats.active})`);
      },

      onWebSocketError: () => {
        stats.failed++;
        console.log(`❌ Connection #${id} WebSocket error`);
        resolve(null);
      }
    });

    setTimeout(() => {
      if (!client.connected) {
        stats.failed++;
        console.log(`⏱️ Connection #${id} timeout`);
        client.deactivate();
        resolve(null);
      }
    }, 5000);

    client.activate();
  });
}

async function runTest() {
  console.log(`🚀 Starting load test: ${TARGET_CONNECTIONS} connections`);
  console.log(`⚙️  Server: ${SERVER_URL}`);
  console.log('─'.repeat(80));

  for (let i = 0; i < TARGET_CONNECTIONS; i += BATCH_SIZE) {
    const batchEnd = Math.min(i + BATCH_SIZE, TARGET_CONNECTIONS);
    const batch = [];

    for (let j = i; j < batchEnd; j++) {
      stats.attempted++;
      batch.push(createConnection(j + 1));
    }

    const results = await Promise.all(batch);
    connections.push(...results.filter(c => c !== null));

    console.log(`📊 Progress: ${batchEnd}/${TARGET_CONNECTIONS} (${((batchEnd/TARGET_CONNECTIONS)*100).toFixed(1)}%)`);

    if (batchEnd < TARGET_CONNECTIONS && BATCH_DELAY > 0) {
      await new Promise(resolve => setTimeout(resolve, BATCH_DELAY));
    }
  }

  console.log('─'.repeat(80));
  console.log(`✨ Test completed!`);
  console.log(`📊 Attempted: ${stats.attempted}`);
  console.log(`📊 Connected: ${stats.connected}`);
  console.log(`📊 Failed: ${stats.failed}`);
  console.log(`📊 Active: ${stats.active}`);
  console.log(`📊 Success Rate: ${((stats.connected/stats.attempted)*100).toFixed(1)}%`);

  console.log('\n⏳ Keeping connections alive for 30 seconds...');
  await new Promise(resolve => setTimeout(resolve, 30000));

  console.log('🔌 Closing all connections...');
  connections.forEach(client => client.deactivate());

  setTimeout(() => {
    console.log('✅ Test complete. Exiting.');
    process.exit(0);
  }, 2000);
}

runTest().catch(console.error);
