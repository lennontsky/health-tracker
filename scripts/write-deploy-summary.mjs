import fs from 'node:fs';

const summaryFile = process.env.GITHUB_STEP_SUMMARY;
if (!summaryFile) {
  process.exit(0);
}

const status = process.env.JOB_STATUS || 'unknown';
const isDryRun = process.env.IS_DRY_RUN || 'false';
const eventName = process.env.EVENT_NAME || 'manual';

const lines = [
  '### 🚀 Health Tracker — Deploy de Produção Local',
  status === 'success'
    ? '✅ **Status:** Deploy concluído com sucesso!'
    : '❌ **Status:** Falha durante o deploy (verifique os logs para detalhes do rollback).',
  `- **Modo Simulação:** \`${isDryRun}\``,
  `- **Gatilho:** \`${eventName}\``,
  '',
];

fs.appendFileSync(summaryFile, lines.join('\n'), 'utf8');
