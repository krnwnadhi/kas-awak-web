import React, { useState } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { theme } from './theme';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import LoginScreen from './components/LoginScreen';
import LayoutShell from './components/LayoutShell';
import DashboardView from './components/DashboardView';
import TransactionsView from './components/TransactionsView';
import InvestmentsView from './components/InvestmentsView';
import EventsView from './components/EventsView';
import ImportExportView from './components/ImportExportView';
import UsersSettingsView from './components/UsersSettingsView';

function MainApp() {
  const { currentUser } = useFinance();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <LayoutShell activeTab={activeTab} onChangeTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
      {activeTab === 'transactions' && <TransactionsView />}
      {activeTab === 'investments' && <InvestmentsView />}
      {activeTab === 'events' && <EventsView />}
      {activeTab === 'import-export' && <ImportExportView />}
      {activeTab === 'users' && <UsersSettingsView />}
    </LayoutShell>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <FinanceProvider>
        <MainApp />
      </FinanceProvider>
    </ThemeProvider>
  );
}
