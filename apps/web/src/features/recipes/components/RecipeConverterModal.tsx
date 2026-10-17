import { useState, useId } from 'react';
import {
  convertCookingUnit,
  INGREDIENT_PRESETS,
  type CookingUnit,
} from '@health-tracker/shared';
import { ArrowRightLeft, Check, Copy, Scale } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';

interface RecipeConverterModalProps {
  open: boolean;
  onClose: () => void;
  /** Callback opcional quando aberto a partir de um campo de formulário */
  onApply?: (convertedValue: number, unit: CookingUnit) => void;
}

const UNIT_OPTIONS: { label: string; value: CookingUnit }[] = [
  { label: 'Xícara (cup / 240ml)', value: 'cup' },
  { label: 'Colher de sopa (tbsp / 15ml)', value: 'tbsp' },
  { label: 'Colher de chá (tsp / 5ml)', value: 'tsp' },
  { label: 'Mililitros (ml)', value: 'ml' },
  { label: 'Gramas (g)', value: 'g' },
];

export function RecipeConverterModal({
  open,
  onClose,
  onApply,
}: RecipeConverterModalProps) {
  const [amount, setAmount] = useState<number>(1);
  const [fromUnit, setFromUnit] = useState<CookingUnit>('cup');
  const [toUnit, setToUnit] = useState<CookingUnit>('g');
  const [ingredientPresetId, setIngredientPresetId] = useState<string>('flour_wheat');
  const [copied, setCopied] = useState(false);

  const amountId = useId();
  const fromUnitId = useId();
  const toUnitId = useId();
  const ingredientId = useId();

  const isMassConversion = fromUnit === 'g' || toUnit === 'g';

  const result = convertCookingUnit({
    amount: amount || 0,
    fromUnit,
    toUnit,
    ingredientPresetId: isMassConversion ? ingredientPresetId : null,
  });

  function handleSwapUnits() {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`${result.convertedAmount}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback silencioso caso clipboard não esteja disponível
    }
  }

  function handleApply() {
    if (onApply) {
      onApply(result.convertedAmount, toUnit);
      onClose();
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Conversor de Medidas Culinárias">
      <div className="space-y-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Converta medidas caseiras (xícaras e colheres) para gramas e mililitros com densidade precisa dos principais ingredientes.
        </p>

        {/* Quantidade */}
        <div>
          <label
            htmlFor={amountId}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Quantidade
          </label>
          <input
            id={amountId}
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(Math.max(0, parseFloat(e.target.value) || 0))}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            placeholder="Ex: 1, 0.5, 2..."
          />
        </div>

        {/* Unidades De -> Para com botão de swap */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div>
            <label
              htmlFor={fromUnitId}
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              De
            </label>
            <select
              id={fromUnitId}
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value as CookingUnit)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {UNIT_OPTIONS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>

          <div className="pb-1">
            <button
              type="button"
              onClick={handleSwapUnits}
              title="Inverter unidades"
              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-indigo-400"
            >
              <ArrowRightLeft className="h-4 w-4" />
            </button>
          </div>

          <div>
            <label
              htmlFor={toUnitId}
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Para
            </label>
            <select
              id={toUnitId}
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value as CookingUnit)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {UNIT_OPTIONS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Ingrediente (densidade para conversão com gramas) */}
        {isMassConversion && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 dark:border-indigo-900/40 dark:bg-indigo-950/20">
            <label
              htmlFor={ingredientId}
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-indigo-900 dark:text-indigo-200"
            >
              <Scale className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              Ingrediente de Referência (Densidade)
            </label>
            <select
              id={ingredientId}
              value={ingredientPresetId}
              onChange={(e) => setIngredientPresetId(e.target.value)}
              className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-indigo-800 dark:bg-slate-800 dark:text-slate-100"
            >
              {INGREDIENT_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              A densidade varia pelo ingrediente (ex: 1 xícara de farinha pesa ~120g, enquanto de açúcar pesa ~200g).
            </p>
          </div>
        )}

        {/* Resultado em Destaque */}
        <div className="rounded-xl bg-slate-100 p-4 text-center dark:bg-slate-800/80">
          <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Resultado da Conversão
          </p>
          <div className="mt-1 flex items-baseline justify-center gap-1.5">
            <span
              data-testid="converter-result-value"
              className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400"
            >
              {result.convertedAmount}
            </span>
            <span className="text-base font-semibold text-slate-700 dark:text-slate-300">
              {toUnit}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {result.formulaDescription}
          </p>
        </div>

        {/* Ações */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCopy}
            className="flex items-center gap-1.5"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar Valor
              </>
            )}
          </Button>

          {onApply ? (
            <Button type="button" onClick={handleApply}>
              Aplicar na Receita
            </Button>
          ) : (
            <Button type="button" onClick={onClose}>
              Fechar
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
