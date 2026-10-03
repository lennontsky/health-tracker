import { createContext, useContext, useState, ReactNode } from 'react';

type SubjectContextType = {
  activeSubjectId: string | undefined;
  setActiveSubjectId: (id: string | undefined) => void;
};

const SubjectContext = createContext<SubjectContextType | undefined>(undefined);

export function SubjectProvider({ children }: { children: ReactNode }) {
  // Inicialmente undefined significa "Mim" (usuário logado) ou sem filtro no backend
  const [activeSubjectId, setActiveSubjectId] = useState<string | undefined>(undefined);

  return (
    <SubjectContext.Provider value={{ activeSubjectId, setActiveSubjectId }}>
      {children}
    </SubjectContext.Provider>
  );
}

export function useSubject() {
  const context = useContext(SubjectContext);
  if (!context) {
    throw new Error('useSubject must be used within a SubjectProvider');
  }
  return context;
}
