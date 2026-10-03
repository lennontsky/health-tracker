---
description: Padrões de documentação técnica para o repositório, incluindo ADRs e Especificações de Domínio.
---
# Padrões de Documentação (Documentation Standards)

Este projeto valoriza a transparência e a facilidade de manutenção futura. Por isso, adotamos dois padrões de documentação contínua que devem ser aplicados a novas features complexas.

## 1. Architecture Decision Records (ADRs)
Toda mudança estrutural profunda, inclusão de nova ferramenta, ou padrão transversal deve ser registrada como um ADR.
- **Local:** \docs/adrs/NNN-nome-da-decisao.md\
- **Estrutura Obrigatória:**
  - **Title:** (Ex: ADR-001: Migração para SQLite)
  - **Status:** (Draft, Accepted, Deprecated)
  - **Context:** O problema que motivou a discussão.
  - **Decision:** A decisão técnica tomada de forma clara.
  - **Consequences:** Prós e contras que a equipe aceitou assumir com a decisão.

## 2. Module Spec / Domain README
Módulos complexos que encapsulam regras de negócio fechadas (Ex: Família, Autenticação) devem possuir um documento descrevendo seu domínio.
- **Local:** \pps/api/src/modules/<nome-do-modulo>/README.md\
- **Estrutura Recomendada:**
  - **Glossário (Ubiquitous Language):** Definição exata dos termos usados no código (Ex: o que diferencia 'User' de 'Dependent' de 'Subject').
  - **Regras de Negócio Inegociáveis:** Regras que não podem ser violadas sob hipótese alguma.
  - **Diagrama ou Fluxo (Opcional):** Em Markdown/Mermaid para explicar as chamadas principais.

*Nota aos Agentes:* Quando solicitado para criar uma feature complexa (Size L ou XL), sugira proativamente a criação de um ADR caso envolva arquitetura, ou atualize o Domain README caso haja alteração sensível na regra de negócios.
