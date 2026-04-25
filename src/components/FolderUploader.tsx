import React, { useState, useRef } from 'react';
import { UploadCloud, Folder as FolderIcon } from 'lucide-react';

interface FolderUploaderProps {
  label: string;
  description: string;
  fileCount: number;
  onFilesSelect: (files: File[] | FileList) => void;
  onClear: () => void;
  accentColor: 'rose' | 'emerald';
}

export const FolderUploader: React.FC<FolderUploaderProps> = ({ label, description, fileCount, onFilesSelect, onClear, accentColor }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelect(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files: File[] = [];
    const promises: Promise<void>[] = [];

    // Recursively read directories to preserve folder structure
    const readEntry = (entry: any, path: string = '') => {
      return new Promise<void>((resolve) => {
        if (entry.isFile) {
          entry.file((file: File) => {
            // Reconstruct webkitRelativePath for dropped files
            Object.defineProperty(file, 'webkitRelativePath', {
              value: path + file.name,
              writable: false
            });
            files.push(file);
            resolve();
          });
        } else if (entry.isDirectory) {
          const dirReader = entry.createReader();
          const readEntries = () => {
            dirReader.readEntries((entries: any[]) => {
              if (entries.length === 0) {
                resolve();
              } else {
                const entryPromises = entries.map(e => readEntry(e, path + entry.name + '/'));
                Promise.all(entryPromises).then(() => readEntries()); // read until empty
              }
            });
          };
          readEntries();
        } else {
          resolve();
        }
      });
    };

    if (e.dataTransfer.items) {
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        const item = e.dataTransfer.items[i];
        if (item.kind === 'file' && item.webkitGetAsEntry) {
          const entry = item.webkitGetAsEntry();
          if (entry) {
            promises.push(readEntry(entry));
          }
        }
      }
    }

    await Promise.all(promises);
    if (files.length > 0) {
      onFilesSelect(files);
    }
  };

  if (fileCount > 0) {
    return (
      <div className={`flex flex-col items-center justify-center p-6 border-2 border-solid rounded-xl bg-slate-50 border-${accentColor}-200 transition-all`}>
        <FolderIcon size={36} className={`text-${accentColor}-500 mb-2`} />
        <p className="font-semibold text-slate-800 truncate max-w-xs">{label} Selected</p>
        <p className="text-xs text-slate-500 mb-4">{fileCount} files loaded</p>
        <button
          onClick={onClear}
          className="text-sm px-3 py-1 text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
        >
          Remove Folder
        </button>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl transition-all cursor-pointer group hover:border-${accentColor}-400 hover:bg-${accentColor}-50 ${isDragging ? `border-${accentColor}-500 bg-${accentColor}-50 scale-105` : 'border-slate-300'}`}
      onClick={() => fileInputRef.current?.click()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleChange}
        multiple
        {...{ webkitdirectory: "true", directory: "true" } as any}
      />
      <div className={`p-4 rounded-full mb-3 bg-${accentColor}-100 text-${accentColor}-600 group-hover:scale-110 transition-transform ${isDragging ? 'scale-110' : ''}`}>
        <UploadCloud size={28} />
      </div>
      <p className="font-semibold text-slate-700">{isDragging ? "Drop folder here" : label}</p>
      <p className="text-sm text-slate-500 mt-1 text-center">{isDragging ? "Release to upload" : description}</p>
      <p className="text-xs text-slate-400 mt-4 font-medium">{isDragging ? "..." : "Click or drag & drop folder"}</p>
    </div>
  );
};
