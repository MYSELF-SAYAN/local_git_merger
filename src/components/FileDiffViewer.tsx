import React from 'react';
import { Plus, Minus, Check, Archive, FolderSync } from 'lucide-react';
import { ProjectFile, ResolutionType } from '@/types';
import { DiffViewer } from './DiffViewer';

interface FileDiffViewerProps {
  selectedPath: string | null;
  projectFiles: ProjectFile[];
  handleResolve: (chunkId: string, resolutionType: ResolutionType) => void;
  handleRevert: (chunkId: string) => void;
  handleAIExplain: (chunkId: string) => void;
  handleAIResolve: (chunkId: string) => void;
  dismissExplanation: (chunkId: string) => void;
  onReset: () => void;
}

export const FileDiffViewer: React.FC<FileDiffViewerProps> = ({
  selectedPath,
  projectFiles,
  handleResolve,
  handleRevert,
  handleAIExplain,
  handleAIResolve,
  dismissExplanation,
  onReset
}) => {
  if (!selectedPath) return (
    <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8">
      <FolderSync size={64} className="mb-4 text-slate-200" />
      <h3 className="text-xl font-semibold text-slate-600">Select a file</h3>
      <p>Choose a file from the sidebar to view diffs and resolve conflicts.</p>
    </div>
  );

  const file = projectFiles.find(f => f.path === selectedPath);
  if (!file) return null;

  if (file.status === 'added') {
    return (
      <div className="p-8">
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-6 text-center text-emerald-800">
          <Plus className="mx-auto mb-2 text-emerald-500" size={32} />
          <h3 className="text-lg font-bold">Added in Incoming</h3>
          <p className="text-sm mt-1">This file does not exist in the source folder.</p>
          <pre className="mt-6 text-left text-xs bg-white p-4 rounded border border-emerald-100 overflow-auto max-h-[60vh] font-mono shadow-sm">
            {file.incomingContent || "Empty file"}
          </pre>
        </div>
      </div>
    );
  }

  if (file.status === 'deleted') {
    return (
      <div className="p-8">
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-6 text-center text-rose-800">
          <Minus className="mx-auto mb-2 text-rose-500" size={32} />
          <h3 className="text-lg font-bold">Deleted in Incoming</h3>
          <p className="text-sm mt-1">This file exists in source but was removed in the incoming folder.</p>
          <pre className="mt-6 text-left text-xs bg-white p-4 rounded border border-rose-100 overflow-auto max-h-[60vh] font-mono shadow-sm opacity-60">
            {file.sourceContent || "Empty file"}
          </pre>
        </div>
      </div>
    );
  }

  if (file.status === 'identical') {
    return (
      <div className="p-8">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 text-center text-slate-600">
          <Check className="mx-auto mb-2 text-slate-400" size={32} />
          <h3 className="text-lg font-bold">Files are Identical</h3>
          <p className="text-sm mt-1">No changes were found in this file.</p>
        </div>
      </div>
    );
  }

  if (file.status === 'binary') {
    return (
      <div className="p-8">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 text-center text-slate-600">
          <Archive className="mx-auto mb-2 text-slate-400" size={32} />
          <h3 className="text-lg font-bold">Binary File</h3>
          <p className="text-sm mt-1">Diff view is not available for binary or unsupported files.</p>
        </div>
      </div>
    );
  }

  return (
    <DiffViewer
      chunks={file.chunks}
      handleResolve={handleResolve}
      handleRevert={handleRevert}
      handleAIExplain={handleAIExplain}
      handleAIResolve={handleAIResolve}
      dismissExplanation={dismissExplanation}
      onReset={onReset}
    />
  );
};
