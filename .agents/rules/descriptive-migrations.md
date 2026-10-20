---
description: Regra de nomenclatura obrigatória e padronizada para migrações SQL
globs: apps/api/drizzle/**/*
---

# Nomenclatura Descritiva de Migrações SQL

## Regra Obrigatória
É estritamente proibido manter ou commitar arquivos de migração SQL com nomes aleatórios gerados por padrão pelo Drizzle ORM (ex: `0003_cuddly_hercules.sql`).

Todas as migrações geradas no diretório `apps/api/drizzle/` **devem obrigatoriamente ter nomes descritivos em `snake_case`**, informando de forma clara as entidades e alterações realizadas na base de dados.

### Exemplos de Padrão
* ❌ **Proibido (Nomes aleatórios):** `0003_cuddly_hercules.sql`, `0004_dapper_magneto.sql`
* ✅ **Correto (Nomes descritivos):** `0003_add_lists_and_list_items_tables.sql`, `0004_add_user_permissions.sql`

---

## Como Aplicar

1. **Via comando Drizzle Kit (Recomendado):**
   Passe o parâmetro `--name` ao gerar a migração:
   ```bash
   pnpm --filter @health-tracker/api drizzle-kit generate --name=add_lists_tables
   ```

2. **Caso a migração tenha sido criada com nome aleatório:**
   - Renomeie o arquivo `.sql` mantendo o prefixo numérico sequencial (ex: `0003_add_lists_tables.sql`).
   - Renomeie o snapshot em `drizzle/meta/` se aplicável (ex: `0003_snapshot.json`).
   - Atualize a entrada da migração no manifesto `apps/api/drizzle/meta/_journal.json` para refletir a nova propriedade `tag`.

---

## Exceções Históricas Permitidas

As seguintes migrações foram geradas no bootstrap inicial do repositório, antes da publicação e vigência desta regra de governança:
- `0001_lean_hellfire_club`
- `0002_perfect_terror`

Essas migrações são mantidas como exceções históricas protegidas no script de auditoria (`scripts/check-architecture.mjs`) para preservar a rastreabilidade e evitar quebras de migração em bancos de dados já inicializados nos ambientes de desenvolvimento e produção. Nenhuma nova exceção é tolerada.

