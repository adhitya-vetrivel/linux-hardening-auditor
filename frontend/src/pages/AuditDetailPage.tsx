import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Shield, CheckCircle, AlertTriangle, XCircle, Info, Eye } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { getAudit, getReportUrl } from '../lib/api';
import { AuditDetail, Finding, UploadedFile } from '../lib/types';
import ConfigViewer from '../components/ConfigViewer';

const severityConfig: Record<string, { icon: any; color: string; className: string; label: string }> = {
  critical: { icon: XCircle, color: '#ef4444', className: 'severity-critical', label: 'Critical' },
  high: { icon: AlertTriangle, color: '#f97316', className: 'severity-high', label: 'High' },
  medium: { icon: AlertTriangle, color: '#eab308', className: 'severity-medium', label: 'Medium' },
  low: { icon: Info, color: '#3b82f6', className: 'severity-low', label: 'Low' },
  info: { icon: Info, color: '#6b7280', className: 'severity-info', label: 'Info' },
  pass: { icon: CheckCircle, color: '#22c55e', className: 'severity-pass', label: 'Passed' },
};

function ScoreRing({ score }: { score: number }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative flex items-center justify-center">
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="#1e293b" strokeWidth="6" />
        <circle
          cx="48" cy="48" r={radius} fill="none" stroke={color}
          strokeWidth="6" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          transform="rotate(-90 48 48)" className="score-ring"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-white">{score}</span>
      </div>
    </div>
  );
}

function FindingCard({ finding }: { finding: Finding }) {
  const config = severityConfig[finding.severity] || severityConfig.info;
  const Icon = config.icon;

  return (
    <div className={`rounded-xl p-5 ${config.className} transition-all duration-200 hover:scale-[1.01]`}>
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 mt-0.5 shrink-0" style={{ color: config.color }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-semibold text-white">{finding.title}</h4>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: `${config.color}20`, color: config.color }}>
              {config.label}
            </span>
          </div>
          {finding.description && (
            <p className="text-sm text-dark-300 mb-2">{finding.description}</p>
          )}
          {finding.affected_config && (
            <div className="bg-dark-900/50 rounded-lg px-3 py-2 mb-2">
              <code className="text-xs text-dark-400 break-all">{finding.affected_config}</code>
            </div>
          )}
          {finding.recommendation && (
            <div className="flex items-start gap-2 mt-3 bg-green-500/5 border border-green-500/10 rounded-lg px-3 py-2">
              <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
              <p className="text-sm text-green-300">{finding.recommendation}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuditDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [audit, setAudit] = useState<AuditDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'findings' | 'config'>('findings');
  const [selectedFile, setSelectedFile] = useState<UploadedFile | null>(null);

  useEffect(() => {
    if (!id) return;
    getAudit(Number(id))
      .then((data) => {
        setAudit(data);
        if (data.files.length > 0) setSelectedFile(data.files[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-2 border-cyber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="text-center py-20">
        <p className="text-dark-400">Audit not found</p>
        <Link to="/" className="text-cyber-400 hover:text-cyber-300 mt-4 inline-block">← Back to Dashboard</Link>
      </div>
    );
  }

  const filteredFindings = audit.findings.filter((f) => f.severity !== 'pass');
  const passedFindings = audit.findings.filter((f) => f.severity === 'pass');

  const riskData = [
    { name: 'Critical', value: audit.findings.filter((f) => f.severity === 'critical').length },
    { name: 'High', value: audit.findings.filter((f) => f.severity === 'high').length },
    { name: 'Medium', value: audit.findings.filter((f) => f.severity === 'medium').length },
    { name: 'Low', value: audit.findings.filter((f) => f.severity === 'low').length },
    { name: 'Info', value: audit.findings.filter((f) => f.severity === 'info').length },
  ].filter((d) => d.value > 0);

  const riskColors: Record<string, string> = {
    Critical: '#ef4444',
    High: '#f97316',
    Medium: '#eab308',
    Low: '#3b82f6',
    Info: '#6b7280',
  };

  const categories = [...new Set(audit.findings.map((f) => f.category))];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/" className="flex items-center gap-1 text-dark-400 hover:text-dark-200 text-sm mb-3 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-white">Audit #{audit.id}</h1>
          <p className="text-dark-400">{new Date(audit.created_at).toLocaleString()}</p>
        </div>
        <a href={getReportUrl(audit.id)} className="btn-primary flex items-center gap-2" target="_blank" rel="noopener">
          <Download className="w-4 h-4" /> Export PDF
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card flex items-center gap-6">
          <ScoreRing score={audit.overall_score} />
          <div>
            <p className="text-sm text-dark-400">Security Score</p>
            <p className="text-3xl font-bold text-white">{audit.overall_score}</p>
            <p className={`text-sm font-medium ${
              audit.overall_score >= 80 ? 'text-green-400' :
              audit.overall_score >= 60 ? 'text-yellow-400' : 'text-red-400'
            }`}>
              {audit.overall_score >= 90 ? 'Excellent' :
               audit.overall_score >= 75 ? 'Good' :
               audit.overall_score >= 50 ? 'Needs Improvement' : 'Poor'}
            </p>
          </div>
        </div>

        <div className="card">
          <h3 className="text-sm font-semibold text-dark-300 mb-3">Check Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-dark-400 text-sm">Total Checks</span>
              <span className="font-bold text-white">{audit.total_checks}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-dark-400 text-sm flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-400" /> Passed</span>
              <span className="font-bold text-green-400">{audit.passed_checks}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-dark-400 text-sm flex items-center gap-1"><AlertTriangle className="w-3 h-3 text-yellow-400" /> Warnings</span>
              <span className="font-bold text-yellow-400">{audit.warning_checks}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-dark-400 text-sm flex items-center gap-1"><XCircle className="w-3 h-3 text-red-400" /> Failed</span>
              <span className="font-bold text-red-400">{audit.failed_checks}</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-sm font-semibold text-dark-300 mb-3">Risk Distribution</h3>
          {riskData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={riskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={55} innerRadius={25} paddingAngle={2}>
                  {riskData.map((entry) => (
                    <Cell key={entry.name} fill={riskColors[entry.name]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[160px] text-dark-500 text-sm">No issues found</div>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-b border-dark-700">
        <button
          onClick={() => setActiveTab('findings')}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'findings' ? 'border-cyber-500 text-cyber-400' : 'border-transparent text-dark-400 hover:text-dark-200'
          }`}
        >
          Findings ({filteredFindings.length})
        </button>
        <button
          onClick={() => setActiveTab('config')}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'config' ? 'border-cyber-500 text-cyber-400' : 'border-transparent text-dark-400 hover:text-dark-200'
          }`}
        >
          <span className="flex items-center gap-1"><Eye className="w-4 h-4" /> Configuration Files ({audit.files.length})</span>
        </button>
      </div>

      {activeTab === 'findings' && (
        <div className="space-y-8">
          {categories.map((cat) => {
            const catFindings = filteredFindings.filter((f) => f.category === cat);
            if (catFindings.length === 0) return null;
            return (
              <div key={cat}>
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-cyber-500" />
                  {cat}
                </h3>
                <div className="space-y-3">
                  {catFindings.map((f) => <FindingCard key={f.id} finding={f} />)}
                </div>
              </div>
            );
          })}

          {passedFindings.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer text-sm text-dark-400 hover:text-dark-200 transition-colors flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-400" />
                {passedFindings.length} passed checks (click to expand)
              </summary>
              <div className="mt-3 space-y-2 pl-6">
                {passedFindings.map((f) => (
                  <div key={f.id} className="text-sm text-dark-400 flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-green-400" />
                    {f.title}
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {activeTab === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1 space-y-2">
            {audit.files.map((file) => (
              <button
                key={file.id}
                onClick={() => setSelectedFile(file)}
                className={`w-full text-left px-4 py-3 rounded-lg transition-all text-sm ${
                  selectedFile?.id === file.id
                    ? 'bg-cyber-600/10 text-cyber-400 border border-cyber-600/20'
                    : 'bg-dark-800 text-dark-300 hover:bg-dark-700 border border-transparent'
                }`}
              >
                <div className="font-medium">{file.filename}</div>
                <div className="text-xs text-dark-500">{file.file_type}</div>
              </button>
            ))}
          </div>
          <div className="lg:col-span-3">
            {selectedFile && <ConfigViewer file={selectedFile} findings={audit.findings} />}
          </div>
        </div>
      )}
    </div>
  );
}
