import { useState } from 'react';
import { QueueProvider } from './context/QueueContext';
import { TopBar } from './components/TopBar';
import { PageTab } from './types';
import Home from './pages/Home';
import ReceptionDesk from './pages/ReceptionDesk';
import PatientTracker from './pages/PatientTracker';
import TvDisplay from './pages/TvDisplay';

function App() {
  const [activeTab, setActiveTab] = useState<PageTab>(() => {
    const saved = localStorage.getItem('flowcare_active_tab');
    return (saved as PageTab) || 'home';
  });

  const handleSetActiveTab = (tab: PageTab) => {
    setActiveTab(tab);
    localStorage.setItem('flowcare_active_tab', tab);
  };

  const renderPage = () => {
    switch (activeTab) {
      case 'home':
        return <Home setActiveTab={handleSetActiveTab} />;
      case 'reception':
        return <ReceptionDesk />;
      case 'tracker':
        return <PatientTracker />;
      case 'tv':
        return <TvDisplay setActiveTab={handleSetActiveTab} />;
      default:
        return <Home setActiveTab={handleSetActiveTab} />;
    }
  };

  return (
    <QueueProvider>
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans antialiased text-[#0F172A]">
        {/* Render TopBar only on non-TV screens */}
        {activeTab !== 'tv' && (
          <TopBar activeTab={activeTab} setActiveTab={handleSetActiveTab} />
        )}
        
        {/* Main Content Area */}
        <main className={`flex-1 flex flex-col ${activeTab === 'tv' ? 'p-0' : 'p-4 lg:p-8 max-w-7xl w-full mx-auto'}`}>
          {renderPage()}
        </main>
      </div>
    </QueueProvider>
  );
}

export default App;
