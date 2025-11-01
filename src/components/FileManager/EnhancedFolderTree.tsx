import React, { useState, useEffect } from 'react';
import {
  Folder, FolderOpen, Home, Edit2, Trash2, MoreVertical,
  ChevronRight, ChevronDown, Star, Palette, Info
} from 'lucide-react';
import { UserFolder } from './FileManager';

interface EnhancedFolderTreeProps {
  folders: UserFolder[];
  currentFolder: UserFolder | null;
  onFolderSelect: (folder: UserFolder | null) => void;
  onFolderEdit?: (folder: UserFolder, newName: string) => void;
  onFolderDelete?: (folder: UserFolder) => void;
  onFolderColorChange?: (folder: UserFolder, color: string | null) => void;
  onFolderFavoriteToggle?: (folder: UserFolder, isFavorite: boolean) => void;
}

const FOLDER_COLORS = [
  { name: 'None', value: null, class: 'text-gray-500' },
  { name: 'Red', value: '#EF4444', class: 'text-red-500' },
  { name: 'Orange', value: '#F97316', class: 'text-orange-500' },
  { name: 'Yellow', value: '#EAB308', class: 'text-yellow-500' },
  { name: 'Green', value: '#22C55E', class: 'text-green-500' },
  { name: 'Blue', value: '#3B82F6', class: 'text-blue-500' },
  { name: 'Purple', value: '#A855F7', class: 'text-purple-500' },
  { name: 'Pink', value: '#EC4899', class: 'text-pink-500' },
];

const EnhancedFolderTree: React.FC<EnhancedFolderTreeProps> = ({
  folders,
  currentFolder,
  onFolderSelect,
  onFolderEdit,
  onFolderDelete,
  onFolderColorChange,
  onFolderFavoriteToggle
}) => {
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [showMenuForFolder, setShowMenuForFolder] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [showColorPicker, setShowColorPicker] = useState<string | null>(null);
  const [showFavorites, setShowFavorites] = useState(true);

  useEffect(() => {
    const getAllFolderIds = (folderList: UserFolder[]): string[] => {
      const ids: string[] = [];
      folderList.forEach(folder => {
        ids.push(folder.id);
        if (folder.children && folder.children.length > 0) {
          ids.push(...getAllFolderIds(folder.children));
        }
      });
      return ids;
    };

    const allIds = getAllFolderIds(folders);
    setExpandedFolders(new Set(allIds));
  }, [folders]);

  const toggleFolderExpand = (folderId: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  };

  const handleEditStart = (folder: UserFolder) => {
    setEditingFolderId(folder.id);
    setEditName(folder.name);
    setShowMenuForFolder(null);
  };

  const handleEditSave = (folder: UserFolder) => {
    if (editName.trim() && editName !== folder.name && onFolderEdit) {
      onFolderEdit(folder, editName.trim());
    }
    setEditingFolderId(null);
    setEditName('');
  };

  const handleEditCancel = () => {
    setEditingFolderId(null);
    setEditName('');
  };

  const handleDelete = (folder: UserFolder) => {
    setShowMenuForFolder(null);
    if (onFolderDelete) {
      onFolderDelete(folder);
    }
  };

  const handleColorChange = (folder: UserFolder, color: string | null) => {
    setShowColorPicker(null);
    setShowMenuForFolder(null);
    if (onFolderColorChange) {
      onFolderColorChange(folder, color);
    }
  };

  const handleFavoriteToggle = (folder: UserFolder) => {
    setShowMenuForFolder(null);
    if (onFolderFavoriteToggle) {
      onFolderFavoriteToggle(folder, !folder.is_favorite);
    }
  };

  const getFolderColor = (folder: UserFolder) => {
    if (!folder.color) return 'text-gray-500';
    const colorObj = FOLDER_COLORS.find(c => c.value === folder.color);
    return colorObj?.class || 'text-gray-500';
  };

  const getFavoriteFolders = (folderList: UserFolder[]): UserFolder[] => {
    const favorites: UserFolder[] = [];
    folderList.forEach(folder => {
      if (folder.is_favorite) {
        favorites.push(folder);
      }
      if (folder.children && folder.children.length > 0) {
        favorites.push(...getFavoriteFolders(folder.children));
      }
    });
    return favorites;
  };

  const renderFolder = (folder: UserFolder, level = 0, isFavoriteSection = false) => {
    const isSelected = currentFolder?.id === folder.id;
    const hasChildren = folder.children && folder.children.length > 0;
    const isEditing = editingFolderId === folder.id;
    const showMenu = showMenuForFolder === folder.id;
    const isExpanded = expandedFolders.has(folder.id);
    const folderColorClass = getFolderColor(folder);

    return (
      <div key={`${isFavoriteSection ? 'fav-' : ''}${folder.id}`}>
        <div className="relative group">
          {isEditing ? (
            <div
              className="flex items-center space-x-2 px-2 py-1.5"
              style={{ paddingLeft: `${8 + level * 16}px` }}
            >
              <Folder className={`h-4 w-4 flex-shrink-0 ${folderColorClass}`} />
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') handleEditSave(folder);
                  if (e.key === 'Escape') handleEditCancel();
                }}
                onBlur={() => handleEditSave(folder)}
                className="flex-1 px-1 py-0.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-green-500"
                autoFocus
              />
            </div>
          ) : (
            <div className="flex items-center">
              <div className="flex items-center flex-1">
                {hasChildren && !isFavoriteSection && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFolderExpand(folder.id);
                    }}
                    className="p-0.5 hover:bg-gray-200 rounded transition-colors"
                    style={{ marginLeft: `${level * 16}px` }}
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3 text-gray-600" />
                    ) : (
                      <ChevronRight className="h-3 w-3 text-gray-600" />
                    )}
                  </button>
                )}
                <button
                  onClick={() => onFolderSelect(folder)}
                  className={`flex-1 flex items-center space-x-2 px-2 py-1.5 text-left text-sm rounded transition-colors ${
                    isSelected
                      ? 'bg-green-100 text-green-800 font-medium'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                  style={{ paddingLeft: hasChildren && !isFavoriteSection ? '4px' : `${8 + level * 16}px` }}
                >
                  <div className="relative">
                    {isSelected ? (
                      <FolderOpen className={`h-4 w-4 ${folderColorClass}`} />
                    ) : (
                      <Folder className={`h-4 w-4 ${folderColorClass}`} />
                    )}
                    {folder.is_favorite && (
                      <Star className="h-2 w-2 text-yellow-500 fill-yellow-500 absolute -top-1 -right-1" />
                    )}
                  </div>
                  <span className="truncate">{folder.name}</span>
                  {folder.description && (
                    <Info className="h-3 w-3 text-gray-400" title={folder.description} />
                  )}
                </button>
              </div>

              {(onFolderEdit || onFolderDelete || onFolderColorChange || onFolderFavoriteToggle) && (
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenuForFolder(showMenu ? null : folder.id);
                      setShowColorPicker(null);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-gray-600 rounded transition-all"
                  >
                    <MoreVertical className="h-3 w-3" />
                  </button>

                  {showMenu && (
                    <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[140px]">
                      {onFolderFavoriteToggle && (
                        <button
                          onClick={() => handleFavoriteToggle(folder)}
                          className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          <Star className={`h-3 w-3 ${folder.is_favorite ? 'fill-yellow-500 text-yellow-500' : ''}`} />
                          <span>{folder.is_favorite ? 'Unfavorite' : 'Favorite'}</span>
                        </button>
                      )}
                      {onFolderColorChange && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowColorPicker(folder.id);
                          }}
                          className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          <Palette className="h-3 w-3" />
                          <span>Color</span>
                        </button>
                      )}
                      {onFolderEdit && (
                        <button
                          onClick={() => handleEditStart(folder)}
                          className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Rename</span>
                        </button>
                      )}
                      {onFolderDelete && (
                        <button
                          onClick={() => handleDelete(folder)}
                          className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}

                  {showColorPicker === folder.id && (
                    <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-20 w-32">
                      <div className="grid grid-cols-4 gap-1">
                        {FOLDER_COLORS.map((color) => (
                          <button
                            key={color.name}
                            onClick={() => handleColorChange(folder, color.value)}
                            className={`p-2 rounded hover:bg-gray-100 transition-colors ${
                              folder.color === color.value ? 'bg-gray-100 ring-2 ring-green-500' : ''
                            }`}
                            title={color.name}
                          >
                            <Folder className={`h-4 w-4 ${color.class}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {hasChildren && isExpanded && !isFavoriteSection && (
          <div>
            {folder.children?.map(child => renderFolder(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    const handleClickOutside = () => {
      setShowMenuForFolder(null);
      setShowColorPicker(null);
    };

    if (showMenuForFolder || showColorPicker) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showMenuForFolder, showColorPicker]);

  const favoriteFolders = getFavoriteFolders(folders);

  return (
    <div className="space-y-1">
      <button
        onClick={() => onFolderSelect(null)}
        className={`w-full flex items-center space-x-2 px-2 py-1.5 text-left text-sm rounded transition-colors ${
          !currentFolder
            ? 'bg-green-100 text-green-800 font-medium'
            : 'text-gray-700 hover:bg-gray-100'
        }`}
      >
        <Home className="h-4 w-4 text-gray-500" />
        <span>All Files</span>
      </button>

      {favoriteFolders.length > 0 && (
        <div className="pt-2">
          <button
            onClick={() => setShowFavorites(!showFavorites)}
            className="w-full flex items-center justify-between px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-gray-700"
          >
            <span>Favorites</span>
            {showFavorites ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </button>
          {showFavorites && (
            <div className="mt-1 space-y-1">
              {favoriteFolders.map(folder => renderFolder(folder, 0, true))}
            </div>
          )}
        </div>
      )}

      <div className="pt-2">
        <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">
          All Folders
        </div>
        {folders.map(folder => renderFolder(folder))}
      </div>
    </div>
  );
};

export default EnhancedFolderTree;
