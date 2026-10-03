import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DotProps } from 'recharts';
import { getMoodScaleEntry } from '@health-tracker/shared';
import type {
  Activity,
  MedicationLogWithMedication,
  MoodLog,
  SymptomLogWithSymptom,
} from '@health-tracker/shared';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useTheme } from '../../../contexts/ThemeContext';

type MoodTrendChartProps = {
  mood: MoodLog[];
  medications: MedicationLogWithMedication[];
  symptoms: SymptomLogWithSymptom[];
  activities?: Activity[];
};

const MEDICATION_MARKER_Y = -5.6;
const ACTIVITY_MARKER_Y = -5.2;

function formatAxisDate(timestamp: number) {
  return format(new Date(timestamp), 'dd/MM', { locale: ptBR });
}

function formatTooltipDate(timestamp: number) {
  return format(new Date(timestamp), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

function MoodDot(props: DotProps & { payload?: { score: number } }) {
  const { cx, cy, payload } = props;
  if (cx === undefined || cy === undefined || !payload) return null;

  const color = getMoodScaleEntry(payload.score)?.color ?? '#64748b';

  return <circle cx={cx} cy={cy} r={4} fill={color} stroke="#fff" strokeWidth={1} />;
}

export function MoodTrendChart({
  mood,
  medications,
  symptoms,
  activities = [],
}: MoodTrendChartProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const gridColor = isDark ? '#334155' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#94a3b8';
  const refLineColor = isDark ? '#475569' : '#cbd5e1';
  const tooltipBg = isDark ? '#1e293b' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';
  const tooltipTextColor = isDark ? '#f8fafc' : '#0f172a';

  const moodData = mood.map((entry) => ({
    x: new Date(entry.loggedAt).getTime(),
    score: entry.score,
    label: entry.label ?? getMoodScaleEntry(entry.score)?.label,
  }));

  const symptomData = symptoms.map((entry) => ({
    x: new Date(entry.loggedAt).getTime(),
    intensity: entry.intensity,
    name: entry.symptomName,
  }));

  const medicationData = medications.map((entry) => ({
    x: new Date(entry.takenAt).getTime(),
    y: MEDICATION_MARKER_Y,
    name: entry.medicationName,
  }));

  const activityData = activities.map((entry) => ({
    x: new Date(entry.loggedAt).getTime(),
    y: ACTIVITY_MARKER_Y,
    name: entry.title,
    impact: entry.impact,
  }));

  const hasData =
    moodData.length > 0 ||
    symptomData.length > 0 ||
    medicationData.length > 0 ||
    activityData.length > 0;

  if (!hasData) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Nenhum dado no período selecionado. Registre humor, medicamentos, sintomas ou atividades para ver o
        gráfico.
      </p>
    );
  }

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer>
        <ComposedChart margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis
            dataKey="x"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={formatAxisDate}
            tick={{ fontSize: 12, fill: tickColor }}
          />
          <YAxis
            yAxisId="mood"
            domain={[-6, 5]}
            ticks={[-5, -3, -1, 0, 1, 3, 5]}
            tick={{ fontSize: 12, fill: tickColor }}
            width={32}
          />
          <YAxis
            yAxisId="intensity"
            orientation="right"
            domain={[0, 5]}
            tick={{ fontSize: 12, fill: tickColor }}
            width={28}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: tooltipBorder,
              color: tooltipTextColor,
              borderRadius: '8px',
            }}
            labelStyle={{ color: tooltipTextColor }}
            labelFormatter={(value) => formatTooltipDate(Number(value))}
            formatter={(value: number, name: string, item) => {
              if (item.dataKey === 'score') {
                return [`${value > 0 ? '+' : ''}${value} (${item.payload.label ?? ''})`, 'Humor'];
              }
              if (item.dataKey === 'intensity') {
                return [`${value} · ${item.payload.name}`, 'Sintoma'];
              }
              if (item.dataKey === 'y') {
                if (item.payload.impact !== undefined) {
                  const impactLabel =
                    item.payload.impact === 'positive'
                      ? 'Positivo'
                      : item.payload.impact === 'negative'
                      ? 'Negativo'
                      : 'Neutro';
                  return [`${item.payload.name} (${impactLabel})`, 'Atividade'];
                }
                return [item.payload.name, 'Medicamento tomado'];
              }
              return [value, name];
            }}
          />
          <ReferenceLine yAxisId="mood" y={0} stroke={refLineColor} strokeDasharray="4 4" />

          <Line
            yAxisId="mood"
            data={moodData}
            dataKey="score"
            name="Humor"
            stroke="#6366f1"
            strokeWidth={2}
            dot={<MoodDot />}
            connectNulls
            isAnimationActive={false}
          />

          <Scatter
            yAxisId="intensity"
            data={symptomData}
            dataKey="intensity"
            name="Sintomas"
            fill="#dc2626"
          />

          <Scatter
            yAxisId="mood"
            data={medicationData}
            dataKey="y"
            name="Medicamentos"
            fill="#16a34a"
            shape="square"
          />

          <Scatter
            yAxisId="mood"
            data={activityData}
            dataKey="y"
            name="Atividades"
            fill="#8b5cf6"
            shape="diamond"
          />
        </ComposedChart>
      </ResponsiveContainer>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Humor
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Sintomas (intensidade)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 bg-green-600" /> Medicamentos tomados
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 bg-purple-500" /> Atividades
        </span>
      </div>
    </div>
  );
}
