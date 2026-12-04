const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

const app = express();
const PORT = process.env.PORT || 3000;
const PHONE_NUMBER = '962785483393';
let pairingCode = null;
let lastCodeTime = 0;

app.get('/', (req, res) => res.send('Bot is running! Go to /pair'));
app.get('/pair', (req, res) => {
  if (!pairingCode) return res.send('<h2>Waiting for code... Refresh</h2><script>setTimeout(()=>location.reload(),3000)</script>');
  res.send(`<div style="text-align:center;font-family:sans-serif;margin-top:50px"><h1 style="font-size:60px;letter-spacing:8px;">${pairingCode}</h1><h3>انسخ هاد الكود بسرعة - بيخلص بعد 20 ثانية!</h3><p>دخله فورا بالواتساب</p><script>setTimeout(()=>location.reload(),15000)</script></div>`);
});
app.listen(PORT, () => console.log('Server on ' + PORT));

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth2');
  const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false, browser: ['Bot', 'Chrome', '1.0'] });
  sock.ev.on('creds.update', saveCreds);

  if (!sock.authState.creds.registered) {
    const getCode = async () => {
      try {
        pairingCode = await sock.requestPairingCode(PHONE_NUMBER);
        console.log('PAIRING CODE: ' + pairingCode + ' - ' + new Date().toLocaleTimeString());
      } catch(e) { console.log('Pairing error', e.message); }
    };
    setTimeout(getCode, 3000);
    // جدد الكود كل 25 ثانية لحاله
    setInterval(getCode, 25000);
  }

  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') { console.log('Client is ready!'); pairingCode = null; }
    if (u.connection === 'close') {
      const shouldReconnect = u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) start();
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
