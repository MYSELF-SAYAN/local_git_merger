import React from 'react';
import { RotateCcw, Check, Sparkles, X, Loader2 } from 'lucide-react';
import { Chunk, ResolutionType } from '../types';

interface DiffViewerProps {
  chunks: Chunk[];
  handleResolve: (chunkId: string, resolutionType: ResolutionType) => void;
  handleRevert: (chunkId: string) => void;
  handleAIExplain: (chunkId: string) => void;
  handleAIResolve: (chunkId: string) => void;
  dismissExplanation: (chunkId: string) => void;
  onReset: () => void;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({
  chunks, handleResolve, handleRevert, handleAIExplain, handleAIResolve, dismissExplanation, onReset
}) => {
  let lineNum = 1;

  if (chunks.length === 1 && chunks[0].type === 'equal') {
    return (
      <div className="p-12 text-center text-slate-500 font-sans border-t border-slate-100">
        <Check size={48} className="mx-auto text-slate-300 mb-4" />
        <h3 className="text-xl font-semibold text-slate-700">Files are identical</h3>
        <p className="mt-2">No conflicts or differences found between the two files.</p>
        <button onClick={onReset} className="mt-6 px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg transition-colors font-medium">
          Start Over
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden font-mono text-[13px] leading-relaxed pb-4">
      {chunks.map((chunk) => {
        if (chunk.type === 'equal') {
          return (
            <div key={chunk.id} className="bg-white text-slate-700 border-l-[3px] border-transparent">
              {chunk.lines.map((line, i) => (
                <div key={i} className="flex hover:bg-slate-50 group">
                  <div className="w-12 shrink-0 text-right pr-3 select-none text-slate-400 bg-slate-50 border-r border-slate-200 py-0.5">{lineNum++}</div>
                  <div className="pl-4 whitespace-pre-wrap break-all py-0.5">{line || '\n'}</div>
                </div>
              ))}
            </div>
          );
        }

        if (chunk.type === 'conflict') {
          const isResolved = !!chunk.resolvedWith;

          if (isResolved) {
            const resolvedLines = chunk.resolvedLines.map(line => ({ n: lineNum++, text: line }));
            const isAI = chunk.resolvedWith === 'ai';
            return (
              <div key={chunk.id} className={`relative group border-l-[3px] ${isAI ? 'bg-purple-50/40 border-purple-400' : 'bg-indigo-50/40 border-indigo-400'}`}>
                <div className="absolute top-1 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <button onClick={() => handleRevert(chunk.id)} className={`flex items-center gap-1.5 text-xs font-semibold bg-white shadow-sm px-2.5 py-1 rounded transition-colors font-sans ${isAI ? 'text-purple-700 border border-purple-200 hover:bg-purple-50' : 'text-indigo-700 border border-indigo-200 hover:bg-indigo-50'}`}>
                    <RotateCcw size={14} /> Undo Resolution
                  </button>
                </div>

                <div className={`flex items-center gap-2 px-4 py-1.5 text-xs font-semibold border-b ${isAI ? 'bg-purple-100/50 text-purple-800 border-purple-200' : 'bg-indigo-100/50 text-indigo-800 border-indigo-200'}`}>
                  <Check size={14} />
                  {chunk.resolvedWith === 'source' ? 'Kept Current Change' :
                    chunk.resolvedWith === 'incoming' ? 'Kept Incoming Change' :
                      chunk.resolvedWith === 'ai' ? '✨ Merged with AI' : 'Kept Both Changes'}
                </div>

                {resolvedLines.length === 0 && (
                  <div className={`flex transition-colors ${isAI ? 'hover:bg-purple-100/50 text-purple-300' : 'hover:bg-indigo-100/50 text-indigo-300'}`}>
                    <div className={`w-12 shrink-0 text-right pr-3 select-none border-r py-0.5 ${isAI ? 'bg-purple-50/50 border-purple-200' : 'bg-indigo-50/50 border-indigo-200'}`}>-</div>
                    <div className={`pl-4 py-0.5 italic text-xs flex items-center font-sans ${isAI ? 'text-purple-400' : 'text-indigo-400'}`}>Deleted (Empty resolution)</div>
                  </div>
                )}
                {resolvedLines.map((lineObj, i) => (
                  <div key={i} className={`flex transition-colors ${isAI ? 'hover:bg-purple-100/50' : 'hover:bg-indigo-100/50'}`}>
                    <div className={`w-12 shrink-0 text-right pr-3 select-none border-r py-0.5 ${isAI ? 'text-purple-500 bg-purple-50/50 border-purple-200' : 'text-indigo-500 bg-indigo-50/50 border-indigo-200'}`}>{lineObj.n}</div>
                    <div className={`pl-4 whitespace-pre-wrap break-all py-0.5 ${isAI ? 'text-purple-900' : 'text-indigo-900'}`}>{lineObj.text || '\n'}</div>
                  </div>
                ))}
              </div>
            );
          }

          // Unresolved
          const m1 = lineNum++;
          const currentData = chunk.current.map(line => ({ n: lineNum++, text: line }));
          const m2 = lineNum++;
          const incomingData = chunk.incoming.map(line => ({ n: lineNum++, text: line }));
          const m3 = lineNum++;

          return (
            <div key={chunk.id} className="my-2 border-y border-slate-300 shadow-sm flex flex-col">
              {chunk.explanation && (
                <div className="bg-fuchsia-50 border-b border-fuchsia-200 px-4 py-3 flex gap-3 items-start text-sm order-first">
                  <Sparkles className="text-fuchsia-500 mt-0.5 shrink-0" size={16} />
                  <div className="flex-1 text-fuchsia-900 leading-relaxed font-sans">{chunk.explanation}</div>
                  <button onClick={() => dismissExplanation(chunk.id)} className="text-fuchsia-400 hover:text-fuchsia-700 transition-colors">
                    <X size={16} />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-x-3 gap-y-2 px-4 py-2 text-[13px] font-sans font-medium text-slate-600 bg-slate-100 border-b border-slate-300 items-center">
                <span className="text-slate-500 font-semibold tracking-wide uppercase text-[11px]">Conflict</span>
                <span className="text-slate-300">|</span>
                <button onClick={() => handleResolve(chunk.id, 'source')} className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer transition-colors">Accept Current</button>
                <span className="text-slate-300">|</span>
                <button onClick={() => handleResolve(chunk.id, 'incoming')} className="text-emerald-600 hover:text-emerald-800 hover:underline cursor-pointer transition-colors">Accept Incoming</button>
                <span className="text-slate-300">|</span>
                <button onClick={() => handleResolve(chunk.id, 'both')} className="text-slate-700 hover:text-slate-900 hover:underline cursor-pointer transition-colors">Accept Both</button>

                <div className="ml-auto flex items-center gap-3">
                  <button onClick={() => handleAIExplain(chunk.id)} disabled={chunk.aiExplanationLoading} className="text-fuchsia-600 hover:text-fuchsia-800 hover:underline cursor-pointer flex items-center gap-1.5 disabled:opacity-50 transition-colors">
                    {chunk.aiExplanationLoading ? <Loader2 size={14} className="animate-spin" /> : '✨'} Explain
                  </button>
                  <span className="text-slate-300">|</span>
                  <button onClick={() => handleAIResolve(chunk.id)} disabled={chunk.aiResolving} className="text-purple-600 hover:text-purple-800 hover:underline cursor-pointer flex items-center gap-1.5 disabled:opacity-50 transition-colors">
                    {chunk.aiResolving ? <Loader2 size={14} className="animate-spin" /> : '✨'} Auto-Merge AI
                  </button>
                </div>
              </div>

              <div className="border-l-[3px] border-blue-500 bg-blue-50/50">
                <div className="flex bg-blue-100/50 text-blue-700">
                  <div className="w-12 shrink-0 text-right pr-3 select-none opacity-60 border-r border-blue-200 py-0.5">{m1}</div>
                  <div className="pl-4 py-0.5 font-bold">{'<<<<<<<'} Current Change</div>
                </div>
                {currentData.map((lineObj, i) => (
                  <div key={i} className="flex hover:bg-black/5 text-slate-900">
                    <div className="w-12 shrink-0 text-right pr-3 select-none text-slate-500 border-r border-blue-200 py-0.5 bg-blue-50/30">{lineObj.n}</div>
                    <div className="pl-4 whitespace-pre-wrap break-all py-0.5">{lineObj.text || '\n'}</div>
                  </div>
                ))}
              </div>

              <div className="border-l-[3px] border-slate-400 bg-slate-50 text-slate-500">
                <div className="flex">
                  <div className="w-12 shrink-0 text-right pr-3 select-none opacity-60 border-r border-slate-300 py-0.5 bg-slate-100/50">{m2}</div>
                  <div className="pl-4 py-0.5 font-bold">{'======='}</div>
                </div>
              </div>

              <div className="border-l-[3px] border-emerald-500 bg-emerald-50/50">
                {incomingData.map((lineObj, i) => (
                  <div key={i} className="flex hover:bg-black/5 text-slate-900">
                    <div className="w-12 shrink-0 text-right pr-3 select-none text-slate-500 border-r border-emerald-200 py-0.5 bg-emerald-50/30">{lineObj.n}</div>
                    <div className="pl-4 whitespace-pre-wrap break-all py-0.5">{lineObj.text || '\n'}</div>
                  </div>
                ))}
                <div className="flex bg-emerald-100/50 text-emerald-700">
                  <div className="w-12 shrink-0 text-right pr-3 select-none opacity-60 border-r border-emerald-200 py-0.5">{m3}</div>
                  <div className="pl-4 py-0.5 font-bold">{`>>>>>>>`} Incoming Change</div>
                </div>
              </div>
            </div>
          );
        }
        return null;
      })}
    </div>
  );
};