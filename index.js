const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');

const app = express();
const PORT = process.env.PORT || 3000;
const PHONE_NUMBER = '962785483393';

let pairingCode = null;
let codeRequested = false;

app.get('/', (req, res) => {
  res.send('Bot is running! Go to /pair');
});

app.get('/pair', (req, res) => {
  if (!pairingCode) {
    return res.send('<h2>Waiting for code... Refresh</h2><script>setTimeout(()=>location.reload(),5000)</script>');
  }
  res.send(`<div style="text-align:center;font-family:sans-serif;margin-top:50px"><h1 style="font-size:60px;letter-spacing:8px;">${pairingCode}</h1><h3>انسخ هاد الكود</h3><p>واتساب > الاجهزة المرتبطة > ربط جهاز > الربط برقم الهاتف</p></div>`);
});

app.get('/qr', (req, res) => {
  res.send('Use /pair now');
});

app.listen(PORT, () => console.log('Server on ' + PORT));

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { 
    headless: true, 
    args: ['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run'] 
  }
});

// هون الصح: نطلب الكود بس لما واتساب يطلب QR، يعني صار جاهز
client.on('qr', async (qr) => {
  console.log('QR received, requesting pairing code...');
  if (codeRequested) return;
  codeRequested = true;
  try {
    pairingCode = await client.requestPairingCode(PHONE_NUMBER);
    console.log('PAIRING CODE: ' + pairingCode);
  } catch(e) { 
    console.log('Pairing error', e.message); 
    codeRequested = false;
    setTimeout(async () => {
      try { pairingCode = await client.requestPairingCode(PHONE_NUMBER); console.log('PAIRING CODE RETRY: ' + pairingCode); } catch(err){ console.log('Retry failed', err.message); }
    }, 10000);
  }
});

client.on('ready', () => { console.log('Client is ready!'); pairingCode = null; });
client.on('authenticated', () => { console.log('Authenticated!'); pairingCode = null; });
client.on('auth_failure', (m) => { console.log('Auth failure', m); pairingCode = null; codeRequested = false; });

client.on('message', async (msg) => {
  if (msg.body === '!ping') msg.reply('pong');
});

client.initialize();
