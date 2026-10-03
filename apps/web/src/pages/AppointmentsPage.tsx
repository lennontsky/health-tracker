import { PageHeader } from '../components/layout/PageHeader';
import { AppointmentList } from '../features/appointments/components/AppointmentList';

export function AppointmentsPage() {
  return (
    <div>
      <PageHeader
        title="Consultas médicas"
        description="Agende consultas futuras e registre o que foi conversado nas realizadas"
      />

      <AppointmentList />
    </div>
  );
}
