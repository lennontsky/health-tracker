const RANGE_OPTIONS = [
  { label: '7 dias', days: 7 },
  { label: '30 dias', days: 30 },
  { label: '90 dias', days: 90 },
] as const;

type DateRangePickerProps = {
  selectedDays: number;
  onChange: (days: number) => void;
};

export function DateRangePicker({ selectedDays, onChange }: DateRangePickerProps) {
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
      {RANGE_OPTIONS.map((option) => (
        <button
          key={option.days}
          type="button"
          onClick={() => onChange(option.days)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            selectedDays === option.days
              ? 'bg-indigo-600 text-white dark:bg-indigo-600'
              : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export { RANGE_OPTIONS };
