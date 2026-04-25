"use client";
import React from 'react';
import Link from 'next/link';
import { FileText, FolderGit2, SplitSquareHorizontal } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <SplitSquareHorizontal className="text-white" size={20} />
            </div>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">Merge Resolve</h1>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-slate-800 mb-4 tracking-tight">Choose Merge Type</h2>
          <p className="text-lg text-slate-500 max-w-xl mx-auto">
            Select what kind of merge you want to perform. You can resolve conflicts for single files or entire folders.
          </p>
        </div>

      <div className="w-full px-6 md:px-12 lg:px-20 xl:px-32 2xl:px-48">
  <div className="grid md:grid-cols-2 gap-8 max-w-[1800px] mx-auto w-full">
    
    <Link
      href="/file"
      className="group flex flex-col items-center justify-center 
      p-8 md:p-12 xl:p-16 2xl:p-20 
      bg-white rounded-2xl shadow-sm border border-slate-200 
      hover:border-blue-400 hover:shadow-md transition-all"
    >
      <div className="w-16 h-16 md:w-20 md:h-20 xl:w-24 xl:h-24 
      bg-blue-50 text-blue-600 rounded-full flex items-center justify-center 
      mb-6 group-hover:scale-110 transition-transform">
        <FileText size={40} />
      </div>

      <h3 className="text-xl md:text-2xl xl:text-3xl font-semibold text-slate-800 mb-2">
        File Merge
      </h3>

      <p className="text-sm md:text-base xl:text-lg text-slate-500 text-center max-w-md">
        Compare and resolve conflicts between two individual files.
      </p>
    </Link>

    <Link
      href="/folder"
      className="group flex flex-col items-center justify-center 
      p-8 md:p-12 xl:p-16 2xl:p-20 
      bg-white rounded-2xl shadow-sm border border-slate-200 
      hover:border-emerald-400 hover:shadow-md transition-all"
    >
      <div className="w-16 h-16 md:w-20 md:h-20 xl:w-24 xl:h-24 
      bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center 
      mb-6 group-hover:scale-110 transition-transform">
        <FolderGit2 size={40} />
      </div>

      <h3 className="text-xl md:text-2xl xl:text-3xl font-semibold text-slate-800 mb-2">
        Folder Merge
      </h3>

      <p className="text-sm md:text-base xl:text-lg text-slate-500 text-center max-w-md">
        Compare entire directories and resolve conflicts across multiple files.
      </p>
    </Link>

  </div>
</div>
      </main>
    </div>
  );
}