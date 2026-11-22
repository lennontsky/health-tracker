// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { EventFormModal } from './EventFormModal';
import type { CalendarFeedItem } from '@health-tracker/shared';

const mockCreateEvent = vi.fn().mockResolvedValue({ id: 'new-id' });
const mockUpdateEvent = vi.fn().mockResolvedValue({ id: 'updated-id' });
const mockDeleteEvent = vi.fn().mockResolvedValue({ id: 'deleted-id' });
const mockUploadEventPhoto = vi.fn().mockResolvedValue({ photoUrl: '/uploads/events/mock.jpg' });

const mockTags = [
  { id: 'tag-ex', name: 'Exercício', color: '#f97316', emoji: '🏃', isSystem: true },
  { id: 'tag-work', name: 'Trabalho', color: '#8b5cf6', emoji: '💼', isSystem: true },
  { id: 'tag-saude', name: 'Saúde', color: '#10b981', emoji: '🩺', isSystem: true },
];

const mockCreateList = vi.fn().mockResolvedValue({ id: 'list-new-1' });

vi.mock('../../features/lists/hooks/useLists', () => ({
  useCreateList: () => ({ mutateAsync: mockCreateList, isPending: false }),
}));

vi.mock('../../hooks/use-calendar', () => ({
  useCreateEvent: () => ({ mutateAsync: mockCreateEvent, isPending: false }),
  useUpdateEvent: () => ({ mutateAsync: mockUpdateEvent, isPending: false }),
  useDeleteEvent: () => ({ mutateAsync: mockDeleteEvent, isPending: false }),
  useTags: () => ({ data: mockTags, isLoading: false }),
  useCreateTag: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUploadEventPhoto: () => ({ mutateAsync: mockUploadEventPhoto, isPending: false }),
}));

describe('EventFormModal', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const mockItemToDuplicate: CalendarFeedItem = {
    id: 'evt-original',
    type: 'event',
    title: 'Sessão de Fisioterapia',
    description: 'Exercícios para o ombro',
    location: 'Clínica Reab',
    startTime: '2026-10-15T10:00:00.000Z',
    endTime: '2026-10-15T11:00:00.000Z',
    isAllDay: false,
    tagId: 'tag-saude',
  };

  const mockAppointmentToDuplicate: CalendarFeedItem = {
    id: 'apt-original',
    type: 'appointment',
    title: 'Ortopedista - Dr. Carlos',
    description: 'Avaliação da coluna',
    location: 'Hospital Albert Einstein',
    startTime: '2026-10-20T15:00:00.000Z',
    endTime: '2026-10-20T16:00:00.000Z',
    isAllDay: false,
    originalItem: {
      id: 'apt-original',
      userId: 'user-1',
      specialty: 'Ortopedista',
      professionalName: 'Dr. Carlos',
      appointmentAt: '2026-10-20T15:00:00.000Z',
      status: 'scheduled',
      preNotes: 'Trazer exames anteriores de raio-x',
      postNotes: 'Retorno em 30 dias',
      returnDate: null,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
  };

  it('deve pré-preencher título como "Cópia de [Título]" e campos herdados ao duplicar evento', () => {
    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
        duplicateItem={mockItemToDuplicate}
      />
    );

    expect(screen.getByText('Duplicar Evento')).toBeTruthy();

    const titleInput = screen.getByPlaceholderText(/treino, reunião/i) as HTMLInputElement;
    expect(titleInput.value).toBe('Cópia de Sessão de Fisioterapia');

    const locationInput = screen.getByPlaceholderText(/consultório, academia/i) as HTMLInputElement;
    expect(locationInput.value).toBe('Clínica Reab');

    const descInput = screen.getByPlaceholderText(/anotações opcionais/i) as HTMLTextAreaElement;
    expect(descInput.value).toBe('Exercícios para o ombro');

    expect(screen.getByRole('button', { name: 'Criar Evento' })).toBeTruthy();
  });

  it('deve formatar notas de consulta médica na descrição ao duplicar consulta', () => {
    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
        duplicateItem={mockAppointmentToDuplicate}
      />
    );

    expect(screen.getByText('Duplicar Evento')).toBeTruthy();

    const titleInput = screen.getByPlaceholderText(/treino, reunião/i) as HTMLInputElement;
    expect(titleInput.value).toBe('Cópia de Ortopedista - Dr. Carlos');

    const descInput = screen.getByPlaceholderText(/anotações opcionais/i) as HTMLTextAreaElement;
    expect(descInput.value).toContain('Trazer exames anteriores de raio-x');
    expect(descInput.value).toContain('Retorno em 30 dias');
  });

  it('deve chamar createEventMutation e não updateEvent ao salvar evento duplicado', async () => {
    const onClose = vi.fn();
    render(
      <EventFormModal
        open={true}
        onClose={onClose}
        duplicateItem={mockItemToDuplicate}
      />
    );

    const submitBtn = screen.getByRole('button', { name: 'Criar Evento' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateEvent).toHaveBeenCalledTimes(1);
      expect(mockUpdateEvent).not.toHaveBeenCalled();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    const calledPayload = mockCreateEvent.mock.calls[0][0];
    expect(calledPayload.title).toBe('Cópia de Sessão de Fisioterapia');
    expect(calledPayload.location).toBe('Clínica Reab');
    expect(calledPayload.description).toBe('Exercícios para o ombro');
    expect(calledPayload.tagId).toBe('tag-saude');
  });

  it('deve exibir campos de exercício e foto quando a tag "Exercício" for selecionada, com Pilates por padrão', () => {
    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
      />
    );

    // Inicialmente sem tag, campos não devem estar visíveis
    expect(screen.queryByTestId('exercise-fields-container')).toBeNull();

    // Clica na tag "Exercício"
    const exerciseTagBtn = screen.getByRole('button', { name: /exercício/i });
    fireEvent.click(exerciseTagBtn);

    // Campos agora devem estar visíveis
    expect(screen.getByTestId('exercise-fields-container')).toBeTruthy();

    const categorySelect = screen.getByTestId('exercise-category-select') as HTMLSelectElement;
    expect(categorySelect.value).toBe('pilates');

    expect(screen.getByRole('button', { name: /carregar foto/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /tirar foto/i })).toBeTruthy();
  });

  it('deve ocultar campos de exercício quando outra tag for selecionada', () => {
    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
      />
    );

    // Seleciona Exercício
    const exerciseTagBtn = screen.getByRole('button', { name: /exercício/i });
    fireEvent.click(exerciseTagBtn);
    expect(screen.getByTestId('exercise-fields-container')).toBeTruthy();

    // Alterna para Trabalho
    const workTagBtn = screen.getByRole('button', { name: /trabalho/i });
    fireEvent.click(workTagBtn);

    // Deve ficar oculto
    expect(screen.queryByTestId('exercise-fields-container')).toBeNull();

    // Alterna para Sem tag
    const noTagBtn = screen.getByRole('button', { name: /sem tag/i });
    fireEvent.click(noTagBtn);
    expect(screen.queryByTestId('exercise-fields-container')).toBeNull();
  });

  it('deve enviar activityCategoryId, duração calculada e photoUrl ao salvar evento com tag "Exercício" e fechar imediatamente sem abrir sugestão de lista', async () => {
    const onClose = vi.fn();
    render(
      <EventFormModal
        open={true}
        onClose={onClose}
        initialStartTime="2026-10-15T08:00:00.000Z"
        initialEndTime="2026-10-15T09:00:00.000Z"
      />
    );

    // Seleciona a tag Exercício
    const exerciseTagBtn = screen.getByRole('button', { name: /exercício/i });
    fireEvent.click(exerciseTagBtn);

    // Verifica que o campo de título fica oculto quando a tag é Exercício
    expect(screen.queryByPlaceholderText(/treino, reunião/i)).toBeNull();

    // Simula upload de foto
    const fileInput = screen.getByTestId('exercise-photo-input');
    const mockFile = new File(['dummy'], 'treino.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    await waitFor(() => {
      expect(mockUploadEventPhoto).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('exercise-photo-preview')).toBeTruthy();
    });

    const submitBtn = screen.getByRole('button', { name: 'Criar Evento' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateEvent).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    // Não deve exibir o prompt "Evento Agendado! Deseja criar uma lista..." para exercícios
    expect(screen.queryByText('Evento Agendado!')).toBeNull();

    const payload = mockCreateEvent.mock.calls[0][0];
    expect(payload.title).toBe('Pilates');
    expect(payload.tagId).toBe('tag-ex');
    expect(payload.activityCategoryId).toBe('pilates');
    expect(payload.durationMinutes).toBe(60);
    expect(payload.photoUrl).toBe('/uploads/events/mock.jpg');
  });

  it('deve carregar foto ao selecionar arquivo e permitir removê-la', async () => {
    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
      />
    );

    const exerciseTagBtn = screen.getByRole('button', { name: /exercício/i });
    fireEvent.click(exerciseTagBtn);

    const fileInput = screen.getByTestId('exercise-photo-input');
    const mockFile = new File(['dummy'], 'treino.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    await waitFor(() => {
      expect(screen.getByTestId('exercise-photo-preview')).toBeTruthy();
    });

    // Clica no botão remover
    const removeBtn = screen.getByTestId('remove-photo-button');
    fireEvent.click(removeBtn);

    expect(screen.queryByTestId('exercise-photo-preview')).toBeNull();
  });

  it('deve pré-preencher campos e foto ao editar evento de exercício existente', () => {
    const mockEventToEdit: CalendarFeedItem = {
      id: 'evt-pilates-1',
      type: 'event',
      title: 'Pilates',
      startTime: '2026-10-18T08:00:00.000Z',
      endTime: '2026-10-18T09:00:00.000Z',
      isAllDay: false,
      tagId: 'tag-ex',
      tag: { id: 'tag-ex', userId: 'user-1', name: 'Exercício', color: '#f97316', isSystem: true, createdAt: '2026-10-01' },
      activityCategoryId: 'pilates',
      durationMinutes: 60,
      photoUrl: '/uploads/events/aula.jpg',
      originalItem: {
        id: 'evt-pilates-1',
        userId: 'user-1',
        title: 'Pilates',
        description: null,
        location: null,
        startTime: '2026-10-18T08:00:00.000Z',
        endTime: '2026-10-18T09:00:00.000Z',
        isAllDay: false,
        tagId: 'tag-ex',
        activityCategoryId: 'pilates',
        durationMinutes: 60,
        photoUrl: '/uploads/events/aula.jpg',
        createdAt: '2026-10-01',
      },
    };

    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
        itemToEdit={mockEventToEdit}
      />
    );

    expect(screen.getByTestId('exercise-fields-container')).toBeTruthy();

    const categorySelect = screen.getByTestId('exercise-category-select') as HTMLSelectElement;
    expect(categorySelect.value).toBe('pilates');

    expect(screen.getByTestId('exercise-photo-preview')).toBeTruthy();
  });

  it('deve atualizar o título automaticamente ao alterar a categoria de exercício durante a edição', async () => {
    const mockEventToEdit: CalendarFeedItem = {
      id: 'evt-pilates-1',
      type: 'event',
      title: 'Pilates',
      startTime: '2026-10-18T08:00:00.000Z',
      endTime: '2026-10-18T09:00:00.000Z',
      isAllDay: false,
      tagId: 'tag-ex',
      tag: { id: 'tag-ex', userId: 'user-1', name: 'Exercício', color: '#f97316', isSystem: true, createdAt: '2026-10-01' },
      activityCategoryId: 'pilates',
      durationMinutes: 60,
      photoUrl: '/uploads/events/aula.jpg',
      originalItem: {
        id: 'evt-pilates-1',
        userId: 'user-1',
        title: 'Pilates',
        description: null,
        location: 'Estúdio Centro',
        startTime: '2026-10-18T08:00:00.000Z',
        endTime: '2026-10-18T09:00:00.000Z',
        isAllDay: false,
        tagId: 'tag-ex',
        activityCategoryId: 'pilates',
        durationMinutes: 60,
        photoUrl: '/uploads/events/aula.jpg',
        createdAt: '2026-10-01',
      },
    };

    const onClose = vi.fn();
    render(
      <EventFormModal
        open={true}
        onClose={onClose}
        itemToEdit={mockEventToEdit}
      />
    );

    const categorySelect = screen.getByTestId('exercise-category-select') as HTMLSelectElement;
    fireEvent.change(categorySelect, { target: { value: 'musculacao' } });

    const submitBtn = screen.getByRole('button', { name: 'Salvar Alterações' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockUpdateEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'evt-pilates-1',
          input: expect.objectContaining({
            title: 'Musculação',
            activityCategoryId: 'musculacao',
            location: 'Estúdio Centro',
          }),
        })
      );
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('deve exibir o emoji da categoria selecionada no título e enviá-lo no payload', async () => {
    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
      />
    );

    // Clica na tag "Trabalho" (que possui emoji 💼)
    const workTagBtn = screen.getByRole('button', { name: /trabalho/i });
    fireEvent.click(workTagBtn);

    // Deve exibir o badge e o ícone de emoji da categoria selecionada no campo de título
    expect(screen.getByTestId('selected-category-emoji-badge').textContent).toContain('💼');
    expect(screen.getByTestId('input-category-emoji-icon').textContent).toBe('💼');

    // Preenche o título e submete
    const titleInput = screen.getByPlaceholderText(/treino, reunião/i);
    fireEvent.change(titleInput, { target: { value: 'Reunião Semanal' } });

    const submitBtn = screen.getByRole('button', { name: 'Criar Evento' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Reunião Semanal',
          tagId: 'tag-work',
          emoji: '💼',
        })
      );
    });
  });

  it('deve disparar prompt de sugestão de lista após salvar novo evento e abrir ListFormModal com título pré-preenchido', async () => {
    mockCreateEvent.mockResolvedValueOnce({
      id: 'evt-recem-criado',
      title: 'Viagem de Férias',
    });

    const onClose = vi.fn();
    render(
      <EventFormModal
        open={true}
        onClose={onClose}
      />
    );

    const titleInput = screen.getByPlaceholderText(/treino, reunião/i);
    fireEvent.change(titleInput, { target: { value: 'Viagem de Férias' } });

    const submitBtn = screen.getByRole('button', { name: 'Criar Evento' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Evento Agendado!')).toBeTruthy();
      expect(screen.getByText(/Deseja criar uma lista de tarefas ou preparativos/i)).toBeTruthy();
    });

    const createListBtn = screen.getByRole('button', { name: 'Sim, criar lista' });
    fireEvent.click(createListBtn);

    await waitFor(() => {
      expect(screen.getByText('Nova Lista Personalizada')).toBeTruthy();
      const listTitleInput = screen.getByPlaceholderText(/compras de mercado, mala de viagem/i) as HTMLInputElement;
      expect(listTitleInput.value).toBe('Checklist: Viagem de Férias');
    });

    const submitListBtn = screen.getByRole('button', { name: 'Criar Lista' });
    fireEvent.click(submitListBtn);

    await waitFor(() => {
      expect(mockCreateList).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Checklist: Viagem de Férias',
          eventId: 'evt-recem-criado',
        })
      );
      expect(onClose).toHaveBeenCalled();
    });
  });
});
