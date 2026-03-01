const https = require('https');
const http = require('http');

function ping() {
    // Use the Render external URL if available, otherwise fallback to localhost
    const url = process.env.RENDER_EXTERNAL_URL
        ? `${process.env.RENDER_EXTERNAL_URL}/api/ping`
        : 'http://localhost:3000/api/ping';

    const request = url.startsWith('https') ? https : http;

    console.log(`[Keep-Alive] Sending self-ping to ${url}`);

    request.get(url, (res) => {
        console.log(`[Keep-Alive] Self-ping successful, status: ${res.statusCode}`);
    }).on('error', (err) => {
        console.error(`[Keep-Alive] Self-ping failed:`, err.message);
    });
}

// Ping every 14 minutes (Render sleeps after 15 minutes of inactivity)
const PING_INTERVAL = 14 * 60 * 1000;

console.log(`[Keep-Alive] Service started. Pinging every ${PING_INTERVAL / 1000 / 60} minutes.`);

// Initial ping after 1 minute to ensure server is fully started
setTimeout(() => {
    ping();
    setInterval(ping, PING_INTERVAL);
}, 60 * 1000);
