const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');

const app = express();
const PORT = process.env.PORT || 3000;
const PHONE_NUMBER = '962785483393';

let pairingCode = null;

app.get('/', (req, res) => {
  res.send('Bot is running! Go to /pair');
});

app.get('/pair', (req, res) => {
  if (!pairingCode) {
    return res.send('<h2>Waiting for code... Refresh</h2><script>setTimeout(()=>location.reload(),5000)</script>');
  }
  res.send(`<div style="text-align:center;font-family:sans-serif;margin-top:50px"><h1 style="font-size:60px;letter-spacing:8px;">${pairingCode}</h1><h3>انسخ هاد الكود</h3><p>واتساب > 3 نقاط > الاجهزة المرتبطة > ربط جهاز > الربط برقم الهاتف</p></div>`);
});

app.get('/qr', (req, res) => {
  res.send('Use /pair now');
});

app.listen(PORT, () => console.log('Server on ' + PORT));

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { headless: true, args: ['--no-sandbox','--disable-setuid-sandbox'] }
});

client.on('ready', () => { console.log('Client is ready!'); pairingCode = null; });

client.on('message', async (msg) => {
  if (msg.body === '!ping') msg.reply('pong');
});

client.initialize();

async function getCode(){
  await new Promise(r=>setTimeout(r,8000));
  try{
    pairingCode = await client.requestPairingCode(PHONE_NUMBER);
    console.log('PAIRING CODE: ' + pairingCode);
  }catch(e){ console.log('Pairing error', e.message); setTimeout(getCode, 10000); }
}
getCode();
