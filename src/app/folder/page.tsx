"use client";
import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Menu,
  Search,
  SplitSquareHorizontal
} from 'lucide-react';

import { Chunk, ResolutionType, ProjectFile, ToastState } from '@/types';
import { computeDiff } from '@/utils/diff';
import { callGemini } from '@/utils/gemini';
import { Toast } from '@/components/Toast';
import { FolderUploader } from '@/components/FolderUploader';
import { SidebarItem } from '@/components/SidebarItem';
import { FileDiffViewer } from '@/components/FileDiffViewer';
import Link from 'next/link';
const isTextFile = (filename: string): boolean => {
  const ext = filename.split('.').pop()?.toLowerCase();
  const textExts = ['txt', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'md', 'csv', 'py', 'java', 'c', 'cpp', 'h', 'hpp', 'go', 'rs', 'php', 'rb', 'sh', 'env', 'xml', 'yaml', 'yml'];
  return !!ext && textExts.includes(ext);
};

const normalizePath = (fullPath: string): string => {
  const parts = fullPath.split('/');
  parts.shift(); // Remove the root folder name
  return parts.join('/');
};

const generateFinalContent = (chunks: Chunk[], sourceName: string, incomingName: string): { content: string, hasUnresolved: boolean } => {
  let lines: string[] = [];
  let hasUnresolved = false;
  chunks.forEach(chunk => {
    if (chunk.type === 'equal') {
      lines.push(...chunk.lines);
    } else if (chunk.type === 'conflict') {
      if (chunk.resolvedWith) {
        lines.push(...chunk.resolvedLines);
      } else {
        hasUnresolved = true;
        lines.push(`<<<<<<< Current Change (${sourceName})`);
        lines.push(...chunk.current);
        lines.push(`=======`);
        lines.push(...chunk.incoming);
        lines.push(`>>>>>>> Incoming Change (${incomingName})`);
      }
    }
  });
  return { content: lines.join('\n'), hasUnresolved };
};

export default function FolderPage() {
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [incomingFiles, setIncomingFiles] = useState<File[]>([]);

  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([]);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isComparingMode, setIsComparingMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const [toast, setToast] = useState<ToastState>({ message: '', type: 'success' });

  useEffect(() => {
    if (!(window as any).JSZip) {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'ai' = 'success') => {
    setToast({ message, type });
  };

  const processFolders = async () => {
    setIsProcessing(true);

    setTimeout(async () => {
      try {
        const sourceMap = new Map<string, File>();
        const incomingMap = new Map<string, File>();

        sourceFiles.forEach(f => sourceMap.set(normalizePath(f.webkitRelativePath), f));
        incomingFiles.forEach(f => incomingMap.set(normalizePath(f.webkitRelativePath), f));

        const allPaths = new Set([...sourceMap.keys(), ...incomingMap.keys()]);
        const newProjectFiles: ProjectFile[] = [];

        for (const path of allPaths) {
          const sFile = sourceMap.get(path);
          const iFile = incomingMap.get(path);

          if (!isTextFile(path)) {
            if (sFile && iFile) {
              newProjectFiles.push({ path, status: 'binary', chunks: [], isResolved: true });
            } else if (sFile) {
              newProjectFiles.push({ path, status: 'deleted', chunks: [], isResolved: true });
            } else {
              newProjectFiles.push({ path, status: 'added', chunks: [], isResolved: true });
            }
            continue;
          }

          let sContent = sFile ? await sFile.text() : undefined;
          let iContent = iFile ? await iFile.text() : undefined;

          if (sContent !== undefined && iContent !== undefined) {
            if (sContent === iContent) {
              newProjectFiles.push({ path, status: 'identical', sourceContent: sContent, incomingContent: iContent, chunks: [], isResolved: true });
            } else {
              const chunks = computeDiff(sContent, iContent);
              newProjectFiles.push({
                path, status: 'modified',
                sourceContent: sContent, incomingContent: iContent,
                chunks, isResolved: false
              });
            }
          } else if (sContent !== undefined) {
            newProjectFiles.push({ path, status: 'deleted', sourceContent: sContent, chunks: [], isResolved: true });
          } else if (iContent !== undefined) {
            newProjectFiles.push({ path, status: 'added', incomingContent: iContent, chunks: [], isResolved: true });
          }
        }

        const sortOrder = { modified: 1, added: 2, deleted: 3, identical: 4, binary: 5 };
        newProjectFiles.sort((a, b) => sortOrder[a.status] - sortOrder[b.status] || a.path.localeCompare(b.path));

        setProjectFiles(newProjectFiles);
        setIsComparingMode(true);

        const firstMod = newProjectFiles.find(f => f.status === 'modified');
        if (firstMod) setSelectedPath(firstMod.path);

      } catch (err) {
        showToast("Error processing folders.", "error");
        console.error(err);
      } finally {
        setIsProcessing(false);
      }
    }, 100);
  };

  const updateFileChunks = (path: string, newChunks: Chunk[]) => {
    setProjectFiles(prev => prev.map(f => {
      if (f.path !== path) return f;
      const isResolved = !newChunks.some(c => c.type === 'conflict' && !c.resolvedWith);
      return { ...f, chunks: newChunks, isResolved };
    }));
  };

  const handleResolve = (chunkId: string, resolutionType: ResolutionType) => {
    if (!selectedPath) return;
    const file = projectFiles.find(f => f.path === selectedPath);
    if (!file) return;

    const newChunks = file.chunks.map(chunk => {
      if (chunk.id !== chunkId || chunk.type !== 'conflict') return chunk;
      let resolvedLines: string[] = [];
      if (resolutionType === 'source') resolvedLines = [...chunk.current];
      else if (resolutionType === 'incoming') resolvedLines = [...chunk.incoming];
      else if (resolutionType === 'both') resolvedLines = [...chunk.current, ...chunk.incoming];
      return { ...chunk, resolvedWith: resolutionType, resolvedLines };
    });

    updateFileChunks(selectedPath, newChunks);
  };

  const handleAIResolve = async (chunkId: string) => {
    if (!selectedPath) return;
    const file = projectFiles.find(f => f.path === selectedPath);
    if (!file) return;

    updateFileChunks(selectedPath, file.chunks.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, aiResolving: true } : c));
    try {
      const chunk = file.chunks.find(c => c.id === chunkId) as any;
      if (!chunk) return;
      const prompt = `Merge this git conflict intelligently. Keep features from both if relevant, fix syntax errors caused by merging, and return ONLY the final merged code.\n\nSOURCE CODE:\n${chunk.current.join('\n')}\n\nINCOMING CODE:\n${chunk.incoming.join('\n')}`;
      let mergedText = await callGemini(prompt, "You are an expert software developer resolving git conflicts. Output ONLY the raw merged text. Do not output markdown codeblocks (e.g. ```javascript). Do not explain your thought process.");
      mergedText = mergedText.replace(/^```[\w]*\n?/gm, '').replace(/```$/gm, '').trim();

      const newChunks = file.chunks.map(c => {
        if (c.id !== chunkId || c.type !== 'conflict') return c;
        return {
          ...c, aiResolving: false, resolvedWith: 'ai' as ResolutionType, resolvedLines: mergedText.split('\n')
        };
      });
      updateFileChunks(selectedPath, newChunks);
      showToast("✨ AI successfully merged the code", "ai");
    } catch (err) {
      updateFileChunks(selectedPath, file.chunks.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, aiResolving: false } : c));
      showToast("AI merge failed. Check API key.", "error");
    }
  };

  const handleAIExplain = async (chunkId: string) => {
    if (!selectedPath) return;
    const file = projectFiles.find(f => f.path === selectedPath);
    if (!file) return;

    updateFileChunks(selectedPath, file.chunks.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, aiExplanationLoading: true } : c));
    try {
      const chunk = file.chunks.find(c => c.id === chunkId) as any;
      if (!chunk) return;
      const prompt = `Source code:\n${chunk.current.join('\n')}\n\nIncoming code:\n${chunk.incoming.join('\n')}\n\nWhat is the difference here and what is each side trying to accomplish? Explain briefly.`;
      const explanation = await callGemini(prompt, "You are a helpful coding assistant. Explain merge conflicts clearly and concisely in 2 or 3 short sentences.");

      updateFileChunks(selectedPath, file.chunks.map(c => {
        if (c.id !== chunkId || c.type !== 'conflict') return c;
        return { ...c, aiExplanationLoading: false, explanation };
      }));
    } catch (err) {
      updateFileChunks(selectedPath, file.chunks.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, aiExplanationLoading: false } : c));
      showToast("Failed to generate explanation.", "error");
    }
  };

  const dismissExplanation = (chunkId: string) => {
    if (!selectedPath) return;
    const file = projectFiles.find(f => f.path === selectedPath);
    if (!file) return;
    updateFileChunks(selectedPath, file.chunks.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, explanation: null } : c));
  };

  const handleRevert = (chunkId: string) => {
    if (!selectedPath) return;
    const file = projectFiles.find(f => f.path === selectedPath);
    if (!file) return;
    updateFileChunks(selectedPath, file.chunks.map(chunk => {
      if (chunk.id !== chunkId || chunk.type !== 'conflict') return chunk;
      return { ...chunk, resolvedWith: null, resolvedLines: [] };
    }));
  };

  const handleExportProject = async () => {
    const JSZip = (window as any).JSZip;
    if (!JSZip) return showToast("Archiver not ready yet. Try again in a moment.", "error");

    const unresolvCount = projectFiles.filter(f => f.status === 'modified' && !f.isResolved).length;
    if (unresolvCount > 0) {
      if (!window.confirm(`You still have ${unresolvCount} unresolved files. Export anyway?`)) return;
    }

    try {
      const zip = new JSZip();

      projectFiles.forEach(f => {
        if (f.status === 'deleted') return; // Skip deleted files

        let content = f.incomingContent || "";
        if (f.status === 'modified') {
          content = generateFinalContent(f.chunks, 'source', 'incoming').content;
        } else if (f.status === 'identical' || f.status === 'binary') {
          if (f.status === 'identical' && f.sourceContent) content = f.sourceContent;
          if (f.status === 'binary') return;
        }
        zip.file(f.path, content);
      });

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `merged_project.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Project exported successfully!");
    } catch (e) {
      showToast("Error creating ZIP file.", "error");
    }
  };

  const filteredFiles = projectFiles.filter(f => f.path.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-4">
            <div className="bg-blue-600 p-2 rounded-lg">
              <SplitSquareHorizontal className="text-white" size={20} />
            </div>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight hidden sm:block">Folder Merge</h1>
          </Link>

          {isComparingMode && (
            <div className="flex gap-2">
              <button onClick={handleExportProject} className="px-4 py-1.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors shadow-sm">
                Export Resolved Project
              </button>
            </div>
          )}
        </div>
      </header>

      {!isComparingMode ? (
        <main className="max-w-6xl mx-auto px-4 py-12 flex-1 w-full">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Compare Folders</h2>
              <p className="text-slate-500">Upload your current project folder and the incoming folder to resolve conflicts.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 relative">
              <FolderUploader
                label="Source Folder"
                description="Your current local repository"
                fileCount={sourceFiles.length}
                onFilesSelect={(files) => setSourceFiles(Array.from(files))}
                onClear={() => setSourceFiles([])}
                accentColor="rose"
              />

              <div className="hidden md:flex absolute inset-y-0 left-1/2 -translate-x-1/2 items-center justify-center pointer-events-none">
                <div className="bg-white p-2 rounded-full border border-slate-200 text-slate-400 z-10 shadow-sm">
                  <ArrowRight size={20} />
                </div>
                <div className="absolute inset-y-0 w-px bg-slate-200 -z-10"></div>
              </div>

              <FolderUploader
                label="Incoming Folder"
                description="The changes you want to merge"
                fileCount={incomingFiles.length}
                onFilesSelect={(files) => setIncomingFiles(Array.from(files))}
                onClear={() => setIncomingFiles([])}
                accentColor="emerald"
              />
            </div>

            <div className="mt-10 flex justify-center">
              <button
                onClick={processFolders}
                disabled={sourceFiles.length === 0 || incomingFiles.length === 0 || isProcessing}
                className="px-8 py-3 bg-slate-800 text-white font-semibold rounded-lg shadow-sm hover:bg-slate-900 focus:ring-4 focus:ring-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
              >
                {isProcessing ? 'Processing Folders...' : 'Analyze Changes'}
              </button>
            </div>
          </div>
        </main>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          <div className={`${isSidebarOpen ? 'w-72' : 'w-0'} shrink-0 bg-white border-r border-slate-200 flex flex-col transition-all duration-300 overflow-hidden`}>
            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search files..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
              {filteredFiles.map(file => (
                <SidebarItem
                  key={file.path}
                  file={file}
                  isSelected={selectedPath === file.path}
                  onSelect={setSelectedPath}
                />
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col min-w-0 bg-slate-50 relative">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="absolute left-0 top-1/2 -translate-y-1/2 -ml-3 bg-white border border-slate-200 p-1.5 rounded-full shadow-md text-slate-400 hover:text-slate-700 z-10"
            >
              <Menu size={16} />
            </button>

            <div className="flex-1 overflow-auto p-6">
              <div className="max-w-5xl mx-auto">
                <FileDiffViewer
                  selectedPath={selectedPath}
                  projectFiles={projectFiles}
                  handleResolve={handleResolve}
                  handleRevert={handleRevert}
                  handleAIExplain={handleAIExplain}
                  handleAIResolve={handleAIResolve}
                  dismissExplanation={dismissExplanation}
                  onReset={() => {
                    setProjectFiles([]);
                    setSelectedPath(null);
                    setIsComparingMode(false);
                    setSourceFiles([]);
                    setIncomingFiles([]);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}