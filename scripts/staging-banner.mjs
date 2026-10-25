import { networkInterfaces, hostname } from 'node:os';

const port = process.env.STAGING_PORT || '8080';

const nets = networkInterfaces();
const ips = [];

for (const name of Object.keys(nets)) {
  for (const net of nets[name] ?? []) {
    if (net.family === 'IPv4' && !net.internal) {
      ips.push({ name, ip: net.address });
    }
  }
}

const wifiIp =
  ips.find(
    (i) =>
      (i.ip.startsWith('192.168.') && !i.ip.startsWith('192.168.144.')) ||
      i.ip.startsWith('10.0.') ||
      i.ip.startsWith('172.16.'),
  )?.ip ?? ips[0]?.ip ?? '192.168.x.x';

const localHostname = hostname().toLowerCase();

console.log('\n  ╭─────────────────────────────────────────────────────────────╮');
console.log('  │  🧪 \x1b[1m\x1b[36mHEALTH TRACKER - HOMOLOGAÇÃO (STAGING) INICIADA\x1b[0m        │');
console.log('  ├─────────────────────────────────────────────────────────────┤');
console.log(`  │  📱 \x1b[1mNo Celular (Mesmo Wi-Fi):\x1b[0m   \x1b[33mhttp://${wifiIp}:${port}/\x1b[0m`);
console.log(`  │  🔗 \x1b[1mNo Celular (Via mDNS):\x1b[0m      \x1b[35mhttp://${localHostname}.local:${port}/\x1b[0m`);
console.log(`  │  💻 \x1b[1mNo Computador (Desktop):\x1b[0m    \x1b[32mhttp://localhost:${port}/\x1b[0m`);
console.log(`  │  💓 \x1b[90mHealth Check da API:\x1b[0m        \x1b[90mhttp://${wifiIp}:${port}/api/health\x1b[0m`);
console.log('  │                                                             │');
console.log('  │  📖 \x1b[90mPara ver os logs, digite:\x1b[0m pnpm staging:logs             │');
console.log('  │  🛑 \x1b[90mPara encerrar, digite:\x1b[0m   pnpm staging:down             │');
console.log('  ╰─────────────────────────────────────────────────────────────╯\n');
