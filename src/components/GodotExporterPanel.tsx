import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import {
  downloadGodotProjectZip,
  getGodotProjectFiles,
} from '../godot/godotProjectFiles';

export const GodotExporterPanel: React.FC = () => {
  const files = useMemo(() => getGodotProjectFiles(), []);
  const [selectedPath, setSelectedPath] = useState(files[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeFile.content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadGodotProjectZip();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <h2 className="font-[var(--font-display)] text-xl font-semibold text-[#F1F5F9]">
            Godot 4.3+ Repository &amp; Windows CI Export
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            {files.length} complete project files · Zero external assets · Ready for{' '}
            <span className="font-mono text-[#CBD5E1]">barichello/godot-ci:4.3</span> standalone{' '}
            <span className="font-mono text-[#CBD5E1]">TaskbarKnight.exe</span> builds
          </p>
        </div>

        <button
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#D99B26] text-[#0E1218] hover:bg-[#F0B849] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'Packaging ZIP...' : 'Download Godot 4.3 ZIP'}</span>
        </button>
      </div>

      {/* Two-Column File Browser + Source Code Inspector */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* File List */}
        <div className="lg:col-span-4 bg-[#171D26] border border-white/[0.08] rounded-lg p-3 overflow-y-auto space-y-1">
          {files.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-3 py-2 rounded-md border transition-colors flex items-start gap-2.5 ${
                  active
                    ? 'bg-[#1E2633] border-[#D99B26]/65 text-[#F1F5F9]'
                    : 'bg-transparent border-transparent text-[#94A3B8] hover:bg-[#0E1218] hover:text-[#F1F5F9]'
                }`}
              >
                <FileCode2 className="w-4 h-4 mt-0.5 shrink-0 text-[#D99B26]" />
                <div className="min-w-0">
                  <div className="font-mono text-xs font-medium truncate">
                    {file.path}
                  </div>
                  <div className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">
                    {file.summary}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 bg-[#171D26] border border-white/[0.08] rounded-lg flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-[#0E1218]/60">
            <div className="min-w-0">
              <div className="font-mono text-xs font-semibold text-[#F1F5F9] truncate">
                {activeFile.path}
              </div>
              <div className="text-[11px] text-[#94A3B8] truncate">
                {activeFile.summary}
              </div>
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-white/[0.12] bg-[#1E2633] text-[#F1F5F9] hover:border-[#D99B26] transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy File'}</span>
            </button>
          </div>
          <pre className="flex-1 min-h-0 overflow-auto p-4 font-mono text-xs leading-relaxed text-[#E2E8F0] bg-[#0B0E14] selection:bg-[#D99B26]/30">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
