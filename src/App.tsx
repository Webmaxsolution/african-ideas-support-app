import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext.js';
import { SocketProvider } from './context/SocketContext.js';
import { ToastProvider } from './context/ToastContext.js';
import { Sidebar } from './components/layout/Sidebar.js';
import { Topbar } from './components/layout/Topbar.js';
import { WhatsAppSimulatorModal } from './components/integrations/WhatsAppSimulatorModal.js';

// Pages
import { DashboardPage } from './pages/DashboardPage.js';
import { ConversationsPage } from './pages/ConversationsPage.js';
import { ContactsPage } from './pages/ContactsPage.js';
import { TicketsPage } from './pages/TicketsPage.js';
import { QuickRepliesPage } from './pages/QuickRepliesPage.js';
import { BroadcastsPage } from './pages/BroadcastsPage.js';
import { AnalyticsPage } from './pages/AnalyticsPage.js';
import { TeamPage } from './pages/TeamPage.js';
import { ActivityLogPage } from './pages/ActivityLogPage.js';
import { IntegrationsPage } from './pages/IntegrationsPage.js';
import { SettingsPage } from './pages/SettingsPage.js';

export const AppContent: React.FC = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [targetConversationId, setTargetConversationId] = useState<string | null>(null);
  const [showSimulator, setShowSimulator] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = async () => {
    try {
      const res = await (await import('./services/api.js')).api.getConversations();
      if (res.success) {
        const totalUnread = res.conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);
        setUnreadCount(totalUnread);
      }
    } catch {
      // ignore
    }
  };

  React.useEffect(() => {
    fetchUnreadCount();
  }, [currentTab]);

  const handleNavigateToConversation = (convId: string) => {
    setTargetConversationId(convId);
    setCurrentTab('conversations');
  };

  const handleStartChatWithContact = (contactId: string) => {
    setCurrentTab('conversations');
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 font-sans">
      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          setCurrentTab(tab);
          if (tab !== 'conversations') {
            setTargetConversationId(null);
          }
        }}
        unreadConversationsCount={unreadCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar
          onOpenSimulator={() => setShowSimulator(true)}
          onNavigateToTab={(tab) => setCurrentTab(tab)}
        />

        <main className="flex-1 overflow-y-auto bg-slate-50">
          {currentTab === 'dashboard' && (
            <DashboardPage
              onNavigateToConversation={handleNavigateToConversation}
              onOpenSimulator={() => setShowSimulator(true)}
              onNavigateToTab={(tab) => setCurrentTab(tab)}
            />
          )}

          {currentTab === 'conversations' && (
            <ConversationsPage
              initialConversationId={targetConversationId}
              onOpenSimulator={() => setShowSimulator(true)}
            />
          )}

          {currentTab === 'contacts' && (
            <ContactsPage onStartChat={handleStartChatWithContact} />
          )}

          {currentTab === 'tickets' && <TicketsPage />}

          {currentTab === 'quick-replies' && <QuickRepliesPage />}

          {currentTab === 'broadcasts' && <BroadcastsPage />}

          {currentTab === 'analytics' && <AnalyticsPage />}

          {currentTab === 'team' && <TeamPage />}

          {currentTab === 'activity-log' && <ActivityLogPage />}

          {currentTab === 'integrations' && (
            <IntegrationsPage onOpenSimulator={() => setShowSimulator(true)} />
          )}

          {currentTab === 'settings' && <SettingsPage />}
        </main>
      </div>

      {/* Global WhatsApp Inbound Simulator Sandbox */}
      <WhatsAppSimulatorModal
        isOpen={showSimulator}
        onClose={() => setShowSimulator(false)}
        onMessageSent={() => {
          // Can optionally redirect to inbox
        }}
      />
    </div>
  );
};

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SocketProvider>
          <AppContent />
        </SocketProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
