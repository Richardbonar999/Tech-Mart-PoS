// src/App.jsx
import React, { useState } from 'react';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Sales from './components/Sales';
import Reports from './components/Reports';
import Suppliers from './components/Suppliers';
import Settings from './components/Settings';
import Users from './components/Users';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ContactPage from './components/ContactPage';
import AdminSupportPanel from './components/AdminSupportPanel'; // 👈 IMPORTED
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { InventoryProvider } from './contexts/InventoryContext';
import { SalesProvider } from './contexts/SalesContext';
import { SuppliersProvider } from './contexts/SuppliersContext';
import { AppSettingsProvider } from './contexts/AppSettingsContext';
import { SupportTicketsProvider } from './contexts/SupportTicketsContext'; // 👈 ADDED

function AppContent() {
  const { user, isAuthenticated } = useAuth();
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard />;
      case 'inventory':
        return <Inventory />;
      case 'sales':
        return <Sales />;
      case 'reports':
        return <Reports />;
      case 'suppliers':
        return <Suppliers />;
      case 'users':
        return <Users />;
      case 'settings':
        return <Settings />;
      case 'contact':
        return <ContactPage />;
      case 'support-queries': // 👈 NEW ROUTE
        return <AdminSupportPanel user={user} />; // 👈 PASS USER FOR CONTEXT
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <Header 
        user={user}
        onMenuClick={() => setSidebarOpen(true)}
        setActiveView={setActiveView}
      />
      
      <div className="flex">
        <Sidebar
          activeView={activeView}
          setActiveView={setActiveView}
          userRole={user.role}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        
        <main className="flex-1 lg:ml-64 pt-16">
          <div className="p-4 lg:p-6">
            {renderActiveView()}
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AppSettingsProvider>
      <AuthProvider>
        <InventoryProvider>
          <SalesProvider>
            <SuppliersProvider>
              <SupportTicketsProvider> {/* 👈 WRAPPED HERE */}
                <AppContent />
              </SupportTicketsProvider>
            </SuppliersProvider>
          </SalesProvider>
        </InventoryProvider>
      </AuthProvider>
    </AppSettingsProvider>
  );
}

export default App;