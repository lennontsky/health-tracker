# Módulo de Família (Family Domain)

Este módulo é responsável por gerenciar a estrutura da família, que atua como o **Tenant Secundário** da aplicação (sendo o Tenant Primário o ambiente offline/instância do banco).

## 📖 Glossário (Ubiquitous Language)

- **Subject (Sujeito):** A entidade central de contexto médico do aplicativo. Qualquer registro (Humor, Sono, Refeição) pertence a um Subject. Um Subject *pode ser* um `User` ou um `Dependent`.
- **User (Membro):** Uma pessoa da família que possui autonomia (pode acessar o sistema, tem login/senha e role de `admin` ou `member`). Herda propriedades do perfil humano adulto.
- **Dependent (Dependente):** Entidade atrelada à família que *não possui login*. Geralmente cadastrado para crianças pequenas ou pets (`child` ou `pet`). Depende de um User para ter seus dados operados.

## ⚖️ Regras de Negócio Inegociáveis

1. **Isolamento Silencioso (No-Fail Filter):**
   Nenhuma rota de listagem (`GET /alguma-coisa?subjectId=xyz`) pode falhar com erro 500 se o `subjectId` pertencer a outra família ou for inválido. A API deve simplesmente ignorar o subject inválido e adotar o fallback natural de segurança ou retornar lista vazia (HTTP 200).

2. **Administração Central:**
   Apenas usuários com a flag `role: 'admin'` possuem o direito de criar novos Membros (`users`) ou inativar contas. Membros comuns só podem criar e gerenciar `dependents` (ex: incluir o próprio pet na família principal).

## 🔄 Fluxo de Estado de Contexto (Global Subject Filter)

1. **User (Tela)** seleciona o "Filho (Dependent)"
2. **Context (SubjectContext)** salva no `localStorage`
3. **Context** invalida chaves e injeta `[subjectId]` no **Cache (React Query)**
4. **Cache** executa `GET /meals?subjectId=d0001` na **API**
5. **API** retorna apenas registros do "Filho" e o **Cache** atualiza a interface.
