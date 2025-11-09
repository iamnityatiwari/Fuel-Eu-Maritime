import React, { useState, useEffect } from 'react';

interface ComplianceBalance {
  shipId: string;
  year: number;
  cbBefore: number;
  applied: number;
  cbAfter: number;
}

interface BankRecord {
  id: string;
  shipId: string;
  year: number;
  amount: number;
  type: 'BANK' | 'APPLY';
  createdAt: string;
}

const BankingTab: React.FC = () => {
  const [complianceBalance, setComplianceBalance] = useState<ComplianceBalance | null>(null);
  const [bankRecords, setBankRecords] = useState<BankRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [bankAmount, setBankAmount] = useState('');
  const [applyAmount, setApplyAmount] = useState('');
  const [selectedYear, setSelectedYear] = useState('2024');

  useEffect(() => {
    fetchBankingData();
  }, [selectedYear]);

  const fetchBankingData = async () => {
    try {
      setLoading(true);
      const [cbResponse, recordsResponse] = await Promise.all([
        fetch(`http://localhost:3001/compliance/cb?year=${selectedYear}`),
        fetch(`http://localhost:3001/banking/records?year=${selectedYear}`)
      ]);

      if (cbResponse.ok) {
        const cbData = await cbResponse.json();
        setComplianceBalance(cbData);
      }

      if (recordsResponse.ok) {
        const recordsData = await recordsResponse.json();
        setBankRecords(recordsData);
      }
    } catch (error) {
      console.error('Error fetching banking data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBankSurplus = async () => {
    if (!bankAmount || parseFloat(bankAmount) <= 0) {
      alert('Please enter a valid amount to bank');
      return;
    }

    try {
      const response = await fetch('http://localhost:3001/banking/bank', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: parseFloat(bankAmount),
          year: parseInt(selectedYear)
        })
      });

      if (response.ok) {
        alert('Surplus banked successfully!');
        setBankAmount('');
        fetchBankingData();
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error banking surplus:', error);
      alert('Error banking surplus');
    }
  };

  const handleApplyBanked = async () => {
    if (!applyAmount || parseFloat(applyAmount) <= 0) {
      alert('Please enter a valid amount to apply');
      return;
    }

    try {
      const response = await fetch('http://localhost:3001/banking/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: parseFloat(applyAmount),
          year: parseInt(selectedYear)
        })
      });

      if (response.ok) {
        alert('Banked amount applied successfully!');
        setApplyAmount('');
        fetchBankingData();
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error applying banked amount:', error);
      alert('Error applying banked amount');
    }
  };

  const availableBank = bankRecords
    .filter(record => record.type === 'BANK')
    .reduce((sum, record) => sum + record.amount, 0) -
    bankRecords
      .filter(record => record.type === 'APPLY')
      .reduce((sum, record) => sum + Math.abs(record.amount), 0);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Compliance Banking</h2>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="2024">2024</option>
          <option value="2025">2025</option>
        </select>
      </div>

      {/* KPIs */}
      {complianceBalance && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
            <div className="text-blue-800 font-semibold">CB Before</div>
            <div className={`text-2xl font-bold mt-2 ${
              complianceBalance.cbBefore >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {complianceBalance.cbBefore.toLocaleString()} gCO₂e
            </div>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 text-center">
            <div className="text-purple-800 font-semibold">Applied</div>
            <div className="text-2xl font-bold text-purple-600 mt-2">
              {complianceBalance.applied.toLocaleString()} gCO₂e
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <div className="text-green-800 font-semibold">CB After</div>
            <div className={`text-2xl font-bold mt-2 ${
              complianceBalance.cbAfter >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {complianceBalance.cbAfter.toLocaleString()} gCO₂e
            </div>
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 text-center">
            <div className="text-orange-800 font-semibold">Available Bank</div>
            <div className="text-2xl font-bold text-orange-600 mt-2">
              {availableBank.toLocaleString()} gCO₂e
            </div>
          </div>
        </div>
      )}

      {/* Banking Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        {/* Bank Surplus */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Bank Surplus</h3>
          <p className="text-gray-600 text-sm mb-4">
            Bank positive compliance balance for future use
          </p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount to Bank (gCO₂e)
              </label>
              <input
                type="number"
                value={bankAmount}
                onChange={(e) => setBankAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={handleBankSurplus}
              disabled={!complianceBalance || complianceBalance.cbAfter <= 0}
              className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              Bank Surplus
            </button>

            {complianceBalance && complianceBalance.cbAfter <= 0 && (
              <p className="text-red-600 text-sm">
                Cannot bank - no surplus available
              </p>
            )}
          </div>
        </div>

        {/* Apply Banked */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Apply Banked Amount</h3>
          <p className="text-gray-600 text-sm mb-4">
            Use banked surplus to cover current deficit
          </p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount to Apply (gCO₂e)
              </label>
              <input
                type="number"
                value={applyAmount}
                onChange={(e) => setApplyAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={handleApplyBanked}
              disabled={availableBank <= 0}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              Apply Banked Amount
            </button>

            {availableBank <= 0 && (
              <p className="text-red-600 text-sm">
                No banked amount available to apply
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bank Records */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Banking History</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Year
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {bankRecords.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(record.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      record.type === 'BANK' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {record.type === 'BANK' ? 'Bank' : 'Apply'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <span className={record.type === 'BANK' ? 'text-green-600' : 'text-blue-600'}>
                      {record.type === 'BANK' ? '+' : '-'}{Math.abs(record.amount).toLocaleString()} gCO₂e
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {record.year}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {bankRecords.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No banking records found for {selectedYear}.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BankingTab;