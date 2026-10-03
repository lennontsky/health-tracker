const fs = require('fs');
let content = fs.readFileSync('apps/web/src/lib/query-keys.ts', 'utf-8');
content = 'let globalSubjectId: string | undefined = undefined;\nexport const setGlobalSubjectId = (id?: string) => { globalSubjectId = id; };\n' + content.replace(/\[([^\]]+)\]/g, '[globalSubjectId, \]');
fs.writeFileSync('apps/web/src/lib/query-keys.ts', content);
