const fs = require('fs');
let content = fs.readFileSync('apps/web/src/App.tsx', 'utf-8');
content = content.replace('import { AppointmentsPage } from \'./pages/AppointmentsPage\';', 'import { AppointmentsPage } from \'./pages/AppointmentsPage\';\nimport { SubjectProvider } from \'./contexts/SubjectContext\';');
content = content.replace('<BrowserRouter>', '<SubjectProvider><BrowserRouter>');
content = content.replace('</BrowserRouter>', '</BrowserRouter></SubjectProvider>');
fs.writeFileSync('apps/web/src/App.tsx', content);
