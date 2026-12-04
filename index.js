const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const QRCode = require('qrcode');

const app = express();
const PORT = process.env.PORT || 3000;
let qrImage = null;

app.get('/', (req, res) => res.send('Bot is running! Go to /qr'));
app.get('/qr', (req, res) => {
  if (!qrImage) return res.send('<h2>Waiting for QR...</h2><script>setTimeout(()=>location.reload(),3000)</script>');
  res.send(`<div style="text-align:center;margin-top:30px"><h2>امسح هاد بالواتساب</h2><img src="${qrImage}" style="width:300px;height:300px"><script>setTimeout(()=>location.reload(),20000)</script></div>`);
});
app.listen(PORT, () => console.log('Server on ' + PORT));

async function start() {
  console.log('STARTING BOT...');
  const { state, saveCreds } = await useMultiFileAuthState('./auth_final1');
  console.log('AUTH LOADED, CONNECTING...');
  const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false, browser: ['Bot', 'Chrome', '1.0'] });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async (u) => {
    console.log('CONNECTION UPDATE:', u.connection, 'HAS QR:', !!u.qr);
    if (u.qr) { qrImage = await QRCode.toDataURL(u.qr); console.log('QR READY'); }
    if (u.connection === 'open') { console.log('Client is ready!'); qrImage = null; }
    if (u.connection === 'close') {
      console.log('CLOSED:', u.lastDisconnect?.error?.message);
      const shouldReconnect = u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) setTimeout(start, 3000);
    }
  });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    if (text === '!ping') await sock.sendMessage(msg.key.remoteJid, { text: 'pong' });
  });
}
start();
