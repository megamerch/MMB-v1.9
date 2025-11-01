import React, { useRef, useState } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { UserFolder } from './FileManager';

export interface UploadQueueItem {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
}

interface FileUploadZoneProps {
  onUpload: (files: File[]) => Promise<any>;
  uploading: boolean;
  currentFolder: UserFolder | null;
  onUploadProgress?: (fileId: string, progress: number) => void;
  showQueue?: boolean;
}

const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  onUpload,
  uploading,
  currentFolder,
  onUploadProgress,
  showQueue = true
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [showQueuePanel, setShowQueuePanel] = useState(false);

  const ALLOWED_TYPES = {
    'application/pdf': '.pdf',
    'image/png': '.png',
    'application/postscript': '.eps',
    'application/eps': '.eps',
    'application/x-eps': '.eps',
    'image/eps': '.eps',
    'image/x-eps': '.eps'
  };

  const validateFile = (file: File): { valid: boolean; error?: string } => {
    const fileExtension = file.name.toLowerCase().split('.').pop();
    const allowedExtensions = ['pdf', 'png', 'eps'];

    if (!fileExtension || !allowedExtensions.includes(fileExtension)) {
      return {
        valid: false,
        error: `Invalid file type. Only PDF, PNG, and EPS files are allowed.`
      };
    }

    return { valid: true };
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    await processFiles(files);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    await processFiles(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;

    const invalidFiles: { file: File; error: string }[] = [];
    const validFiles: File[] = [];

    files.forEach(file => {
      const validation = validateFile(file);
      if (validation.valid) {
        validFiles.push(file);
      } else {
        invalidFiles.push({ file, error: validation.error || 'Invalid file' });
      }
    });

    if (invalidFiles.length > 0) {
      const errorMessage = invalidFiles
        .map(({ file, error }) => `${file.name}: ${error}`)
        .join('\n');
      alert(`The following files were rejected:\n\n${errorMessage}\n\nOnly PDF, PNG, and EPS files are allowed.`);
    }

    if (validFiles.length > 0) {
      const queueItems: UploadQueueItem[] = validFiles.map(file => ({
        id: `${Date.now()}-${Math.random()}`,
        file,
        progress: 0,
        status: 'pending'
      }));

      setUploadQueue(prev => [...prev, ...queueItems]);
      setShowQueuePanel(true);

      try {
        await onUpload(validFiles);

        setUploadQueue(prev =>
          prev.map(item =>
            queueItems.find(q => q.id === item.id)
              ? { ...item, status: 'completed', progress: 100 }
              : item
          )
        );
      } catch (error: any) {
        setUploadQueue(prev =>
          prev.map(item =>
            queueItems.find(q => q.id === item.id)
              ? { ...item, status: 'error', error: error.message }
              : item
          )
        );
      }
    }
  };

  const removeFromQueue = (id: string) => {
    setUploadQueue(prev => prev.filter(item => item.id !== id));
  };

  const clearCompleted = () => {
    setUploadQueue(prev => prev.filter(item => item.status !== 'completed'));
  };

  const getStatusIcon = (status: UploadQueueItem['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      case 'uploading':
        return <Loader className="h-4 w-4 text-blue-600 animate-spin" />;
      default:
        return <Upload className="h-4 w-4 text-gray-400" />;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const pendingCount = uploadQueue.filter(item => item.status === 'pending' || item.status === 'uploading').length;
  const completedCount = uploadQueue.filter(item => item.status === 'completed').length;

  return (
    <div className="relative">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".png,.pdf,.eps"
        onChange={handleFileSelect}
        className="hidden"
      />

      <div className="flex items-center space-x-2">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium whitespace-nowrap"
        >
          {uploading ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          ) : (
            <Upload className="h-4 w-4" />
          )}
          <span>
            {uploading
              ? 'Uploading...'
              : currentFolder
                ? `Upload to ${currentFolder.name.length > 10 ? currentFolder.name.substring(0, 10) + '...' : currentFolder.name}`
                : 'Upload Files'
            }
          </span>
        </button>

        {showQueue && uploadQueue.length > 0 && (
          <button
            onClick={() => setShowQueuePanel(!showQueuePanel)}
            className="flex items-center space-x-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Upload className="h-4 w-4" />
            <span className="text-sm font-medium">
              {pendingCount > 0 ? `${pendingCount} uploading` : `${completedCount} completed`}
            </span>
          </button>
        )}
      </div>

      {isDragging && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="bg-white rounded-lg p-12 border-4 border-dashed border-green-500 max-w-md">
            <div className="text-center">
              <Upload className="h-16 w-16 text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Drop files here</h3>
              <p className="text-gray-600">
                Upload to {currentFolder ? `"${currentFolder.name}"` : 'Root Folder'}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Accepted: PDF, PNG, EPS
              </p>
            </div>
          </div>
        </div>
      )}

      {showQueuePanel && uploadQueue.length > 0 && (
        <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-40 max-h-96 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-gray-50">
            <h4 className="font-semibold text-gray-900">Upload Queue</h4>
            <div className="flex items-center space-x-2">
              {completedCount > 0 && (
                <button
                  onClick={clearCompleted}
                  className="text-xs text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Clear completed
                </button>
              )}
              <button
                onClick={() => setShowQueuePanel(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto flex-1">
            {uploadQueue.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {getStatusIcon(item.status)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {item.file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(item.file.size)}
                    </p>
                    {item.status === 'error' && item.error && (
                      <p className="text-xs text-red-600 mt-1">{item.error}</p>
                    )}
                    {(item.status === 'uploading' || item.status === 'pending') && (
                      <div className="mt-2 w-full bg-gray-200 rounded-full h-1.5">
                        <div
                          className="bg-green-600 h-1.5 rounded-full transition-all"
                          style={{ width: `${item.progress}%` }}
                        ></div>
                      </div>
                    )}
                  </div>
                  {item.status === 'completed' && (
                    <button
                      onClick={() => removeFromQueue(item.id)}
                      className="flex-shrink-0 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        className="hidden"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      />
    </div>
  );
};

export default FileUploadZone;
