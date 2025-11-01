import React, { useState } from 'react';
import {
  Trash2, Download, FolderInput, Star, Palette, Tag, X, CheckSquare, ShoppingCart
} from 'lucide-react';
import { SavedFile } from './FileManager';

interface BatchOperationsToolbarProps {
  selectedFiles: SavedFile[];
  onClearSelection: () => void;
  onBatchDelete: (fileIds: string[]) => Promise<void>;
  onBatchDownload: (files: SavedFile[]) => void;
  onBatchMove: (fileIds: string[], targetFolderId: string | null) => Promise<void>;
  onBatchFavorite: (fileIds: string[], isFavorite: boolean) => Promise<void>;
  onBatchColorLabel: (fileIds: string[], color: string | null) => Promise<void>;
  onBatchTag: (fileIds: string[], tagIds: string[]) => Promise<void>;
  onAssignToOrder?: () => void;
}

const COLOR_LABELS = [
  { value: null, label: 'None', class: 'bg-gray-200' },
  { value: '#EF4444', label: 'Red', class: 'bg-red-500' },
  { value: '#F97316', label: 'Orange', class: 'bg-orange-500' },
  { value: '#EAB308', label: 'Yellow', class: 'bg-yellow-500' },
  { value: '#22C55E', label: 'Green', class: 'bg-green-500' },
  { value: '#3B82F6', label: 'Blue', class: 'bg-blue-500' },
  { value: '#A855F7', label: 'Purple', class: 'bg-purple-500' },
  { value: '#EC4899', label: 'Pink', class: 'bg-pink-500' },
];

const BatchOperationsToolbar: React.FC<BatchOperationsToolbarProps> = ({
  selectedFiles,
  onClearSelection,
  onBatchDelete,
  onBatchDownload,
  onBatchFavorite,
  onBatchColorLabel,
  onAssignToOrder
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [processing, setProcessing] = useState(false);

  if (selectedFiles.length === 0) {
    return null;
  }

  const handleBatchDelete = async () => {
    if (!window.confirm(`Delete ${selectedFiles.length} file(s)? This action cannot be undone.`)) {
      return;
    }

    setProcessing(true);
    try {
      await onBatchDelete(selectedFiles.map(f => f.id));
    } finally {
      setProcessing(false);
    }
  };

  const handleBatchFavorite = async () => {
    setProcessing(true);
    try {
      const allFavorited = selectedFiles.every(f => f.is_favorite);
      await onBatchFavorite(selectedFiles.map(f => f.id), !allFavorited);
    } finally {
      setProcessing(false);
    }
  };

  const handleBatchColorLabel = async (color: string | null) => {
    setProcessing(true);
    try {
      await onBatchColorLabel(selectedFiles.map(f => f.id), color);
      setShowColorPicker(false);
    } finally {
      setProcessing(false);
    }
  };

  const allFavorited = selectedFiles.every(f => f.is_favorite);

  return (
    <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <CheckSquare className="h-5 w-5 text-green-600" />
            <span className="font-medium text-green-900">
              {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
            </span>
          </div>
          <div className="h-5 w-px bg-green-300"></div>
          <div className="flex items-center space-x-2">
            {onAssignToOrder && (
              <button
                onClick={onAssignToOrder}
                disabled={processing}
                className="flex items-center space-x-1 px-3 py-1.5 bg-green-600 text-white border border-green-600 rounded hover:bg-green-700 disabled:opacity-50 transition-colors text-sm font-medium"
                title="Assign to order"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>Assign to Order</span>
              </button>
            )}

            <button
              onClick={() => onBatchDownload(selectedFiles)}
              disabled={processing}
              className="flex items-center space-x-1 px-3 py-1.5 bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 transition-colors text-sm"
              title="Download selected"
            >
              <Download className="h-4 w-4" />
              <span>Download</span>
            </button>

            <button
              onClick={handleBatchFavorite}
              disabled={processing}
              className={`flex items-center space-x-1 px-3 py-1.5 border rounded transition-colors text-sm ${
                allFavorited
                  ? 'bg-yellow-100 text-yellow-700 border-yellow-300 hover:bg-yellow-200'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
              title={allFavorited ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Star className={`h-4 w-4 ${allFavorited ? 'fill-yellow-500' : ''}`} />
              <span>{allFavorited ? 'Unfavorite' : 'Favorite'}</span>
            </button>

            <div className="relative">
              <button
                onClick={() => setShowColorPicker(!showColorPicker)}
                disabled={processing}
                className="flex items-center space-x-1 px-3 py-1.5 bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 transition-colors text-sm"
                title="Set color label"
              >
                <Palette className="h-4 w-4" />
                <span>Color</span>
              </button>

              {showColorPicker && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-10 flex space-x-1">
                  {COLOR_LABELS.map((color) => (
                    <button
                      key={color.label}
                      onClick={() => handleBatchColorLabel(color.value)}
                      className={`w-8 h-8 rounded border-2 border-gray-300 hover:border-gray-900 transition-all ${color.class}`}
                      title={color.label}
                    />
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleBatchDelete}
              disabled={processing}
              className="flex items-center space-x-1 px-3 py-1.5 bg-red-100 text-red-700 border border-red-300 rounded hover:bg-red-200 disabled:opacity-50 transition-colors text-sm"
              title="Delete selected"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        <button
          onClick={onClearSelection}
          disabled={processing}
          className="flex items-center space-x-1 px-3 py-1.5 text-gray-600 hover:text-gray-800 transition-colors text-sm"
        >
          <X className="h-4 w-4" />
          <span>Clear</span>
        </button>
      </div>

      {processing && (
        <div className="mt-2 flex items-center space-x-2 text-sm text-green-700">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
          <span>Processing...</span>
        </div>
      )}
    </div>
  );
};

export default BatchOperationsToolbar;
