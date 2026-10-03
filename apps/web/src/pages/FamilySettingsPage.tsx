import { PageHeader } from '../components/layout/PageHeader';
import { FamilyList } from '../features/family/components/FamilyList';

export function FamilySettingsPage() {
  return (
    <div>
      <PageHeader
        title="Configurações da Família"
        description="Gerencie os membros adultos e os dependentes (crianças/pets) da sua família."
      />
      
      <FamilyList />
    </div>
  );
}
