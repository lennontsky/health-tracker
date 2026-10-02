---
name: document-skills
description: Rule to ensure that whenever a new skill is created or modified, the project's docs/README.md is updated.
---

# Documentação de Skills no README

Sempre que uma nova skill (`.agents/skills/*`) for criada, alterada ou removida, você deve **obrigatoriamente** atualizar a documentação de Skills no repositório.

1. **Localização da Documentação:** O arquivo principal de documentação do projeto é o `docs/README.md` (ou `README.md` na raiz, verifique o padrão do projeto).
2. **Atualização:** Adicione ou edite a entrada da skill em uma seção dedicada (por exemplo, `## 🤖 Agent Skills`), detalhando seu nome e propósito brevemente.
3. **Commit Conjunto:** Ao fazer o commit da criação/alteração da skill, certifique-se de incluir a alteração do README no mesmo commit ou fluxo de PR, mantendo a documentação sincronizada com as ferramentas de IA disponíveis no monorepo.
