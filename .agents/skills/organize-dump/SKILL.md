---
name: organize-dump
description: Use esta skill para analisar, agrupar e refinar ideias soltas ou issues na coluna Dump do board no GitHub Projects. Use quando o usuário pedir para organizar o Dump ou revisar ideias soltas.
---
# Organize Dump Workflow

Siga este passo a passo para analisar e organizar as ideias soltas do projeto no GitHub Projects:

## 1. Listar e Analisar
- Liste todas as issues, notas ou rascunhos que estão atualmente na coluna **Dump** do GitHub Projects.
- Leia o conteúdo de cada uma para entender o contexto e a intenção.

## 2. Agrupar e Avaliar a Viabilidade
- Identifique itens duplicados ou que tratem do mesmo assunto e sugira unificá-los.
- Avalie se as ideias propostas respeitam as premissas arquiteturais do projeto Health Tracker: 100% local, sem custo, sem dependência de nuvem e com persistência em SQLite.
- Avalie se a ideia já não está coberta por um dos módulos existentes (Humor, Medicamentos, Sintomas, Sono, Refeições, Consultas, Atividades).

## 3. Propor Refinamento (Aguardar Aprovação)
Apresente ao usuário um relatório estruturado contendo:
- **Ideias Agrupadas:** Como os itens se relacionam.
- **Sugestão de Reescrita:** Títulos e descrições mais claros e acionáveis para os itens confusos.
- **Triagem:** Sugira quais itens estão maduros para serem movidos para o **Backlog** (para futuro refinamento técnico) e quais devem continuar no **Dump**.
- **PARE A EXECUÇÃO AQUI:** Aguarde a aprovação explícita do usuário antes de realizar alterações.

## 4. Atualizar o Board
Após a aprovação do usuário:
- Configure o encoding UTF-8 na sessão PowerShell (`[Console]::InputEncoding = [Console]::OutputEncoding = $OutputEncoding = [System.Text.Encoding]::UTF8`) e edite as issues no GitHub salvando a descrição em arquivo UTF-8 temporário e executando `gh issue edit <numero> --title "<titulo>" --body-file "<caminho_arquivo_utf8.md>"`.
- Mova os cards aprovados para a coluna **Backlog** no GitHub Projects.
