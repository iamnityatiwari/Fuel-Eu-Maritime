import React, { useState, useEffect } from 'react';

interface ComparisonResult {
  routeId: string;
  baselineIntensity: number;
  comparisonIntensity: number;
  percentDiff: number;
  compliant: boolean;
}

const CompareTab: React.FC = () => {
  const [comparisonData, setComparisonData] = useState<ComparisonResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [targetIntensity] = useState(89.3368); // 2% below 91.16

  useEffect(() => {
    fetchComparisonData();
  }, []);

  const fetchComparisonData = async () => {
    try {
      const response = await fetch('http://localhost:3001/routes/comparison');
      const data = await response.json();
      setComparisonData(data);
    } catch (error) {
      console.error('Error fetching comparison data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Compliance Comparison</h2>
        <p className="text-gray-600">
          Compare routes against baseline and target intensity of {targetIntensity} gCO₂e/MJ
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <div className="text-green-800 font-semibold text-lg">Compliant Routes</div>
          <div className="text-3xl font-bold text-green-900 mt-2">
            {comparisonData.filter(item => item.compliant).length}
          </div>
          <div className="text-green-700 text-sm mt-1">Meeting targets</div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="text-red-800 font-semibold text-lg">Non-Compliant Routes</div>
          <div className="text-3xl font-bold text-red-900 mt-2">
            {comparisonData.filter(item => !item.compliant).length}
          </div>
          <div className="text-red-700 text-sm mt-1">Above targets</div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="text-blue-800 font-semibold text-lg">Average Difference</div>
          <div className="text-3xl font-bold text-blue-900 mt-2">
            {comparisonData.length > 0 
              ? (comparisonData.reduce((sum, item) => sum + item.percentDiff, 0) / comparisonData.length).toFixed(2)
              : '0.00'}%
          </div>
          <div className="text-blue-700 text-sm mt-1">vs Baseline</div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Route ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Baseline Intensity
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Comparison Intensity
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                % Difference
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Target (89.34)
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {comparisonData.map((item) => (
              <tr key={item.routeId} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {item.routeId}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {item.baselineIntensity.toFixed(2)} gCO₂e/MJ
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {item.comparisonIntensity.toFixed(2)} gCO₂e/MJ
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={item.percentDiff <= 0 ? 'text-green-600' : 'text-red-600'}>
                    {item.percentDiff > 0 ? '+' : ''}{item.percentDiff.toFixed(2)}%
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {targetIntensity.toFixed(2)} gCO₂e/MJ
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    item.compliant 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {item.compliant ? '✅ Compliant' : '❌ Non-Compliant'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Chart Section */}
      <div className="mt-8 p-6 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">GHG Intensity Comparison</h3>
        <div className="space-y-3">
          {comparisonData.map((item) => (
            <div key={item.routeId} className="flex items-center">
              <div className="w-32 text-sm font-medium text-gray-700">{item.routeId}</div>
              <div className="flex-1 bg-gray-200 rounded-full h-4">
                <div
                  className={`h-4 rounded-full ${
                    item.compliant ? 'bg-green-500' : 'bg-red-500'
                  }`}
                  style={{
                    width: `${Math.min(100, (item.comparisonIntensity / 100) * 100)}%`
                  }}
                ></div>
              </div>
              <div className="w-20 text-sm text-gray-600 text-right">
                {item.comparisonIntensity.toFixed(1)}
              </div>
            </div>
          ))}
          {/* Target Line */}
          <div className="flex items-center mt-4 pt-4 border-t border-gray-300">
            <div className="w-32 text-sm font-medium text-blue-700">Target</div>
            <div className="flex-1 relative">
              <div className="border-t-2 border-dashed border-blue-500 absolute top-1/2 w-full"></div>
            </div>
            <div className="w-20 text-sm text-blue-700 text-right">{targetIntensity.toFixed(1)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompareTab;