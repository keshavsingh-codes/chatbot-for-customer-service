import React, { useState } from 'react';
import Storefront from './components/Storefront/Storefront';
import ChatWidget from './components/ChatWidget/ChatWidget';
import AdminDashboard from './components/AdminDashboard/AdminDashboard';
import ChatInterface from './components/ChatInterface/ChatInterface';

function App() {
  const [currentView, setCurrentView] = useState('store'); // 'store', 'admin', 'standalone_chat'

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navigation Switcher for Demo Navigation */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: '#12101A',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '8px 16px',
        zIndex: 1000,
        flexShrink: 0
      }}>
        <div style={{ fontSize: '12px', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></span>
          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>ShopSphere Support System</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            onClick={() => setCurrentView('store')} 
            style={{
              background: currentView === 'store' ? '#8B5CF6' : 'transparent',
              color: '#F3F4F6',
              border: currentView === 'store' ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
              padding: '6px 12px',
              borderRadius: '4px',
              fontSize: '11px',
              cursor: 'pointer',
              fontWeight: 500,
              transition: 'all 0.2s ease'
            }}
          >
            Storefront + Chat Widget
          </button>
          <button 
            onClick={() => setCurrentView('standalone_chat')} 
            style={{
              background: currentView === 'standalone_chat' ? '#8B5CF6' : 'transparent',
              color: '#F3F4F6',
              border: currentView === 'standalone_chat' ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
              padding: '6px 12px',
              borderRadius: '4px',
              fontSize: '11px',
              cursor: 'pointer',
              fontWeight: 500,
              transition: 'all 0.2s ease'
            }}
          >
            Standalone Support Center
          </button>
          <button 
            onClick={() => setCurrentView('admin')} 
            style={{
              background: currentView === 'admin' ? '#8B5CF6' : 'transparent',
              color: '#F3F4F6',
              border: currentView === 'admin' ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
              padding: '6px 12px',
              borderRadius: '4px',
              fontSize: '11px',
              cursor: 'pointer',
              fontWeight: 500,
              transition: 'all 0.2s ease'
            }}
          >
            Admin Console
          </button>
        </div>
      </div>

      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {currentView === 'store' && (
          <>
            <Storefront onToggleAdmin={() => setCurrentView('admin')} />
            <ChatWidget />
          </>
        )}
        {currentView === 'admin' && (
          <AdminDashboard onBackToStore={() => setCurrentView('store')} />
        )}
        {currentView === 'standalone_chat' && (
          <ChatInterface />
        )}
      </div>
    </div>
  );
}

export default App;
