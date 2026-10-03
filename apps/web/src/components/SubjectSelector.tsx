import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api-client';
import { useSubject } from '../contexts/SubjectContext';

type Member = { id: string; name: string; role: string };
type Dependent = { id: string; name: string; type: string };

type FamilyResponse = {
  members: Member[];
  dependents: Dependent[];
};

export function SubjectSelector() {
  const { activeSubjectId, setActiveSubjectId } = useSubject();

  const { data, isLoading } = useQuery<FamilyResponse>({
    queryKey: ['family-members'],
    queryFn: async () => {
      return await api.get<FamilyResponse>('/api/family/members-and-dependents');
    },
  });

  if (isLoading || !data) return <div className="text-sm text-gray-500">Carregando perfis...</div>;

  return (
    <div className="flex items-center space-x-2 bg-white p-2 rounded shadow-sm border border-gray-200">
      <label htmlFor="subject-select" className="text-sm font-medium text-gray-700">
        Perfil:
      </label>
      <select
        id="subject-select"
        value={activeSubjectId || ''}
        onChange={(e) => setActiveSubjectId(e.target.value === '' ? undefined : e.target.value)}
        className="text-sm border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
      >
        <option value="">Mim</option>
        {data.members.filter(m => m.id !== '00000000-0000-0000-0000-000000000001').map((member) => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
        {data.dependents.map((dep) => (
          <option key={dep.id} value={dep.id}>
            {dep.name} ({dep.type === 'pet' ? 'Pet' : 'Filho'})
          </option>
        ))}
      </select>
    </div>
  );
}
