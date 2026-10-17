import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Pill,
  Plus,
  Stethoscope,
} from 'lucide-react';
import { DEFAULT_USER_ID } from '@health-tracker/shared';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { UserAvatar } from '../components/ui/UserAvatar';
import { formatDateTime } from '../lib/date';
import { useFamily } from '../features/family/hooks/useFamily';
import {
  useBiometrics,
  useDeleteBiometricLog,
} from '../features/biometrics/hooks/useBiometrics';
import { BiometricFormModal } from '../features/biometrics/components/BiometricFormModal';
import { BiometricHistoryTable } from '../features/biometrics/components/BiometricHistoryTable';
import { useMedications } from '../features/medications/hooks/useMedications';
import { useAppointments } from '../features/appointments/hooks/useAppointments';

export function MemberClinicalProfilePage() {
  const { id } = useParams<{ id: string }>();
  const subjectId = id || DEFAULT_USER_ID;

  const [biometricModalOpen, setBiometricModalOpen] = useState(false);

  const { data: familyData } = useFamily();
  const { data: biometricLogs = [], isLoading: loadingBiometrics } =
    useBiometrics(subjectId);
  const deleteBiometricLog = useDeleteBiometricLog();

  const { data: medications = [], isLoading: loadingMedications } =
    useMedications(subjectId);
  const { data: appointments = [], isLoading: loadingAppointments } =
    useAppointments(undefined, subjectId);

  const member = familyData?.members.find((m) => m.id === subjectId);
  const dependent = familyData?.dependents.find((d) => d.id === subjectId);

  const profileName = member?.name ?? dependent?.name ?? 'Membro da Família';
  const profileAvatar = member?.avatarUrl ?? dependent?.avatarUrl ?? null;
  const profileBadge = member
    ? member.role === 'admin'
      ? 'Admin'
      : 'Membro'
    : dependent
      ? dependent.type === 'child'
        ? 'Criança'
        : 'Pet'
      : 'Paciente';

  const scheduledAppointments = appointments.filter(
    (app) => app.status === 'scheduled',
  );
  const completedAppointments = appointments.filter(
    (app) => app.status === 'completed',
  );

  return (
    <div className="space-y-8">
      {/* Navegação e Cabeçalho da Ficha Clínica */}
      <div className="space-y-4">
        <Link
          to="/familia"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Configurações da Família
        </Link>

        <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <UserAvatar name={profileName} avatarUrl={profileAvatar} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  Ficha Clínica — {profileName}
                </h1>
                <span className="inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {profileBadge}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Prontuário consolidado de evolução biométrica, prescrições ativas e histórico de consultas.
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => setBiometricModalOpen(true)}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" />
            Registrar Biometria
          </Button>
        </Card>
      </div>

      {/* Seção 1: Evolução Biométrica */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              Evolução Biométrica
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acompanhamento de peso, altura e índice de massa corporal (IMC).
            </p>
          </div>
        </div>

        <BiometricHistoryTable
          logs={biometricLogs}
          isLoading={loadingBiometrics}
          onDelete={(logId) => deleteBiometricLog.mutate(logId)}
        />
      </section>

      {/* Seção 2: Resumo Médico (Prescrições Ativas & Consultas) */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Resumo Médico
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Visão rápida dos medicamentos em uso e das consultas médicas vinculadas a este perfil.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Card: Prescrições Ativas */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <Pill className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Prescrições Ativas ({medications.length})
                </h3>
              </div>
              <Link
                to="/medicamentos"
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Ver todos
              </Link>
            </div>

            {loadingMedications ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Carregando medicamentos...
              </p>
            ) : medications.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Nenhuma prescrição ativa cadastrada para este perfil.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {medications.map((med) => (
                  <li
                    key={med.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {med.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Dosagem: {med.dosage} • {med.dosesPerDay}x ao dia
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {med.scheduledTime}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Card: Consultas Médicas (Próximas e Últimas) */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                  <Stethoscope className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Consultas Médicas ({appointments.length})
                </h3>
              </div>
              <Link
                to="/consultas"
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Ver agenda médica
              </Link>
            </div>

            {loadingAppointments ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Carregando consultas...
              </p>
            ) : appointments.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Nenhuma consulta médica registrada para este perfil.
              </p>
            ) : (
              <div className="space-y-4">
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Próximas Consultas ({scheduledAppointments.length})
                  </h4>
                  {scheduledAppointments.length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Nenhuma consulta agendada.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {scheduledAppointments.slice(0, 3).map((app) => (
                        <li
                          key={app.id}
                          className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {app.specialty}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                              <Calendar className="h-3 w-3" />
                              {formatDateTime(app.appointmentAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                            {app.professionalName}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Últimas Realizadas ({completedAppointments.length})
                  </h4>
                  {completedAppointments.length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Nenhuma consulta concluída no histórico.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {completedAppointments.slice(0, 3).map((app) => (
                        <li
                          key={app.id}
                          className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              {app.specialty}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {formatDateTime(app.appointmentAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                            {app.professionalName}
                          </p>
                          {app.postNotes && (
                            <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                              {app.postNotes}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>
      </section>

      <BiometricFormModal
        open={biometricModalOpen}
        onClose={() => setBiometricModalOpen(false)}
        subjectId={subjectId}
      />
    </div>
  );
}
