import React from 'react';
import { File as FileIcon, Check } from 'lucide-react';
import { ProjectFile } from '@/types';

interface SidebarItemProps {
  file: ProjectFile;
  isSelected: boolean;
  onSelect: (path: string) => void;
}

export const SidebarItem: React.FC<SidebarItemProps> = ({ file, isSelected, onSelect }) => {
  const filename = file.path.split('/').pop() || file.path;
  const folderPath = file.path.substring(0, file.path.lastIndexOf('/'));

  let Icon = FileIcon;
  let colorClass = "text-slate-500";
  let badge = null;

  if (file.status === 'added') {
    colorClass = "text-emerald-600";
    badge = <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase">New</span>;
  } else if (file.status === 'deleted') {
    colorClass = "text-rose-600";
    badge = <span className="bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase">Del</span>;
  } else if (file.status === 'modified') {
    colorClass = file.isResolved ? "text-indigo-600" : "text-amber-600";
    badge = file.isResolved ?
      <span className="bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider flex items-center gap-1"><Check size={10} /> Done</span> :
      <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase">Conf</span>;
  } else if (file.status === 'identical') {
    badge = <span className="text-slate-400 text-[10px] font-medium tracking-wider uppercase">Same</span>;
  }

  return (
    <button
      onClick={() => onSelect(file.path)}
      className={`w-full text-left px-4 py-2.5 flex flex-col gap-1 transition-colors border-l-[3px] ${isSelected ? 'bg-blue-50 border-blue-500' : 'border-transparent hover:bg-slate-100'
        }`}
    >
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-2 overflow-hidden">
          <Icon size={14} className={`shrink-0 ${colorClass}`} />
          <span className={`text-sm truncate font-medium ${isSelected ? 'text-blue-900' : 'text-slate-700'}`}>{filename}</span>
        </div>
        <div className="shrink-0 ml-2">{badge}</div>
      </div>
      {folderPath && (
        <div className="text-[11px] text-slate-400 truncate pl-6 font-mono">{folderPath}/</div>
      )}
    </button>
  );
};
