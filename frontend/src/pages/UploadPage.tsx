import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, X, Shield, Loader2 } from 'lucide-react';
import { uploadFiles, createSampleAudit } from '../lib/api';

const SUPPORTED_FILES = [
  'sshd_config', 'passwd', 'shadow', 'sudoers', 'sysctl.conf',
  'fstab', 'login.defs', 'auditd.conf', 'ufw status', 'iptables rules',
];

export default function UploadPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleFiles = (newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles);
    setFiles((prev) => [...prev, ...arr]);
    setError(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setError('Please select at least one file');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const result = await uploadFiles(files);
      navigate(`/audit/${result.id}`);
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSample = async () => {
    setUploading(true);
    setError(null);
    try {
      const result = await createSampleAudit();
      navigate(`/audit/${result.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create sample audit');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">New Security Audit</h1>
        <p className="text-dark-400">Upload Linux configuration files for analysis</p>
      </div>

      <div
        className={`card border-2 border-dashed transition-all duration-300 cursor-pointer ${
          dragging ? 'border-cyber-500 bg-cyber-500/5' : 'border-dark-600 hover:border-dark-500'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef} type="multiple" className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <div className="text-center py-12">
          <Upload className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <p className="text-lg font-medium text-dark-200 mb-2">
            Drop configuration files here or click to browse
          </p>
          <p className="text-sm text-dark-400">
            Supports: sshd_config, passwd, shadow, sudoers, sysctl.conf, fstab, login.defs, auditd.conf, ufw, iptables
          </p>
        </div>
      </div>

      {files.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4">Selected Files ({files.length})</h3>
          <div className="space-y-2">
            {files.map((file, i) => (
              <div key={i} className="flex items-center justify-between py-2 px-3 bg-dark-800 rounded-lg">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-cyber-500" />
                  <span className="text-dark-200">{file.name}</span>
                  <span className="text-xs text-dark-500">{(file.size / 1024).toFixed(1)} KB</span>
                </div>
                <button onClick={() => removeFile(i)} className="text-dark-400 hover:text-red-400 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="card bg-red-500/10 border-red-500/20 text-red-400">
          {error}
        </div>
      )}

      <div className="flex gap-4">
        <button onClick={handleUpload} disabled={uploading || files.length === 0} className="btn-primary flex items-center gap-2 disabled:opacity-50">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          Run Audit
        </button>
        <button onClick={handleSample} disabled={uploading} className="btn-secondary flex items-center gap-2 disabled:opacity-50">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
          Try Sample Data
        </button>
      </div>

      <div className="card bg-dark-800/50">
        <h3 className="text-sm font-semibold text-dark-300 mb-3">Supported Configuration Files</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {SUPPORTED_FILES.map((f) => (
            <div key={f} className="flex items-center gap-2 text-sm text-dark-400">
              <div className="w-1.5 h-1.5 bg-cyber-500 rounded-full" />
              {f}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
