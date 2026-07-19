import { UploadedFile, Finding } from '../lib/types';

const INSECURE_PATTERNS: Record<string, { pattern: RegExp; severity: string }[]> = {
  sshd_config: [
    { pattern: /PermitRootLogin\s+yes/i, severity: 'critical' },
    { pattern: /PasswordAuthentication\s+yes/i, severity: 'high' },
    { pattern: /PermitEmptyPasswords\s+yes/i, severity: 'critical' },
    { pattern: /X11Forwarding\s+yes/i, severity: 'low' },
    { pattern: /MaxAuthTries\s+\d+/i, severity: 'medium' },
  ],
  sysctl: [
    { pattern: /net\.ipv4\.ip_forward\s*=\s*[^0]/i, severity: 'high' },
    { pattern: /kernel\.randomize_va_space\s*=\s*[^2]/i, severity: 'high' },
    { pattern: /fs\.suid_dumpable\s*=\s*[^0]/i, severity: 'medium' },
  ],
  sudoers: [
    { pattern: /NOPASSWD/i, severity: 'high' },
  ],
  ufw: [
    { pattern: /inactive/i, severity: 'critical' },
  ],
  auditd: [
    { pattern: /enabled\s*=\s*0/i, severity: 'high' },
  ],
  login_defs: [
    { pattern: /PASS_MAX_DAYS\s+99999/i, severity: 'medium' },
    { pattern: /PASS_MIN_LEN\s+[0-7]\b/i, severity: 'high' },
    { pattern: /ENCRYPT_METHOD\s+DES/i, severity: 'high' },
  ],
};

function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical': return '#ef4444';
    case 'high': return '#f97316';
    case 'medium': return '#eab308';
    case 'low': return '#3b82f6';
    default: return '#6b7280';
  }
}

export default function ConfigViewer({ file, findings }: { file: UploadedFile; findings: Finding[] }) {
  const patterns = INSECURE_PATTERNS[file.file_type] || [];

  const highlightLine = (line: string): { text: string; isUnsafe: boolean; severity: string } => {
    for (const { pattern, severity } of patterns) {
      if (pattern.test(line)) {
        return { text: line, isUnsafe: true, severity };
      }
    }
    return { text: line, isUnsafe: false, severity: '' };
  };

  const lines = file.content.split('\n');

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">{file.filename}</h3>
          <p className="text-sm text-dark-400">File type: {file.file_type}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-dark-500">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 bg-red-500/20 border border-red-500/40 rounded" /> Unsafe
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 bg-dark-800 border border-dark-600 rounded" /> Safe
          </span>
        </div>
      </div>
      <div className="bg-dark-950 rounded-lg overflow-auto max-h-[500px]">
        <pre className="p-4 text-sm font-mono">
          {lines.map((line, i) => {
            const { text, isUnsafe, severity } = highlightLine(line);
            const isComment = line.trim().startsWith('#');
            return (
              <div
                key={i}
                className={`flex ${
                  isUnsafe ? 'bg-red-500/10 border-l-2 border-red-500' :
                  isComment ? 'text-dark-500' : 'text-dark-300'
                }`}
              >
                <span className="w-12 shrink-0 text-right pr-4 text-dark-600 select-none">{i + 1}</span>
                <span className="flex-1 whitespace-pre-wrap break-all">
                  {isUnsafe ? (
                    <span style={{ color: getSeverityColor(severity) }}>{text}</span>
                  ) : (
                    text
                  )}
                </span>
              </div>
            );
          })}
        </pre>
      </div>
    </div>
  );
}
