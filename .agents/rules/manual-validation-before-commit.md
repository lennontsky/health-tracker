---
name: manual-validation-before-commit
description: Exige que o agente pause, rode testes e peça validação do usuário antes de commitar ou fazer push de código.
---
# Validação Manual Antes do Commit

Toda vez que você for instruído a "aplicar e commitar" ou quando terminar uma etapa significativa de código que deveria ser commitada:
1. **PARE** antes de usar `git commit` ou `git push`.
2. Rode os comandos de verificação necessários localmente (ex: `pnpm run typecheck`, testes automatizados, build).
3. Escreva instruções claras para o usuário sobre como ele pode testar localmente as mudanças que você acabou de fazer.
4. Aguarde explicitamente a mensagem do usuário dizendo que testou e que a mudança está "validada" ou "ok".
5. Somente após a aprovação explícita do usuário, você tem permissão para realizar o commit e push.
