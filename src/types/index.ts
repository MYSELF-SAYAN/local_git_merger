export interface FileData {
  name: string;
  size: number;
  content: string;
}

export type ResolutionType = 'source' | 'incoming' | 'both' | 'ai' | null;

export interface BaseChunk {
  id: string;
}

export interface EqualChunk extends BaseChunk {
  type: 'equal';
  lines: string[];
}

export interface ConflictChunk extends BaseChunk {
  type: 'conflict';
  current: string[];
  incoming: string[];
  resolvedWith: ResolutionType;
  resolvedLines: string[];
  aiResolving: boolean;
  aiExplanationLoading: boolean;
  explanation: string | null;
}

export type Chunk = EqualChunk | ConflictChunk;

export interface ToastState {
  message: string;
  type: 'success' | 'error' | 'ai';
}

export interface ProjectFile {
  path: string;
  status: 'added' | 'deleted' | 'modified' | 'identical' | 'binary';
  sourceContent?: string;
  incomingContent?: string;
  chunks: Chunk[];
  isResolved: boolean;
}