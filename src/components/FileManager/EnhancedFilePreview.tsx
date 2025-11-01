import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X, FileText, Image, File, ZoomIn, ZoomOut, RotateCcw, Edit2,
  Download, Star, Tag, Info, Calendar, HardDrive, Clock, Folder
} from 'lucide-react';
import { SavedFile } from './FileManager';

interface EnhancedFilePreviewProps {
  file: SavedFile;
  onClose: () => void;
  onRename?: (fileId: string, newName: string) => Promise<void>;
  onFavoriteToggle?: (fileId: string, isFavorite: boolean) => Promise<void>;
  onDescriptionUpdate?: (fileId: string, description: string) => Promise<void>;
  tags?: Array<{ id: string; name: string; color: string }>;
}

const EnhancedFilePreview: React.FC<EnhancedFilePreviewProps> = ({
  file,
  onClose,
  onRename,
  onFavoriteToggle,
  onDescriptionUpdate,
  tags = []
}) => {
  const [zoom, setZoom] = useState(1);
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newFileName, setNewFileName] = useState(file.name);
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showMetadata, setShowMetadata] = useState(true);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [description, setDescription] = useState(file.description || '');
  const imageContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.getElementById('root') || document.body;
    setPortalRoot(root);
  }, []);

  useEffect(() => {
    setImageLoading(true);
    setImageError(false);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  }, [file.id, file.file_url]);

  useEffect(() => {
    const container = imageContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setZoom(prev => Math.min(Math.max(prev * delta, 0.1), 5));
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!portalRoot) {
    return null;
  }

  const handleRename = async () => {
    if (!onRename || !newFileName.trim() || newFileName === file.name) {
      setIsRenaming(false);
      return;
    }

    try {
      await onRename(file.id, newFileName.trim());
      setIsRenaming(false);
    } catch (error) {
      console.error('Rename failed:', error);
      alert('Failed to rename file. Please try again.');
    }
  };

  const handleDescriptionSave = async () => {
    if (onDescriptionUpdate) {
      try {
        await onDescriptionUpdate(file.id, description);
        setIsEditingDescription(false);
      } catch (error) {
        console.error('Description update failed:', error);
        alert('Failed to update description.');
      }
    }
  };

  const handleFavoriteToggle = async () => {
    if (onFavoriteToggle) {
      await onFavoriteToggle(file.id, !file.is_favorite);
    }
  };

  const handleDownload = async () => {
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

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev * 1.2, 5));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev / 1.2, 0.1));
  };

  const resetZoom = () => {
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom > 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
      e.preventDefault();
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderFileContent = () => {
    const fileName = file.name.toLowerCase();

    if (file.file_type.startsWith('image/') || fileName.endsWith('.png')) {
      if (imageError) {
        return (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <div className="p-6 bg-red-100 rounded-full mb-4">
              <Image className="h-16 w-16 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to Load Image</h3>
            <p className="text-gray-600 mb-4">The image could not be loaded.</p>
          </div>
        );
      }
      return (
        <div
          ref={imageContainerRef}
          className="flex items-center justify-center p-4 blue-checker-bg overflow-hidden h-full relative"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
        >
          {imageLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
              <div className="flex flex-col items-center space-y-3">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
                <p className="text-sm text-gray-600">Loading image...</p>
              </div>
            </div>
          )}
          <img
            src={file.file_url}
            alt={file.name}
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
              transition: isDragging ? 'none' : 'transform 0.2s ease-in-out',
              maxWidth: zoom === 1 ? '100%' : 'none',
              maxHeight: zoom === 1 ? '100%' : 'none',
              opacity: imageLoading ? 0 : 1,
              userSelect: 'none',
              pointerEvents: 'none',
            }}
            className="object-contain rounded-lg shadow-lg"
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImageLoading(false);
              setImageError(true);
            }}
          />
        </div>
      );
    }

    if (file.file_type === 'application/pdf' || fileName.endsWith('.pdf')) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="p-6 bg-red-100 rounded-full mb-4">
            <FileText className="h-16 w-16 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">PDF File</h3>
          <p className="text-gray-600 mb-4">PDF files cannot be previewed directly. Download to view.</p>
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Download PDF
          </button>
        </div>
      );
    }

    if (fileName.endsWith('.eps')) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="p-6 bg-green-100 rounded-full mb-4">
            <FileText className="h-16 w-16 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">EPS File</h3>
          <p className="text-gray-600 mb-4">EPS files cannot be previewed in the browser.</p>
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Download EPS
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <div className="p-6 bg-gray-100 rounded-full mb-4">
          <File className="h-16 w-16 text-gray-600" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">File Preview</h3>
        <p className="text-gray-600 mb-4">This file type cannot be previewed.</p>
      </div>
    );
  };

  const modalContent = (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-2">
      <div className="bg-white rounded-lg w-[95vw] h-[95vh] overflow-hidden flex">
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between p-4 border-b bg-gray-50">
            <div className="flex items-center space-x-3 flex-1">
              <Image className="h-5 w-5 text-green-600" />
              <div className="flex-1">
                {isRenaming ? (
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={newFileName}
                      onChange={(e) => setNewFileName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRename();
                        if (e.key === 'Escape') setIsRenaming(false);
                      }}
                      className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      autoFocus
                    />
                    <button
                      onClick={handleRename}
                      className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setIsRenaming(false);
                        setNewFileName(file.name);
                      }}
                      className="px-3 py-1 bg-gray-300 text-gray-700 text-sm rounded hover:bg-gray-400 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <h3 className="text-lg font-semibold text-gray-900">{file.name}</h3>
                    <p className="text-sm text-gray-600">
                      {formatFileSize(file.file_size)} • {formatDate(file.created_at)}
                    </p>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {onFavoriteToggle && (
                <button
                  onClick={handleFavoriteToggle}
                  className={`p-2 rounded transition-colors ${
                    file.is_favorite
                      ? 'text-yellow-500 hover:bg-yellow-50'
                      : 'text-gray-400 hover:bg-gray-100'
                  }`}
                  title={file.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <Star className={`h-4 w-4 ${file.is_favorite ? 'fill-yellow-500' : ''}`} />
                </button>
              )}
              <button
                onClick={handleDownload}
                className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                title="Download"
              >
                <Download className="h-4 w-4" />
              </button>
              {onRename && !isRenaming && (
                <button
                  onClick={() => setIsRenaming(true)}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                  title="Rename File"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
              )}
              {file.file_type.startsWith('image/') && (
                <>
                  <div className="w-px h-6 bg-gray-300 mx-2"></div>
                  <button
                    onClick={handleZoomOut}
                    className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-gray-600 min-w-[3rem] text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    onClick={handleZoomIn}
                    className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    onClick={resetZoom}
                    className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                    title="Reset Zoom"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </>
              )}
              <div className="w-px h-6 bg-gray-300 mx-2"></div>
              <button
                onClick={() => setShowMetadata(!showMetadata)}
                className={`p-2 rounded transition-colors ${
                  showMetadata ? 'text-green-600 bg-green-50' : 'text-gray-600 hover:bg-gray-100'
                }`}
                title="Toggle Metadata"
              >
                <Info className="h-4 w-4" />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-hidden">
            {renderFileContent()}
          </div>
        </div>

        {showMetadata && (
          <div className="w-80 border-l bg-gray-50 overflow-y-auto">
            <div className="p-4 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center space-x-2">
                  <Info className="h-4 w-4" />
                  <span>File Information</span>
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-start space-x-2">
                    <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-gray-500">Original Name</p>
                      <p className="text-gray-900 font-medium break-all">{file.original_name}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2">
                    <HardDrive className="h-4 w-4 text-gray-500 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-gray-500">Size</p>
                      <p className="text-gray-900 font-medium">{formatFileSize(file.file_size)}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2">
                    <Calendar className="h-4 w-4 text-gray-500 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-gray-500">Created</p>
                      <p className="text-gray-900 font-medium">{formatDate(file.created_at)}</p>
                    </div>
                  </div>
                  {file.updated_at && file.updated_at !== file.created_at && (
                    <div className="flex items-start space-x-2">
                      <Clock className="h-4 w-4 text-gray-500 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-gray-500">Modified</p>
                        <p className="text-gray-900 font-medium">{formatDate(file.updated_at)}</p>
                      </div>
                    </div>
                  )}
                  {file.folder_path && (
                    <div className="flex items-start space-x-2">
                      <Folder className="h-4 w-4 text-gray-500 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-gray-500">Location</p>
                        <p className="text-gray-900 font-medium">{file.folder_path || 'Root'}</p>
                      </div>
                    </div>
                  )}
                  {file.file_version && (
                    <div className="flex items-start space-x-2">
                      <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-gray-500">Version</p>
                        <p className="text-gray-900 font-medium">v{file.file_version}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Description</h4>
                {isEditingDescription ? (
                  <div className="space-y-2">
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                      rows={4}
                      placeholder="Add a description..."
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={handleDescriptionSave}
                        className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition-colors"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setIsEditingDescription(false);
                          setDescription(file.description || '');
                        }}
                        className="px-3 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm text-gray-700 mb-2">{file.description || 'No description'}</p>
                    {onDescriptionUpdate && (
                      <button
                        onClick={() => setIsEditingDescription(true)}
                        className="text-xs text-green-600 hover:text-green-700"
                      >
                        Edit description
                      </button>
                    )}
                  </div>
                )}
              </div>

              {tags.length > 0 && (
                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center space-x-2">
                    <Tag className="h-4 w-4" />
                    <span>Tags</span>
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <span
                        key={tag.id}
                        className="px-2 py-1 rounded text-xs font-medium"
                        style={{
                          backgroundColor: `${tag.color}20`,
                          color: tag.color
                        }}
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, portalRoot);
};

export default EnhancedFilePreview;
