import React from 'react';
import {
  FileText, Image, File, Download, Trash2, Eye, Folder,
  Calendar, HardDrive, ExternalLink, Star, Check
} from 'lucide-react';
import { SavedFile } from './FileManager';

interface EnhancedFileGridProps {
  files: SavedFile[];
  viewMode: 'grid' | 'list';
  selectedFiles: SavedFile[];
  onFileSelect?: (file: SavedFile, isMultiSelect: boolean) => void;
  onFilePreview: (file: SavedFile) => void;
  onFileDelete: (fileId: string) => void;
  multiSelect: boolean;
}

const EnhancedFileGrid: React.FC<EnhancedFileGridProps> = ({
  files,
  viewMode,
  selectedFiles,
  onFileSelect,
  onFilePreview,
  onFileDelete,
  multiSelect
}) => {
  const getFileIcon = (fileType: string, fileName: string) => {
    const extension = fileName.toLowerCase().split('.').pop();

    if (fileType.startsWith('image/') || extension === 'png') {
      return null;
    }
    if (extension === 'pdf') {
      return <FileText className="h-8 w-8 text-red-600" />;
    }
    if (extension === 'eps') {
      return <FileText className="h-8 w-8 text-green-600" />;
    }
    return <File className="h-8 w-8 text-gray-600" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isSelected = (file: SavedFile) => {
    return selectedFiles.some(f => f.id === file.id);
  };

  const handleFileClick = (file: SavedFile, e: React.MouseEvent) => {
    if (onFileSelect) {
      onFileSelect(file, e.ctrlKey || e.metaKey || multiSelect);
    }
  };

  const downloadFile = async (file: SavedFile) => {
    try {
      const response = await fetch(file.file_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.original_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const openPdfInNewTab = (file: SavedFile) => {
    window.open(file.file_url, '_blank');
  };

  const isPdfFile = (file: SavedFile) => {
    const extension = file.name.toLowerCase().split('.').pop();
    return extension === 'pdf' || file.file_type === 'application/pdf';
  };

  if (files.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <div className="text-center">
          <Folder className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p className="text-lg font-medium">No files found</p>
          <p className="text-sm text-gray-500">
            {multiSelect ? 'Upload files using the upload button above' : 'This folder is empty'}
          </p>
        </div>
      </div>
    );
  }

  if (viewMode === 'grid') {
    return (
      <div className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {files.map((file) => {
            const selected = isSelected(file);
            return (
              <div
                key={file.id}
                className={`relative bg-white border-2 rounded-lg p-3 hover:shadow-md transition-all cursor-pointer ${
                  selected ? 'border-green-500 bg-green-50 ring-2 ring-green-500' : 'border-gray-200'
                }`}
                onClick={(e) => handleFileClick(file, e)}
              >
                {multiSelect && (
                  <div className="absolute top-2 left-2 z-10">
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                      selected ? 'bg-green-600 border-green-600' : 'bg-white border-gray-300'
                    }`}>
                      {selected && <Check className="h-3 w-3 text-white" />}
                    </div>
                  </div>
                )}

                {file.is_favorite && (
                  <div className="absolute top-2 right-2 z-10">
                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                  </div>
                )}

                {file.color_label && (
                  <div
                    className="absolute top-0 left-0 w-full h-1 rounded-t-lg"
                    style={{ backgroundColor: file.color_label }}
                  />
                )}

                <div className="aspect-square bg-gray-50 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                  {file.file_type.startsWith('image/') ? (
                    <img
                      src={file.file_url}
                      alt={file.name}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const sibling = e.currentTarget.nextElementSibling as HTMLElement;
                        if (sibling) sibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{ display: file.file_type.startsWith('image/') ? 'none' : 'flex' }}
                  >
                    {getFileIcon(file.file_type, file.name)}
                  </div>
                </div>

                <div className="space-y-1">
                  <h4 className="font-medium text-gray-900 text-sm truncate" title={file.name}>
                    {file.name}
                  </h4>
                  <p className="text-xs text-gray-500">{formatFileSize(file.file_size)}</p>
                  <p className="text-xs text-gray-400">
                    {new Date(file.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex space-x-1 mt-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onFilePreview(file);
                    }}
                    className="flex-1 flex items-center justify-center px-2 py-1.5 bg-green-100 text-green-700 rounded text-xs hover:bg-green-200 transition-colors"
                    title="Preview"
                  >
                    <Eye className="h-3 w-3" />
                  </button>
                  {isPdfFile(file) && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openPdfInNewTab(file);
                      }}
                      className="flex-1 flex items-center justify-center px-2 py-1.5 bg-blue-100 text-blue-700 rounded text-xs hover:bg-blue-200 transition-colors"
                      title="Open PDF"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm('Delete this file?')) {
                        onFileDelete(file.id);
                      }
                    }}
                    className="flex-1 flex items-center justify-center px-2 py-1.5 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="space-y-2">
        {files.map((file) => {
          const selected = isSelected(file);
          return (
            <div
              key={file.id}
              className={`relative flex items-center space-x-4 p-3 border rounded-lg hover:shadow-sm transition-all cursor-pointer ${
                selected ? 'border-green-500 bg-green-50 ring-2 ring-green-500' : 'border-gray-200 bg-white'
              }`}
              onClick={(e) => handleFileClick(file, e)}
            >
              {multiSelect && (
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                  selected ? 'bg-green-600 border-green-600' : 'bg-white border-gray-300'
                }`}>
                  {selected && <Check className="h-3 w-3 text-white" />}
                </div>
              )}

              {file.color_label && (
                <div
                  className="absolute left-0 top-0 bottom-0 w-1"
                  style={{ backgroundColor: file.color_label }}
                />
              )}

              <div className="flex-shrink-0">
                {getFileIcon(file.file_type, file.name)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <h4 className="font-medium text-gray-900 truncate">{file.name}</h4>
                  {file.is_favorite && (
                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500 flex-shrink-0" />
                  )}
                </div>
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <span className="flex items-center space-x-1">
                    <HardDrive className="h-3 w-3" />
                    <span>{formatFileSize(file.file_size)}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>{new Date(file.created_at).toLocaleDateString()}</span>
                  </span>
                  {file.folder_path && (
                    <span className="flex items-center space-x-1">
                      <Folder className="h-3 w-3" />
                      <span className="truncate max-w-xs">{file.folder_path}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex space-x-2 flex-shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onFilePreview(file);
                  }}
                  className="p-2 text-green-600 hover:bg-green-100 rounded transition-colors"
                  title="Preview"
                >
                  <Eye className="h-4 w-4" />
                </button>
                {isPdfFile(file) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openPdfInNewTab(file);
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                    title="Open PDF"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm('Delete this file?')) {
                      onFileDelete(file.id);
                    }
                  }}
                  className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EnhancedFileGrid;
