import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Shield, CheckCircle, XCircle } from 'lucide-react';
import { getAudits } from '../lib/api';
import { Audit } from '../lib/types';

export default function HistoryPage() {
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAudits()
      .then(setAudits)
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

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Audit History</h1>
        <p className="text-dark-400">View all previous security audits</p>
      </div>

      {audits.length === 0 ? (
        <div className="card text-center py-16">
          <Shield className="w-12 h-12 text-dark-500 mx-auto mb-4" />
          <p className="text-dark-400 mb-4">No audits yet</p>
          <Link to="/upload" className="btn-primary">Run Your First Audit</Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="text-left px-6 py-4">ID</th>
                <th className="text-left px-6 py-4">Date</th>
                <th className="text-left px-6 py-4">Score</th>
                <th className="text-left px-6 py-4">Total Checks</th>
                <th className="text-left px-6 py-4">Passed</th>
                <th className="text-left px-6 py-4">Failed</th>
                <th className="text-left px-6 py-4">Type</th>
                <th className="text-left px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {audits.map((audit) => (
                <tr key={audit.id} className="table-row">
                  <td className="px-6 py-4">
                    <span className="text-dark-300 font-mono">#{audit.id}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-dark-200">
                      <Clock className="w-4 h-4 text-dark-500" />
                      {new Date(audit.created_at).toLocaleDateString()} {new Date(audit.created_at).toLocaleTimeString()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm ${
                        audit.overall_score >= 80 ? 'bg-green-500/10 text-green-400' :
                        audit.overall_score >= 60 ? 'bg-yellow-500/10 text-yellow-400' :
                        'bg-red-500/10 text-red-400'
                      }`}>
                        {audit.overall_score}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-dark-300">{audit.total_checks}</td>
                  <td className="px-6 py-4">
                    <span className="flex items-center gap-1 text-green-400">
                      <CheckCircle className="w-4 h-4" /> {audit.passed_checks}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="flex items-center gap-1 text-red-400">
                      <XCircle className="w-4 h-4" /> {audit.failed_checks}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      audit.is_sample
                        ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                        : 'bg-cyber-500/10 text-cyber-400 border border-cyber-500/20'
                    }`}>
                      {audit.is_sample ? 'Sample' : 'Uploaded'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <Link to={`/audit/${audit.id}`} className="text-cyber-400 hover:text-cyber-300 text-sm font-medium transition-colors">
                      View Report →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
