import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { DashboardPage } from './pages/DashboardPage';
import { MoodPage } from './pages/MoodPage';
import { MedicationsPage } from './pages/MedicationsPage';
import { SymptomsPage } from './pages/SymptomsPage';
import { SleepPage } from './pages/SleepPage';
import { MealsPage } from './pages/MealsPage';
import { SubstancesPage } from './pages/SubstancesPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { CalendarPage } from './pages/CalendarPage';
import { ListsPage } from './pages/ListsPage';
import { RoutinePage } from './pages/RoutinePage';
import { HabitsPage } from './pages/HabitsPage';
import { FinancePage } from './pages/FinancePage';
import { CyclePage } from './pages/CyclePage';
import { FamilySettingsPage } from './pages/FamilySettingsPage';
import { MemberClinicalProfilePage } from './pages/MemberClinicalProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { PlantsPage } from './pages/PlantsPage';
import { SubjectProvider } from './contexts/SubjectContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { CinematicEffectsProvider } from './contexts/CinematicEffectsContext';
import { CinematicEffectsLayer } from './components/effects/CinematicEffectsLayer';

function App() {
  return (
    <ThemeProvider>
      <CinematicEffectsProvider>
        <SubjectProvider>
          <CinematicEffectsLayer />
          <BrowserRouter>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<HomePage />} />
                <Route path="financeiro" element={<FinancePage />} />
                <Route path="calendario" element={<CalendarPage />} />
                <Route path="rotina" element={<RoutinePage />} />
                <Route path="habitos" element={<HabitsPage />} />
                <Route path="listas" element={<ListsPage />} />
                <Route path="analytics" element={<DashboardPage />} />

                <Route path="ciclo" element={<CyclePage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="humor" element={<MoodPage />} />
                <Route path="medicamentos" element={<MedicationsPage />} />
                <Route path="sintomas" element={<SymptomsPage />} />
                <Route path="sono" element={<SleepPage />} />
                <Route path="refeicoes" element={<MealsPage />} />
                <Route path="substancias" element={<SubstancesPage />} />
                <Route path="consultas" element={<AppointmentsPage />} />
                <Route path="familia" element={<FamilySettingsPage />} />
                <Route path="familia/perfil/:id" element={<MemberClinicalProfilePage />} />
                <Route path="configuracoes" element={<SettingsPage />} />
                <Route path="plantas" element={<PlantsPage />} />
                <Route path="design-system" element={<DesignSystemPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </SubjectProvider>
      </CinematicEffectsProvider>
    </ThemeProvider>
  );
}

export default App;
