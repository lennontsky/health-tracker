# Módulo de Tags (Tags Domain)

Este módulo gerencia a taxonomia transversal de categorias do aplicativo, permitindo rotular e colorir eventos, consultas médicas e registros de saúde.

## 📖 Glossário (Ubiquitous Language)

- **Tag:** Rótulo visual composto por nome (`name`) e código de cor hexadecimal (`color`).
- **System Tag (Tag de Sistema):** Marcador pré-definido pela aplicação (`isSystem: true`), como `Saúde`, `Pessoal` ou `Trabalho`.
- **Custom Tag (Tag Customizada):** Marcador criado dinamicamente pelo próprio usuário/família (`isSystem: false`).

## ⚖️ Regras de Negócio Inegociáveis

1. **Proteção de Integridade das Tags de Sistema:**
   Tags marcadas como `is_system: true` não podem ser excluídas nem alteradas. Qualquer tentativa de exclusão via `DELETE /api/tags/:id` deve retornar erro HTTP 400 (Bad Request).

2. **Isolamento por Usuário/Família:**
   Tags customizadas pertencem ao usuário que as criou e são compartilhadas no contexto da família.
