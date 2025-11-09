import React, { useState } from 'react';
import RoutesTab from './tabs/RoutesTab';
import CompareTab from './tabs/CompareTab';
import BankingTab from './tabs/BankingTab';
import PoolingTab from './tabs/PoolingTab';

export type TabType = 'routes' | 'compare' | 'banking' | 'pooling';

const ComplianceDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('routes');

  const tabs = [
    { id: 'routes' as TabType, label: 'Routes', icon: '🛳️' },
    { id: 'compare' as TabType, label: 'Compare', icon: '📊' },
    { id: 'banking' as TabType, label: 'Banking', icon: '🏦' },
    { id: 'pooling' as TabType, label: 'Pooling', icon: '🤝' },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'routes':
        return <RoutesTab />;
      case 'compare':
        return <CompareTab />;
      case 'banking':
        return <BankingTab />;
      case 'pooling':
        return <PoolingTab />;
      default:
        return <RoutesTab />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Fuel EU Maritime Compliance
          </h1>
          <p className="text-lg text-gray-600">
            Monitor and manage your fleet's compliance with EU maritime fuel regulations
          </p>
        </div>
        
        {/* Tab Navigation */}
        <div className="bg-white rounded-xl shadow-lg mb-8">
          <nav className="flex overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-4 px-6 min-w-max border-b-2 font-semibold text-sm transition-all ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          {renderTabContent()}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-gray-500 text-sm">
          <p>Fuel EU Maritime Compliance Module • Built with React + TypeScript + TailwindCSS</p>
        </div>
      </div>
    </div>
  );
};

export default ComplianceDashboard;