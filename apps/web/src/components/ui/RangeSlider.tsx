import { useId } from 'react';

type RangeSliderProps = {
  id?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  className?: string;
};

export function RangeSlider({
  id: explicitId,
  min,
  max,
  step = 1,
  value,
  onChange,
  className = '',
}: RangeSliderProps) {
  const generatedId = useId();
  const id = explicitId || generatedId;

  // Calcula a porcentagem preenchida (0% a 100%)
  const percentage = Math.min(
    100,
    Math.max(0, ((value - min) / (max - min)) * 100)
  );

  return (
    <div className={`relative flex items-center py-2 ${className}`}>
      {/* Trilho base não preenchido: cinza claro no light, cinza escuro/slate-700 no dark */}
      <div className="absolute left-0 right-0 h-2 rounded-full bg-slate-200 transition-colors dark:bg-slate-700" />

      {/* Trilho preenchido (progresso à esquerda): cor índigo */}
      <div
        className="absolute left-0 h-2 rounded-full bg-indigo-600 transition-all pointer-events-none"
        style={{ width: `${percentage}%` }}
      />

      {/* Thumb bolinha personalizada */}
      <div
        className="absolute h-4 w-4 -ml-2 rounded-full bg-indigo-600 shadow-md transition-all pointer-events-none ring-2 ring-white dark:ring-slate-900"
        style={{ left: `${percentage}%` }}
      />

      {/* Input nativo transparente para manter toda a acessibilidade e interação por teclado/mouse */}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="relative z-10 w-full cursor-pointer opacity-0"
      />
    </div>
  );
}
