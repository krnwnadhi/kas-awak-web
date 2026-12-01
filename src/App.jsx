import React, { useState, Suspense, lazy } from 'react';
import { Box, CircularProgress, Skeleton, Stack } from '@mui/material';
import { ThemeModeProvider } from './context/ThemeModeContext';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import LoginScreen from './components/LoginScreen';
import LayoutShell from './components/LayoutShell';
import DashboardView from './components/DashboardView';
import { PageTransition } from './components/Motion';

const TransactionsView = lazy(() => import('./components/TransactionsView'));
const BudgetsView = lazy(() => import('./components/BudgetsView'));
const InvestmentsView = lazy(() => import('./components/InvestmentsView'));
const EventsView = lazy(() => import('./components/EventsView'));
const ImportExportView = lazy(() => import('./components/ImportExportView'));
const UsersSettingsView = lazy(() => import('./components/UsersSettingsView'));

function ViewFallback() {
  return (
    <Stack spacing={2}>
      <Skeleton variant="rounded" height={36} width={220} />
      <Skeleton variant="rounded" height={280} />
    </Stack>
  );
}

function MainApp() {
  const { currentUser, authChecking } = useFinance();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (authChecking) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <LayoutShell activeTab={activeTab} onChangeTab={setActiveTab}>
      <PageTransition pageKey={activeTab}>
        <Suspense fallback={<ViewFallback />}>
          {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
          {activeTab === 'transactions' && <TransactionsView />}
          {activeTab === 'budgets' && <BudgetsView />}
          {activeTab === 'investments' && <InvestmentsView />}
          {activeTab === 'events' && <EventsView />}
          {activeTab === 'import-export' && <ImportExportView />}
          {activeTab === 'users' && <UsersSettingsView />}
        </Suspense>
      </PageTransition>
    </LayoutShell>
  );
}

export default function App() {
  return (
    <ThemeModeProvider>
      <FinanceProvider>
        <MainApp />
      </FinanceProvider>
    </ThemeModeProvider>
  );
}
