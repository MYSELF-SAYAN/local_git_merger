"use client";
import React, { useState } from 'react';
import { Check, Copy, Download, AlertCircle, ArrowRight, SplitSquareHorizontal } from 'lucide-react';
import { FileData, Chunk, ResolutionType, ConflictChunk, ToastState } from '@/types';
import { computeDiff } from '@/utils/diff';
import { callGemini } from '@/utils/gemini';
import { Toast } from '@/components/Toast';
import { FileUploader } from '@/components/FileUploader';
import { DiffViewer } from '@/components/DiffViewer';
import Link from 'next/link';
export default function App() {
  const [sourceFile, setSourceFile] = useState<File | FileData | null>(null);
  const [incomingFile, setIncomingFile] = useState<File | FileData | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState<ToastState>({ message: '', type: 'success' });

  const loadFile = (fileObj: File): Promise<FileData> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve({
        name: fileObj.name,
        size: fileObj.size,
        content: e.target?.result as string
      });
      reader.onerror = (e) => reject(e);
      reader.readAsText(fileObj);
    });
  };

  const handleCompare = async () => {
    if (!sourceFile || !incomingFile) return;
    setIsProcessing(true);
    setTimeout(async () => {
      try {
        const sourceData = await loadFile(sourceFile as File);
        const incomingData = await loadFile(incomingFile as File);

        setSourceFile(sourceData);
        setIncomingFile(incomingData);

        const generatedChunks = computeDiff(sourceData.content, incomingData.content);
        setChunks(generatedChunks);
      } catch (err) {
        showToast("Error processing files. Ensure they are valid text files.", "error");
      } finally {
        setIsProcessing(false);
      }
    }, 100);
  };

  const handleResolve = (chunkId: string, resolutionType: ResolutionType) => {
    setChunks(prev => prev.map(chunk => {
      if (chunk.id !== chunkId || chunk.type !== 'conflict') return chunk;

      let resolvedLines: string[] = [];
      if (resolutionType === 'source') resolvedLines = [...chunk.current];
      else if (resolutionType === 'incoming') resolvedLines = [...chunk.incoming];
      else if (resolutionType === 'both') resolvedLines = [...chunk.current, ...chunk.incoming];

      return { ...chunk, resolvedWith: resolutionType, resolvedLines };
    }));
  };

  const handleAIResolve = async (chunkId: string) => {
    setChunks(prev => prev.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, aiResolving: true } : c));
    try {
      const chunk = chunks.find(c => c.id === chunkId) as ConflictChunk;
      if (!chunk) return;
      const prompt = `Merge this git conflict intelligently. Keep features from both if relevant, fix syntax errors caused by merging, and return ONLY the final merged code.\n\nSOURCE CODE:\n${chunk.current.join('\n')}\n\nINCOMING CODE:\n${chunk.incoming.join('\n')}`;
      let mergedText = await callGemini(prompt, "You are an expert software developer resolving git conflicts. Output ONLY the raw merged text. Do not output markdown codeblocks (e.g. ```javascript). Do not explain your thought process.");
      mergedText = mergedText.replace(/^```[\w]*\n?/gm, '').replace(/```$/gm, '').trim();

      setChunks(prev => prev.map(c => {
        if (c.id !== chunkId || c.type !== 'conflict') return c;
        return {
          ...c,
          aiResolving: false,
          resolvedWith: 'ai',
          resolvedLines: mergedText.split('\n')
        };
      }));
      showToast("✨ AI successfully merged the code", "ai");
    } catch (err) {
      setChunks(prev => prev.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, aiResolving: false } : c));
      showToast("AI merge failed. Check API key.", "error");
    }
  };

  const handleAIExplain = async (chunkId: string) => {
    setChunks(prev => prev.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, aiExplanationLoading: true } : c));
    try {
      const chunk = chunks.find(c => c.id === chunkId) as ConflictChunk;
      if (!chunk) return;
      const prompt = `Source code:\n${chunk.current.join('\n')}\n\nIncoming code:\n${chunk.incoming.join('\n')}\n\nWhat is the difference here and what is each side trying to accomplish? Explain briefly.`;
      const explanation = await callGemini(prompt, "You are a helpful coding assistant. Explain merge conflicts clearly and concisely in 2 or 3 short sentences.");
      setChunks(prev => prev.map(c => {
        if (c.id !== chunkId || c.type !== 'conflict') return c;
        return { ...c, aiExplanationLoading: false, explanation };
      }));
    } catch (err) {
      setChunks(prev => prev.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, aiExplanationLoading: false } : c));
      showToast("Failed to generate explanation.", "error");
    }
  };

  const dismissExplanation = (chunkId: string) => {
    setChunks(prev => prev.map(c => c.id === chunkId && c.type === 'conflict' ? { ...c, explanation: null } : c));
  };

  const handleRevert = (chunkId: string) => {
    setChunks(prev => prev.map(chunk => {
      if (chunk.id !== chunkId || chunk.type !== 'conflict') return chunk;
      return { ...chunk, resolvedWith: null, resolvedLines: [] };
    }));
  };

  const generateFinalContent = () => {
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
          lines.push(`<<<<<<< Current Change (${sourceFile?.name || 'source'})`);
          lines.push(...chunk.current);
          lines.push(`=======`);
          lines.push(...chunk.incoming);
          lines.push(`>>>>>>> Incoming Change (${incomingFile?.name || 'incoming'})`);
        }
      }
    });
    return { content: lines.join('\n'), hasUnresolved };
  };

  const isTextFile = (filename: string): boolean => {
    const ext = filename.split('.').pop()?.toLowerCase();
    const textExts = ['txt', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'md', 'py', 'java', 'c', 'cpp', 'h', 'hpp', 'go', 'rs', 'php', 'rb', 'sh', 'env', 'xml', 'yaml', 'yml'];
    return !!ext && textExts.includes(ext);
  };

  const handleSourceFileSelect = (file: File) => {
    if (!isTextFile(file.name)) {
      showToast("Only editable text files are allowed. Images, videos, CSV, etc. are not supported.", "error");
      return;
    }
    setSourceFile(file);
  };

  const handleIncomingFileSelect = (file: File) => {
    if (!isTextFile(file.name)) {
      showToast("Only editable text files are allowed. Images, videos, CSV, etc. are not supported.", "error");
      return;
    }
    setIncomingFile(file);
  };

  const showToast = (message: string, type: 'success' | 'error' | 'ai' = 'success') => {
    setToast({ message, type });
  };

  const handleCopy = () => {
    const { content, hasUnresolved } = generateFinalContent();
    const doCopy = () => {
      const fallbackCopy = () => {
        const textArea = document.createElement("textarea");
        textArea.value = content;
        textArea.style.position = "fixed";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          document.execCommand('copy');
          showToast('Code copied to clipboard!');
        } catch (err) {
          showToast('Failed to copy text.', 'error');
        }
        document.body.removeChild(textArea);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(content)
          .then(() => showToast('Code copied to clipboard!'))
          .catch(() => fallbackCopy());
      } else {
        fallbackCopy();
      }
    };
    if (hasUnresolved) {
      if (window.confirm('There are unresolved conflicts. Copy anyway (with conflict markers)?')) {
        doCopy();
      }
    } else {
      doCopy();
    }
  };

  const handleDownload = () => {
    const { content, hasUnresolved } = generateFinalContent();
    if (hasUnresolved && !window.confirm('There are unresolved conflicts. Download anyway (with conflict markers)?')) return;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resolved_${sourceFile?.name || 'file'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File downloaded!');
  };

  const handleReset = () => {
    setChunks([]);
    setSourceFile(null);
    setIncomingFile(null);
  };

  const conflictChunks = chunks.filter((c): c is ConflictChunk => c.type === 'conflict');
  const unresolvedCount = conflictChunks.filter(c => !c.resolvedWith).length;
  const isComparing = chunks.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <SplitSquareHorizontal className="text-white" size={20} />
            </div>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">Merge Resolve</h1>
          </Link>

          {isComparing && (
            <div className="flex items-center gap-6">
              {unresolvedCount > 0 ? (
                <div className="flex items-center gap-2 text-amber-600 bg-amber-50 px-3 py-1 rounded-full text-sm font-semibold">
                  <AlertCircle size={16} />
                  <span>{unresolvedCount} conflicts remaining</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full text-sm font-semibold">
                  <Check size={16} />
                  <span>All conflicts resolved</span>
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={handleCopy} className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors">
                  <Copy size={16} /> Copy Code
                </button>
                <button onClick={handleDownload} className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors shadow-sm">
                  <Download size={16} /> Export File
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {!isComparing ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Compare and Merge Files</h2>
              <p className="text-slate-500">Upload your current file and the incoming file to find and resolve code conflicts locally in your browser.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 relative">
              <FileUploader
                label="Source File (Current)"
                description="The local file you are working on."
                accentColor="rose"
                file={sourceFile}
                onFileSelect={handleSourceFileSelect}
                onClear={() => setSourceFile(null)}
              />

              <div className="hidden md:flex absolute inset-y-0 left-1/2 -translate-x-1/2 items-center justify-center">
                <div className="bg-white p-2 rounded-full border border-slate-200 text-slate-400 z-10 shadow-sm">
                  <ArrowRight size={20} />
                </div>
                <div className="absolute inset-y-0 w-px bg-slate-200 -z-10"></div>
              </div>

              <FileUploader
                label="Incoming File (Target)"
                description="The new file containing changes."
                accentColor="emerald"
                file={incomingFile}
                onFileSelect={handleIncomingFileSelect}
                onClear={() => setIncomingFile(null)}
              />
            </div>

            <div className="mt-10 flex justify-center">
              <button
                onClick={handleCompare}
                disabled={!sourceFile || !incomingFile || isProcessing}
                className="px-8 py-3 bg-slate-800 text-white font-semibold rounded-lg shadow-sm hover:bg-slate-900 focus:ring-4 focus:ring-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
              >
                {isProcessing ? 'Processing Diff...' : 'Find Conflicts'}
              </button>
            </div>
          </div>
        ) : (
          <DiffViewer
            chunks={chunks}
            handleResolve={handleResolve}
            handleRevert={handleRevert}
            handleAIExplain={handleAIExplain}
            handleAIResolve={handleAIResolve}
            dismissExplanation={dismissExplanation}
            onReset={handleReset}
          />
        )}
      </main>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}