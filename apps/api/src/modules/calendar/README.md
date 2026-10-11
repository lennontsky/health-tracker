# Módulo de Calendário (Calendar Domain)

Este módulo é responsável por prover a visão cronológica consolidada de eventos da rotina e consultas médicas agendadas para os membros da família.

## 📖 Glossário (Ubiquitous Language)

- **Calendar Item (Item de Calendário):** Estrutura normalizada exposta pela API que unifica `Event` e `Appointment` para renderização no feed cronológico.
- **Event (Evento Geral):** Compromisso geral da rotina ou saúde do usuário (ex: caminhada, aula de yoga, medicação pontual), armazenado na tabela `events`.
- **Appointment (Consulta Médica):** Evento clínico formal (com médico, especialidade, notas e retornos), armazenado na tabela `appointments`.
- **All-Day Event (Evento de Dia Inteiro):** Evento sem horário inicial e final rígidos, renderizado no topo da grade semanal.

## ⚖️ Regras de Negócio Inegociáveis

1. **Agregação Unificada no Feed:**
   O endpoint `GET /api/calendar` deve sempre consultar tanto a tabela `events` quanto a tabela `appointments`, mesclando e ordenando os resultados cronologicamente por horário de início.

2. **Regra de Negócio da Tag "Saúde":**
   Ao criar um evento através de `POST /api/events` cuja tag associada possua o nome reservado `"Saúde"`, a camada de serviço redireciona o cadastro diretamente para a tabela `appointments` com status `scheduled`, garantindo que consultas médicas fiquem disponíveis na aba clínica e evitando duplicidade no calendário.

3. **Isolamento de Tenant e Sujeito:**
   Todo evento gerado e listado deve obrigatoriamente respeitar o `user_id` e o `family_id` do usuário autenticado. O parâmetro opcional `subjectId` permite isolar a visualização da agenda para um membro específico da família.

4. **Eventos de Exercício Físico e Fotos Locais:**
   Eventos associados à tag `"Exercício"` suportam campos opcionais para categorização da atividade física (`activityCategoryId`), duração do treino (`durationMinutes`) e anexo/captura de fotos locais (`photoUrl`), armazenadas estritamente no monorepo via `POST /api/events/upload` (`/uploads/events/`).

## 🔄 Fluxo de Alimentação do Feed

```mermaid
sequenceDiagram
    participant Web as Web (Frontend)
    participant API as API (/api/calendar)
    participant Events as Tabela events
    participant Appts as Tabela appointments

    Web->>API: GET /api/calendar?start=...&end=...&subjectId=...
    par Busca de Eventos
        API->>Events: SELECT * WHERE start_time BETWEEN start AND end
    and Busca de Consultas
        API->>Appts: SELECT * WHERE appointment_at BETWEEN start AND end
    end
    API-->>Web: 200 OK com CalendarItem[] unificado e ordenado
```
