import { createContext, useContext, useState, ReactNode } from 'react';

type SubjectContextType = {
  activeSubjectId: string | undefined;
  setActiveSubjectId: (id: string | undefined) => void;
};

const STORAGE_KEY = 'health_tracker_active_subject_id';

const SubjectContext = createContext<SubjectContextType | undefined>(undefined);

export function SubjectProvider({ children }: { children: ReactNode }) {
  const [activeSubjectId, setActiveSubjectIdState] = useState<string | undefined>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved || undefined;
  });

  const setActiveSubjectId = (id: string | undefined) => {
    setActiveSubjectIdState(id);
    if (id) {
      localStorage.setItem(STORAGE_KEY, id);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  return (
    <SubjectContext.Provider value={{ activeSubjectId, setActiveSubjectId }}>
      {children}
    </SubjectContext.Provider>
  );
}

export function useSubject() {
  const context = useContext(SubjectContext);
  if (!context) {
    return {
      activeSubjectId: undefined,
      setActiveSubjectId: () => {},
    };
  }
  return context;
}
