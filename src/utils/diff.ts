import { Chunk, EqualChunk } from '../types';

export const computeDiff = (oldText: string, newText: string): Chunk[] => {
  const oldLines = oldText.split(/\r?\n/);
  const newLines = newText.split(/\r?\n/);

  let start = 0;
  while (start < oldLines.length && start < newLines.length && oldLines[start] === newLines[start]) {
    start++;
  }

  let oldEnd = oldLines.length - 1;
  let newEnd = newLines.length - 1;
  while (oldEnd >= start && newEnd >= start && oldLines[oldEnd] === newLines[newEnd]) {
    oldEnd--;
    newEnd--;
  }

  const midOld = oldLines.slice(start, oldEnd + 1);
  const midNew = newLines.slice(start, newEnd + 1);

  const m = midOld.length;
  const n = midNew.length;
  let lcsMid: string[] = [];

  if (m > 0 && n > 0) {
    if (m * n > 10000000) {
      lcsMid = [];
    } else {
      const dp = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
      for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
          if (midOld[i - 1] === midNew[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
          else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
      let i = m, j = n;
      while (i > 0 && j > 0) {
        if (midOld[i - 1] === midNew[j - 1]) {
          lcsMid.unshift(midOld[i - 1]);
          i--; j--;
        } else if (dp[i - 1][j] > dp[i][j - 1]) {
          i--;
        } else {
          j--;
        }
      }
    }
  }

  const lcsLines = [
    ...oldLines.slice(0, start),
    ...lcsMid,
    ...oldLines.slice(oldEnd + 1)
  ];

  let i = 0, j = 0;
  const chunks: Chunk[] = [];
  const generateId = () => Math.random().toString(36).substring(2, 9);

  for (let k = 0; k < lcsLines.length; k++) {
    const commonLine = lcsLines[k];
    const removed: string[] = [];
    const added: string[] = [];

    while (i < oldLines.length && oldLines[i] !== commonLine) removed.push(oldLines[i++]);
    while (j < newLines.length && newLines[j] !== commonLine) added.push(newLines[j++]);

    if (removed.length > 0 || added.length > 0) {
      chunks.push({ 
        id: generateId(), 
        type: 'conflict', 
        current: removed, 
        incoming: added, 
        resolvedWith: null, 
        resolvedLines: [],
        aiResolving: false,
        aiExplanationLoading: false,
        explanation: null
      });
    }

    let lastChunk = chunks[chunks.length - 1];
    if (!lastChunk || lastChunk.type !== 'equal') {
      chunks.push({ id: generateId(), type: 'equal', lines: [commonLine] });
    } else {
      (lastChunk as EqualChunk).lines.push(commonLine);
    }
    i++; j++;
  }

  const tailRemoved: string[] = [];
  const tailAdded: string[] = [];
  while (i < oldLines.length) tailRemoved.push(oldLines[i++]);
  while (j < newLines.length) tailAdded.push(newLines[j++]);
  
  if (tailRemoved.length > 0 || tailAdded.length > 0) {
    chunks.push({ 
      id: generateId(), 
      type: 'conflict', 
      current: tailRemoved, 
      incoming: tailAdded, 
      resolvedWith: null, 
      resolvedLines: [],
      aiResolving: false,
      aiExplanationLoading: false,
      explanation: null
    });
  }

  return chunks;
};