import React, { useState, useEffect } from 'react';

interface PoolMember {
  shipId: string;
  cbBefore: number;
  cbAfter: number;
}

interface Pool {
  id: string;
  year: number;
  members: PoolMember[];
  createdAt: string;
}

const PoolingTab: React.FC = () => {
  const [pools, setPools] = useState<Pool[]>([]);
  const [adjustedCB, setAdjustedCB] = useState<{shipId: string, cb: number}[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState('2024');
  const [newPoolMembers, setNewPoolMembers] = useState<string[]>([]);
  const [createPoolLoading, setCreatePoolLoading] = useState(false);

  useEffect(() => {
    fetchPoolingData();
  }, [selectedYear]);

  const fetchPoolingData = async () => {
    try {
      setLoading(true);
      const [poolsResponse, cbResponse] = await Promise.all([
        fetch(`http://localhost:3001/pools?year=${selectedYear}`),
        fetch(`http://localhost:3001/compliance/adjusted-cb?year=${selectedYear}`)
      ]);

      if (poolsResponse.ok) {
        const poolsData = await poolsResponse.json();
        setPools(poolsData);
      }

      if (cbResponse.ok) {
        const cbData = await cbResponse.json();
        setAdjustedCB(cbData);
      }
    } catch (error) {
      console.error('Error fetching pooling data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePool = async () => {
    if (newPoolMembers.length === 0) {
      alert('Please select at least one ship for the pool');
      return;
    }

    setCreatePoolLoading(true);
    try {
      const response = await fetch('http://localhost:3001/pools', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          year: parseInt(selectedYear),
          members: newPoolMembers
        })
      });

      if (response.ok) {
        alert('Pool created successfully!');
        setNewPoolMembers([]);
        fetchPoolingData();
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error creating pool:', error);
      alert('Error creating pool');
    } finally {
      setCreatePoolLoading(false);
    }
  };

  const toggleShipInPool = (shipId: string) => {
    setNewPoolMembers(prev =>
      prev.includes(shipId)
        ? prev.filter(id => id !== shipId)
        : [...prev, shipId]
    );
  };

  const calculatePoolSum = (members: string[]) => {
    return members.reduce((sum, shipId) => {
      const shipCB = adjustedCB.find(cb => cb.shipId === shipId);
      return sum + (shipCB?.cb || 0);
    }, 0);
  };

  const poolSum = calculatePoolSum(newPoolMembers);
  const isValidPool = poolSum >= 0 && newPoolMembers.length > 0;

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
        <h2 className="text-2xl font-bold text-gray-800">Compliance Pooling</h2>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="2024">2024</option>
          <option value="2025">2025</option>
        </select>
      </div>

      {/* Create New Pool */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Create New Pool</h3>
        
        {/* Available Ships */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Available Ships</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {adjustedCB.map((ship) => (
              <div
                key={ship.shipId}
                onClick={() => toggleShipInPool(ship.shipId)}
                className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                  newPoolMembers.includes(ship.shipId)
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{ship.shipId}</span>
                  <span className={`text-sm ${
                    ship.cb >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {ship.cb >= 0 ? '+' : ''}{ship.cb.toLocaleString()} gCO₂e
                  </span>
                </div>
                {newPoolMembers.includes(ship.shipId) && (
                  <div className="text-xs text-blue-600 mt-1">Selected</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Pool Summary */}
        <div className="bg-gray-50 rounded-lg p-4 mb-4">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-sm font-medium text-gray-700">Pool Summary</div>
              <div className="text-sm text-gray-600">
                {newPoolMembers.length} ship(s) selected
              </div>
            </div>
            <div className={`text-lg font-bold ${
              poolSum >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              Total: {poolSum >= 0 ? '+' : ''}{poolSum.toLocaleString()} gCO₂e
            </div>
          </div>
        </div>

        {/* Validation Rules */}
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Pool Validation Rules</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li className={isValidPool ? 'text-green-600' : 'text-red-600'}>
              ✓ Sum of adjusted CB must be ≥ 0
            </li>
            <li>✓ Deficit ships cannot exit worse</li>
            <li>✓ Surplus ships cannot exit negative</li>
          </ul>
        </div>

        <button
          onClick={handleCreatePool}
          disabled={!isValidPool || createPoolLoading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
        >
          {createPoolLoading ? 'Creating Pool...' : 'Create Compliance Pool'}
        </button>

        {!isValidPool && newPoolMembers.length > 0 && (
          <p className="text-red-600 text-sm mt-2">
            Cannot create pool - total compliance balance must be positive
          </p>
        )}
      </div>

      {/* Existing Pools */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Existing Pools</h3>
        
        {pools.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No pools created for {selectedYear}.
          </div>
        ) : (
          <div className="space-y-6">
            {pools.map((pool) => (
              <div key={pool.id} className="border border-gray-200 rounded-lg p-6">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h4 className="font-semibold text-gray-800">Pool {pool.id}</h4>
                    <p className="text-sm text-gray-600">
                      Created {new Date(pool.createdAt).toLocaleDateString()} • {pool.members.length} members
                    </p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                    pool.members.reduce((sum, m) => sum + m.cbAfter, 0) >= 0
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    Pool Sum: {pool.members.reduce((sum, m) => sum + m.cbAfter, 0).toLocaleString()} gCO₂e
                  </div>
                </div>

                {/* Pool Members Table */}
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          Ship ID
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          CB Before
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          CB After
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          Change
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {pool.members.map((member) => (
                        <tr key={member.shipId} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">
                            {member.shipId}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className={member.cbBefore >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {member.cbBefore >= 0 ? '+' : ''}{member.cbBefore.toLocaleString()} gCO₂e
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className={member.cbAfter >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {member.cbAfter >= 0 ? '+' : ''}{member.cbAfter.toLocaleString()} gCO₂e
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className={member.cbAfter >= member.cbBefore ? 'text-green-600' : 'text-red-600'}>
                              {member.cbAfter >= member.cbBefore ? '↗' : '↘'} 
                              {(member.cbAfter - member.cbBefore).toLocaleString()} gCO₂e
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PoolingTab;