
import React from 'react';
import { QueueStats, AIInsights } from '../types';
import { TrendingUp, TrendingDown, Minus, Clock, Users, Zap } from 'lucide-react';

interface Props {
  stats: QueueStats;
  insights: AIInsights | null;
}

export const StatsCards: React.FC<Props> = ({ stats, insights }) => {
  const TrendIcon = () => {
    if (insights?.trend === 'up') return <TrendingUp className="text-red-500 w-5 h-5" />;
    if (insights?.trend === 'down') return <TrendingDown className="text-green-500 w-5 h-5" />;
    return <Minus className="text-gray-400 w-5 h-5" />;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
        <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600">
          <Clock size={24} />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Avg. Duration</p>
          <h3 className="text-xl font-bold text-slate-800">{stats.averageDuration} mins</h3>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
        <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
          <Users size={24} />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Wait Time</p>
          <h3 className="text-xl font-bold text-slate-800">~{Math.round(stats.currentWaitTime)} mins</h3>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
        <div className="bg-amber-50 p-3 rounded-xl text-amber-600">
          <TrendIcon />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Queue Flow</p>
          <h3 className="text-xl font-bold text-slate-800 capitalize">{insights?.trend || 'Stable'}</h3>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
        <div className="bg-purple-50 p-3 rounded-xl text-purple-600">
          <Zap size={24} />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Completed</p>
          <h3 className="text-xl font-bold text-slate-800">{stats.totalCompleted}</h3>
        </div>
      </div>
    </div>
  );
};
