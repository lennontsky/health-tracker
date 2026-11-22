import { useState } from 'react';
import {
  Palette,
  Type,
  Layers,
  Bell,
  FormInput,
  UserCheck,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Inbox,
  Plus,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CollapsibleSection,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  RangeSlider,
  Select,
  TagInput,
  Textarea,
  UserAvatar,
  WidgetCard,
  type BadgeVariant,
} from '../components/ui';

const NEUTRAL_SWATCHES = [
  { name: 'slate-50', bgClass: 'bg-slate-50', label: 'Fundo Light' },
  { name: 'slate-100', bgClass: 'bg-slate-100', label: 'Superfície Sutil' },
  { name: 'slate-200', bgClass: 'bg-slate-200', label: 'Bordas Light' },
  { name: 'slate-400', bgClass: 'bg-slate-400', label: 'Texto Auxiliar' },
  { name: 'slate-600', bgClass: 'bg-slate-600', label: 'Texto Secundário' },
  { name: 'slate-800', bgClass: 'bg-slate-800', label: 'Bordas / Surface Dark' },
  { name: 'slate-900', bgClass: 'bg-slate-900', label: 'Card Dark' },
  { name: 'slate-950', bgClass: 'bg-slate-950', label: 'Fundo Dark' },
];

const SEMANTIC_SWATCHES: Array<{
  name: string;
  token: BadgeVariant;
  bgClass: string;
  usage: string;
}> = [
  {
    name: 'Indigo (Primary)',
    token: 'indigo',
    bgClass: 'bg-indigo-600',
    usage: 'Marca principal, ações primárias, links e foco',
  },
  {
    name: 'Emerald (Success)',
    token: 'emerald',
    bgClass: 'bg-emerald-600',
    usage: 'Conclusão, hábitos realizados e indicadores positivos',
  },
  {
    name: 'Amber (Warning)',
    token: 'amber',
    bgClass: 'bg-amber-500',
    usage: 'Avisos, pendências, atenção moderada e destaques',
  },
  {
    name: 'Rose / Red (Danger)',
    token: 'rose',
    bgClass: 'bg-rose-600',
    usage: 'Ações destrutivas, erros de validação e alertas críticos',
  },
  {
    name: 'Violet (Special)',
    token: 'violet',
    bgClass: 'bg-violet-600',
    usage: 'Rituais noturnos, categorias especiais e bem-estar',
  },
  {
    name: 'Slate (Neutral)',
    token: 'neutral',
    bgClass: 'bg-slate-600',
    usage: 'Metadados, contadores neutros e tags gerais',
  },
];

export function DesignSystemPage() {
  const [fieldValue, setFieldValue] = useState('Consulta de Rotina');
  const [selectValue, setSelectValue] = useState('indigo');
  const [textareaNormal, setTextareaNormal] = useState(
    'Paciente relatou melhora significativa na qualidade do sono.',
  );
  const [textareaError, setTextareaError] = useState('');
  const [sliderValue, setSliderValue] = useState(7);
  const [tags, setTags] = useState<string[]>(['Hidratação', 'Sono 8h', 'Pilates']);

  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [isDangerConfirmOpen, setIsDangerConfirmOpen] = useState(false);
  const [isPrimaryConfirmOpen, setIsPrimaryConfirmOpen] = useState(false);
  const [simulateConfirmLoading, setSimulateConfirmLoading] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  return (
    <div className="space-y-8 pb-12" data-testid="design-system-page">
      {/* Cabeçalho da Vitrine */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="indigo" size="sm">
              UI Kit Interno
            </Badge>
            <Badge variant="emerald" size="sm">
              14 Primitivos
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-800 dark:text-slate-100">
            Design System &amp; Catálogo de Componentes
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Vitrine interativa oficial dos tokens visuais (família neutra <code>slate-*</code>), tipografia e primitivos compartilhados em <code>apps/web/src/components/ui/</code>.
          </p>
        </div>

        {lastFeedback && (
          <Badge variant="emerald" size="md" data-testid="ds-feedback-pill">
            {lastFeedback}
          </Badge>
        )}
      </div>

      {/* 1. Paleta de Cores & Tipografia */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <WidgetCard
          className="lg:col-span-7"
          title="Paleta de Cores & Tokens"
          subtitle="Família neutra oficial slate-* e cores semânticas com suporte Light/Dark"
          icon={<Palette className="h-5 w-5" />}
        >
          <div className="space-y-5">
            <div>
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Escala Neutra Oficial (Slate)
              </h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {NEUTRAL_SWATCHES.map((swatch) => (
                  <div
                    key={swatch.name}
                    className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div
                      className={`h-9 w-full rounded-lg border border-slate-300/60 dark:border-slate-700 ${swatch.bgClass}`}
                    />
                    <p className="mt-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {swatch.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {swatch.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Cores Semânticas
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SEMANTIC_SWATCHES.map((sem) => (
                  <div
                    key={sem.name}
                    className="flex items-center gap-3 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className={`h-9 w-9 shrink-0 rounded-lg ${sem.bgClass}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {sem.name}
                        </span>
                        <Badge variant={sem.token} size="sm">
                          {sem.token}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {sem.usage}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </WidgetCard>

        <WidgetCard
          className="lg:col-span-5"
          title="Escala Tipográfica"
          subtitle="Hierarquia visual padronizada para títulos, widgets e legendas"
          icon={<Type className="h-5 w-5" />}
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                PageHeader · text-2xl font-bold
              </span>
              <p className="mt-1 text-2xl font-bold text-slate-800 dark:text-slate-100">
                Título de Página
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                WidgetCard Title · text-base font-semibold
              </span>
              <p className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">
                Título de Widget ou Seção
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                Body · text-sm text-slate-700 dark:text-slate-200
              </span>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                Corpo de texto padrão para leitura confortável em cards, listas e formulários.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                Subtitle &amp; Muted · text-xs text-slate-500 / text-slate-400
              </span>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Subtítulo descritivo e metadados secundários.
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                Texto auxiliar / timestamp discreto.
              </p>
            </div>
          </div>
        </WidgetCard>
      </div>

      {/* 2. Superfícies & Containers */}
      <WidgetCard
        title="Superfícies & Containers"
        subtitle="Primitivos Card, WidgetCard e CollapsibleSection"
        icon={<Layers className="h-5 w-5" />}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="space-y-2">
            <Badge variant="neutral" size="sm">
              Card Simples
            </Badge>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Agrupamento Visual Leve
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Container enxuto para blocos internos ou listagens simples com borda <code>slate-200</code> / <code>dark:slate-800</code>.
            </p>
          </Card>

          <WidgetCard
            title="Exemplo de WidgetCard"
            subtitle="Com ícone, subtítulo e ação no cabeçalho"
            icon={<Sparkles className="h-4 w-4" />}
            headerAction={
              <Button
                type="button"
                variant="secondary"
                onClick={() => setLastFeedback('Ação do WidgetCard acionada')}
              >
                Ação
              </Button>
            }
          >
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Container principal para widgets da Home e painéis de dashboard.
            </p>
          </WidgetCard>

          <div className="space-y-3">
            <CollapsibleSection title="Seção Expansível (Aberta por padrão)" defaultOpen>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Conteúdo interno exibido dentro do <code>CollapsibleSection</code> para agrupar detalhes opcionais.
              </p>
            </CollapsibleSection>
            <CollapsibleSection title="Seção Expansível (Recolhida)">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Detalhes adicionais revelados sob demanda.
              </p>
            </CollapsibleSection>
          </div>
        </div>
      </WidgetCard>

      {/* 3. Feedback & Status */}
      <WidgetCard
        title="Feedback & Status"
        subtitle="Pílulas semânticas Badge (6 variantes e 2 tamanhos) e estado vazio EmptyState"
        icon={<Bell className="h-5 w-5" />}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="space-y-4 lg:col-span-6">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Variantes Semânticas (Tamanho md)
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">Neutral</Badge>
                <Badge variant="indigo">Indigo</Badge>
                <Badge variant="emerald" icon={<CheckCircle2 className="h-3 w-3" />}>
                  Emerald
                </Badge>
                <Badge variant="amber" icon={<AlertTriangle className="h-3 w-3" />}>
                  Amber
                </Badge>
                <Badge variant="rose">Rose</Badge>
                <Badge variant="violet">Violet</Badge>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tamanho Compacto (sm)
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral" size="sm">
                  Metadado
                </Badge>
                <Badge variant="indigo" size="sm">
                  Primário
                </Badge>
                <Badge variant="emerald" size="sm">
                  Concluído
                </Badge>
                <Badge variant="amber" size="sm">
                  Pendente
                </Badge>
                <Badge variant="rose" size="sm">
                  Crítico
                </Badge>
                <Badge variant="violet" size="sm">
                  Ritual
                </Badge>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <EmptyState
              icon={<Inbox className="h-5 w-5" />}
              title="Nenhum registro encontrado"
              description="Demonstração do primitivo EmptyState com ícone circular, descrição orientativa e botão de ação."
              actionLabel="Criar Primeiro Registro"
              onAction={() => setLastFeedback('Ação do EmptyState executada')}
            />
          </div>
        </div>
      </WidgetCard>

      {/* 4. Botões & Controles de Formulário */}
      <WidgetCard
        title="Botões & Controles de Formulário"
        subtitle="Button, Field, Textarea, Select, RangeSlider e TagInput interativos"
        icon={<FormInput className="h-5 w-5" />}
      >
        <div className="space-y-6">
          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Variantes de Botão (Button)
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="primary"
                onClick={() => setLastFeedback('Botão Primary clicado')}
              >
                <Plus className="h-4 w-4" />
                Primary
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setLastFeedback('Botão Secondary clicado')}
              >
                Secondary
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => setLastFeedback('Botão Danger clicado')}
              >
                <Trash2 className="h-4 w-4" />
                Danger
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setLastFeedback('Botão Ghost clicado')}
              >
                Ghost
              </Button>
              <Button type="button" variant="primary" disabled>
                Disabled
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field
              id="ds-demo-field"
              label="Campo de Texto (Field)"
              value={fieldValue}
              onChange={(e) => setFieldValue(e.target.value)}
              placeholder="Digite um título..."
            />

            <Select
              id="ds-demo-select"
              label="Seletor Padronizado (Select)"
              value={selectValue}
              onChange={(e) => setSelectValue(e.target.value)}
            >
              <option value="indigo">Indigo — Cor Primária</option>
              <option value="emerald">Emerald — Sucesso</option>
              <option value="amber">Amber — Aviso</option>
              <option value="rose">Rose — Alerta Crítico</option>
              <option value="violet">Violet — Bem-estar</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Textarea
              id="ds-textarea-helper"
              label="Textarea (Estado Normal + Helper Text)"
              value={textareaNormal}
              onChange={(e) => setTextareaNormal(e.target.value)}
              helperText="Suporta forwardRef, label e texto auxiliar acessível."
            />

            <Textarea
              id="ds-textarea-error"
              label="Textarea (Estado de Erro)"
              value={textareaError}
              onChange={(e) => setTextareaError(e.target.value)}
              placeholder="Campo obrigatório não preenchido..."
              error="A descrição clínica é obrigatória para salvar."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="ds-range-slider"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Controle Deslizante (RangeSlider)
                </label>
                <Badge variant="indigo" size="sm">
                  Valor: {sliderValue} / 10
                </Badge>
              </div>
              <RangeSlider
                id="ds-range-slider"
                min={0}
                max={10}
                step={1}
                value={sliderValue}
                onChange={setSliderValue}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Entrada de Tags (TagInput)
              </label>
              <TagInput
                value={tags}
                onChange={setTags}
                placeholder="Digite e pressione Enter..."
              />
            </div>
          </div>
        </div>
      </WidgetCard>

      {/* 5. Identidade & Modais */}
      <WidgetCard
        title="Identidade & Modais"
        subtitle="UserAvatar (tamanhos sm, md, lg, xl, iniciais e fallback) e diálogos Modal / ConfirmDialog"
        icon={<UserCheck className="h-5 w-5" />}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
          <div className="space-y-3 lg:col-span-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Escala de Avatares (UserAvatar)
            </h3>
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex flex-col items-center gap-1">
                <UserAvatar name="Lennon" size="sm" />
                <span className="text-[11px] text-slate-500 dark:text-slate-400">sm</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <UserAvatar name="Lennon Miranda" size="md" />
                <span className="text-[11px] text-slate-500 dark:text-slate-400">md</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <UserAvatar name="Stella" size="lg" />
                <span className="text-[11px] text-slate-500 dark:text-slate-400">lg</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <UserAvatar name="Health Tracker" size="xl" />
                <span className="text-[11px] text-slate-500 dark:text-slate-400">xl</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <UserAvatar name="" size="lg" />
                <span className="text-[11px] text-slate-500 dark:text-slate-400">fallback</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Modais &amp; Diálogos de Confirmação Interativos
            </h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsDemoModalOpen(true)}
              >
                Abrir Modal Padrão
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => setIsDangerConfirmOpen(true)}
              >
                Testar ConfirmDialog (Danger)
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => setIsPrimaryConfirmOpen(true)}
              >
                Testar ConfirmDialog (Primary)
              </Button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={simulateConfirmLoading}
                onChange={(e) => setSimulateConfirmLoading(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Simular estado <code>isLoading</code> nos diálogos de confirmação
            </label>
          </div>
        </div>
      </WidgetCard>

      {/* Modais de Demonstração */}
      <Modal
        open={isDemoModalOpen}
        onClose={() => setIsDemoModalOpen(false)}
        title="Modal Padrão do Design System"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Este modal utiliza superfície <code>bg-white dark:bg-slate-900</code> e bordas <code>border-slate-200 dark:border-slate-800</code> com suporte responsivo mobile bottom-sheet.
          </p>
          <div className="flex justify-end">
            <Button type="button" onClick={() => setIsDemoModalOpen(false)}>
              Fechar Modal
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={isDangerConfirmOpen}
        onClose={() => setIsDangerConfirmOpen(false)}
        onConfirm={() => {
          setLastFeedback('Exclusão confirmada no ConfirmDialog (Danger)');
          setIsDangerConfirmOpen(false);
        }}
        title="Confirmar Exclusão de Registro"
        description="Tem certeza que deseja excluir este item de demonstração? Esta ação utiliza a variante danger do ConfirmDialog."
        confirmLabel="Sim, excluir"
        variant="danger"
        isLoading={simulateConfirmLoading}
      />

      <ConfirmDialog
        open={isPrimaryConfirmOpen}
        onClose={() => setIsPrimaryConfirmOpen(false)}
        onConfirm={() => {
          setLastFeedback('Ação confirmada no ConfirmDialog (Primary)');
          setIsPrimaryConfirmOpen(false);
        }}
        title="Confirmar Conclusão de Etapa"
        description="Deseja concluir esta ação utilizando a variante primary do ConfirmDialog?"
        confirmLabel="Confirmar ação"
        variant="primary"
        isLoading={simulateConfirmLoading}
      />
    </div>
  );
}
