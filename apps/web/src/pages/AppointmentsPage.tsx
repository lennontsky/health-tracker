import { PageHeader } from '../components/layout/PageHeader';
import { AppointmentList } from '../components/appointments/AppointmentList';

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
