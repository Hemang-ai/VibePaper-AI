import React from 'react';
import { HistoryItem } from '../../types';
import { UserGroupIcon, ChartBarIcon, PhotoIcon, AspectRatioIcon } from '../icons';

interface AdminDashboardProps {
  history: HistoryItem[];
  userCount: number;
}

const AnalyticsCard: React.FC<{ title: string; value: string; icon: React.ReactNode }> = ({ title, value, icon }) => (
  <div className="bg-gray-800 p-6 rounded-lg shadow-lg flex items-center space-x-4">
    <div className="bg-gray-700 p-3 rounded-full">
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-400">{title}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
    </div>
  </div>
);

const TrafficChart: React.FC<{ data: { day: string, visits: number }[] }> = ({ data }) => {
    const maxVisits = Math.max(...data.map(d => d.visits), 0);
    return (
        <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Daily Traffic (Last 7 Days)</h3>
            <div className="flex justify-between items-end h-48 space-x-2">
                {data.map(({ day, visits }) => (
                    <div key={day} className="flex-1 flex flex-col items-center justify-end">
                        <div
                            className="w-3/4 bg-violet-500 rounded-t-sm hover:bg-violet-400 transition-colors"
                            style={{ height: `${(visits / maxVisits) * 100}%` }}
                            title={`${visits} visits`}
                        ></div>
                        <p className="text-xs text-gray-400 mt-2">{day}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};


const AdminDashboard: React.FC<AdminDashboardProps> = ({ history, userCount }) => {
  const totalGenerations = history.length;

  const getPopularRatio = () => {
    if (history.length === 0) return 'N/A';
    // FIX: Type the initial value of reduce to ensure `counts` is correctly typed as Record<string, number>.
    // This resolves the TypeScript error where `a[1]` and `b[1]` in the sort function were not being inferred as numbers.
    const counts = history.reduce((acc, item) => {
      acc[item.aspectRatio] = (acc[item.aspectRatio] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  };

  const mockTrafficData = [
    { day: 'Mon', visits: 150 },
    { day: 'Tue', visits: 230 },
    { day: 'Wed', visits: 224 },
    { day: 'Thu', visits: 218 },
    { day: 'Fri', visits: 135 },
    { day: 'Sat', visits: 147 },
    { day: 'Sun', visits: 260 },
  ];

  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-bold text-center">Admin Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <AnalyticsCard
          title="Total Users"
          value={userCount.toString()}
          icon={<UserGroupIcon className="w-6 h-6 text-violet-400" />}
        />
        <AnalyticsCard
          title="Total Generations"
          value={totalGenerations.toString()}
          icon={<PhotoIcon className="w-6 h-6 text-violet-400" />}
        />
        <AnalyticsCard
          title="Popular Aspect Ratio"
          value={getPopularRatio()}
          icon={<AspectRatioIcon className="w-6 h-6 text-violet-400" />}
        />
         <AnalyticsCard
          title="Live Traffic"
          value="12"
          icon={<ChartBarIcon className="w-6 h-6 text-violet-400" />}
        />
      </div>
      <TrafficChart data={mockTrafficData} />
    </div>
  );
};

export default AdminDashboard;
