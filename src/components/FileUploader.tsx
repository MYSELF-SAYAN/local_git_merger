import React, { useState, useCallback, useRef } from 'react';
import { UploadCloud, File as FileIcon } from 'lucide-react';
import { FileData } from '../types';

interface FileUploaderProps {
  label: string;
  description: string;
  file: File | FileData | null;
  onFileSelect: (file: File) => void;
  onClear: () => void;
  accentColor: 'rose' | 'emerald';
}

export const FileUploader: React.FC<FileUploaderProps> = ({ label, description, file, onFileSelect, onClear, accentColor }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setIsDragging(true);
    else if (e.type === 'dragleave') setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  }, [onFileSelect]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  if (file) {
    return (
      <div className={`flex flex-col items-center justify-center p-6 border-2 border-solid rounded-xl bg-slate-50 border-${accentColor}-200 transition-all`}>
        <FileIcon size={36} className={`text-${accentColor}-500 mb-2`} />
        <p className="font-semibold text-slate-800 truncate max-w-xs">{file.name}</p>
        <p className="text-xs text-slate-500 mb-4">{(file.size / 1024).toFixed(1)} KB</p>
        <button onClick={onClear} className="text-sm px-3 py-1 text-slate-600 hover:bg-slate-200 rounded-md transition-colors">
          Remove
        </button>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl transition-all cursor-pointer group
        ${isDragging ? `border-${accentColor}-500 bg-${accentColor}-50` : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input ref={fileInputRef} type="file" className="hidden" onChange={handleChange} />
      <div className={`p-4 rounded-full mb-3 bg-${accentColor}-100 text-${accentColor}-600 group-hover:scale-110 transition-transform`}>
        <UploadCloud size={28} />
      </div>
      <p className="font-semibold text-slate-700">{label}</p>
      <p className="text-sm text-slate-500 mt-1 text-center">{description}</p>
      <p className="text-xs text-slate-400 mt-4">Click or drag and drop</p>
    </div>
  );
};