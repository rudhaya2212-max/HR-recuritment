import React from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const IntegrityBarChart: React.FC<{ data: { name: string; score: number }[] }> = ({ data }) => (
  <div className="h-60 w-full">
    {data.length > 0 ? (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
          <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }} />
          <Bar dataKey="score" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Integrity Score" />
        </BarChart>
      </ResponsiveContainer>
    ) : (
      <div className="h-full flex items-center justify-center text-slate-500 text-sm">
        No offer analytics data yet.
      </div>
    )}
  </div>
);

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#6366f1'];

export const RiskDistributionChart: React.FC<{ data: { name: string; value: number }[] }> = ({ data }) => (
  <div className="h-60 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4}>
          {data.map((_, index) => (
            <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }} />
      </PieChart>
    </ResponsiveContainer>
  </div>
);
