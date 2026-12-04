const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const app = express();
const PORT = process.env.PORT || 3000;

let lastQr = null;

app.get('/', (req, res) => {
  res.send('Bot is running!');
});

app.get('/qr', (req, res) => {
  if (!lastQr) {
    return res.send('<h2>Waiting for QR... Refresh after 10 seconds</h2><script>setTimeout(()=>location.reload(),5000)</script>');
  }
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(lastQr)}`;
  res.send(`<h2>Scan this QR with WhatsApp</h2><img src="${qrUrl}" /><script>setTimeout(()=>location.reload(),15000)</script>`);
});

app.listen(PORT, () => {
  console.log('Server running on port ' + PORT);
});

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

client.on('qr', (qr) => {
  console.log('QR RECEIVED');
  lastQr = qr;
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  console.log('Client is ready!');
  lastQr = null;
});

client.on('message', async (msg) => {
  if (msg.body === '!ping') {
    msg.reply('pong');
  }
});

client.initialize();
