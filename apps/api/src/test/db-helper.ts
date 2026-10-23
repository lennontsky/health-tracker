import net from 'node:net';

export async function isDatabaseReachable(): Promise<boolean> {
  const connectionUrl =
    process.env.DATABASE_URL ||
    'postgresql://health:health123@127.0.0.1:5432/health_tracker';

  try {
    const parsed = new URL(
      connectionUrl.replace(/^postgres:/, 'http:').replace(/^postgresql:/, 'http:')
    );
    const host = parsed.hostname || '127.0.0.1';
    const port = Number(parsed.port) || 5432;

    return await new Promise<boolean>((resolve) => {
      const socket = new net.Socket();
      socket.setTimeout(800);

      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('timeout', () => {
        socket.destroy();
        resolve(false);
      });
      socket.once('error', () => {
        socket.destroy();
        resolve(false);
      });

      socket.connect(port, host);
    });
  } catch {
    return false;
  }
}
