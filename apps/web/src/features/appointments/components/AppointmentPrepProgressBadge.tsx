import type { AppointmentPrepSummary } from '@health-tracker/shared';
import { CheckSquare } from 'lucide-react';
import { Badge, type BadgeSize } from '../../../components/ui/Badge';

type AppointmentPrepProgressBadgeProps = {
  summary?: AppointmentPrepSummary | null;
  size?: BadgeSize;
  className?: string;
};

export function AppointmentPrepProgressBadge({
  summary,
  size = 'sm',
  className = '',
}: AppointmentPrepProgressBadgeProps) {
  if (!summary || summary.totalItems <= 0) {
    return null;
  }

  const isComplete = summary.checkedItems === summary.totalItems;

  return (
    <Badge
      variant={isComplete ? 'emerald' : 'indigo'}
      size={size}
      icon={<CheckSquare className="h-3 w-3" />}
      className={className}
      data-testid="appointment-prep-progress-badge"
    >
      Roteiro: {summary.checkedItems}/{summary.totalItems}
    </Badge>
  );
}
