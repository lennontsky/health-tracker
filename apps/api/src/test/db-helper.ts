import postgres from 'postgres';

export async function isDatabaseReachable(): Promise<boolean> {
  const connectionUrl =
    process.env.DATABASE_URL ||
    'postgresql://health:health123@127.0.0.1:5432/health_tracker';

  try {
    const testSql = postgres(connectionUrl, {
      connect_timeout: 1,
      max: 1,
      idle_timeout: 1,
    });
    await testSql`SELECT 1`;
    await testSql.end({ timeout: 1 });
    return true;
  } catch {
    return false;
  }
}
