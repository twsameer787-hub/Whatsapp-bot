const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

const app = express();
const PORT = process.env.PORT || 3000;
const PHONE_NUMBER = '962785483393';
let pairingCode = null;

app.get('/', (req, res) => res.send('Bot is running! Go to /pair'));
app.get('/pair', (req, res) => {
  if (!pairingCode) return res.send('<h2>Waiting for code... Refresh</h2><script>setTimeout(()=>location.reload(),3000)</script>');
  res.send(`<div style="text-align:center;font-family:sans-serif;margin-top:50px"><h1 style="font-size:60px;letter-spacing:8px;">${pairingCode}</h1><h3>انسخ هاد الكود بسرعة - دخله فورا</h3><p>واتساب > الاجهزة المرتبطة > ربط جهاز > الربط برقم الهاتف</p><script>setTimeout(()=>location.reload(),20000)</script></div>`);
});
app.listen(PORT, () => console.log('Server on ' + PORT));

let started = false;
async function start() {
  if (started) return;
  started = true;
  const { state, saveCreds } = await useMultiFileAuthState('./auth3');
  const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false, browser: ['Bot', 'Chrome', '1.0'] });
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (u) => {
    if (u.connection === 'open') { console.log('Client is ready!'); pairingCode = null; }
    if (u.connection === 'close') {
      started = false;
      const shouldReconnect = u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) setTimeout(start, 3000);
    }
    // اطلب الكود مرة وحدة بس لما يصير connecting
    if (u.connection === 'connecting' && !sock.authState.creds.registered && !pairingCode) {
      setTimeout(async () => {
        try {
          pairingCode = await sock.requestPairingCode(PHONE_NUMBER);
          console.log('PAIRING CODE: ' + pairingCode);
        } catch(e) { console.log('Pairing error', e.message); pairingCode = null; }
      }, 4000);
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
