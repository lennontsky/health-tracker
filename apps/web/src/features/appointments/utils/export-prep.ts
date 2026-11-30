import type { AppointmentDetail } from '@health-tracker/shared';
import { formatAppointmentInterval } from './duration';

export function formatAppointmentPrepAsText(appointment: AppointmentDetail): string {
  const header = `${appointment.specialty} — ${appointment.professionalName}`;
  const schedule = formatAppointmentInterval(appointment.appointmentAt, appointment.endTime);
  const lines: string[] = [header, schedule, ''];

  if (appointment.prepSections.length === 0) {
    if (appointment.preNotes?.trim()) {
      lines.push('Anotações pré-consulta');
      lines.push(appointment.preNotes.trim());
    } else {
      lines.push('(Sem tópicos no roteiro)');
    }
    return lines.join('\n').trim();
  }

  for (const section of appointment.prepSections) {
    lines.push(section.title);
    if (section.items.length === 0) {
      lines.push('  (sem tópicos)');
    } else {
      for (const item of section.items) {
        const mark = item.isChecked ? '[x]' : '[ ]';
        const noteSuffix = item.note ? ` — ${item.note}` : '';
        lines.push(`- ${mark} ${item.label}${noteSuffix}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback para execCommand em contextos sem permissão de clipboard API
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  document.body.removeChild(textarea);
  return copied;
}
