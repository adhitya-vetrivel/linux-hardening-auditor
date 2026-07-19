import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, CheckCircle, AlertTriangle, XCircle, TrendingUp, FileSearch, Clock } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { getDashboard } from '../lib/api';
import { DashboardStats } from '../lib/types';

function ScoreRing({ score }: { score: number }) {
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  const rating = score >= 90 ? 'Excellent' : score >= 75 ? 'Good' : score >= 50 ? 'Needs Improvement' : 'Poor';

  return (
    <div className="relative flex flex-col items-center">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#1e293b" strokeWidth="8" />
        <circle
          cx="60" cy="60" r={radius} fill="none" stroke={color}
          strokeWidth="8" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          transform="rotate(-90 60 60)" className="score-ring"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-white">{score}</span>
        <span className="text-xs text-dark-400">out of 100</span>
      </div>
      <p className="mt-3 text-sm font-semibold" style={{ color }}>{rating}</p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <div className="card-hover">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center`} style={{ backgroundColor: `${color}20` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <div>
          <p className="text-2xl font-bold text-white">{value}</p>
          <p className="text-sm text-dark-400">{label}</p>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-2 border-cyber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!stats || stats.total_checks === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center py-20">
          <Shield className="w-16 h-16 text-cyber-500 mx-auto mb-6 opacity-50" />
          <h1 className="text-3xl font-bold text-white mb-4">Linux Hardening Auditor</h1>
          <p className="text-dark-400 mb-8 max-w-md mx-auto">
            Upload Linux configuration files to perform a security audit, or explore with sample insecure configurations.
          </p>
          <div className="flex gap-4 justify-center">
            <Link to="/upload" className="btn-primary">
              Upload Files
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const riskData = Object.entries(stats.risk_distribution)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }));

  const riskColors: Record<string, string> = {
    Critical: '#ef4444',
    High: '#f97316',
    Medium: '#eab308',
    Low: '#3b82f6',
    Info: '#6b7280',
    Pass: '#22c55e',
  };

  const categoryData = Object.entries(stats.category_breakdown).map(([name, data]) => ({
    name,
    Passed: data.passed,
    Failed: data.failed,
    Warnings: data.warnings,
  }));

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Security Dashboard</h1>
        <p className="text-dark-400">Latest audit overview and security metrics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card flex items-center justify-center">
          <ScoreRing score={stats.overall_score} />
        </div>
        <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={FileSearch} label="Total Checks" value={stats.total_checks} color="#3b82f6" />
          <StatCard icon={CheckCircle} label="Passed" value={stats.passed_checks} color="#22c55e" />
          <StatCard icon={AlertTriangle} label="Warnings" value={stats.warning_checks} color="#f59e0b" />
          <StatCard icon={XCircle} label="Failed" value={stats.failed_checks} color="#ef4444" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cyber-500" />
            Risk Distribution
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={riskData} dataKey="value" nameKey="name"
                cx="50%" cy="50%" outerRadius={80} innerRadius={40}
                paddingAngle={2}
              >
                {riskData.map((entry) => (
                  <Cell key={entry.name} fill={riskColors[entry.name] || '#6b7280'} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                itemStyle={{ color: '#e2e8f0' }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-cyber-500" />
            Category Breakdown
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={categoryData} layout="vertical">
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} width={80} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                itemStyle={{ color: '#e2e8f0' }}
              />
              <Legend />
              <Bar dataKey="Passed" fill="#22c55e" radius={[0, 4, 4, 0]} />
              <Bar dataKey="Warnings" fill="#eab308" radius={[0, 4, 4, 0]} />
              <Bar dataKey="Failed" fill="#ef4444" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {stats.recent_audits.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-cyber-500" />
            Recent Audits
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="table-header">
                  <th className="text-left px-4 py-3">Date</th>
                  <th className="text-left px-4 py-3">Score</th>
                  <th className="text-left px-4 py-3">Checks</th>
                  <th className="text-left px-4 py-3">Critical</th>
                  <th className="text-left px-4 py-3">Type</th>
                  <th className="text-left px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_audits.map((audit) => (
                  <tr key={audit.id} className="table-row">
                    <td className="px-4 py-3 text-dark-200">
                      {new Date(audit.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${
                        audit.overall_score >= 80 ? 'text-green-400' :
                        audit.overall_score >= 60 ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                        {audit.overall_score}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-dark-300">{audit.total_checks}</td>
                    <td className="px-4 py-3 text-red-400">{audit.failed_checks}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        audit.is_sample ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-cyber-500/10 text-cyber-400 border border-cyber-500/20'
                      }`}>
                        {audit.is_sample ? 'Sample' : 'Uploaded'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/audit/${audit.id}`} className="text-cyber-400 hover:text-cyber-300 text-sm font-medium">
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
