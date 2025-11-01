import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import FileUploadZone from './FileUploadZone';
import EnhancedFolderTree from './EnhancedFolderTree';
import EnhancedFileGrid from './EnhancedFileGrid';
import EnhancedFilePreview from './EnhancedFilePreview';
import AdvancedSearch, { SearchFilters } from './AdvancedSearch';
import BatchOperationsToolbar from './BatchOperationsToolbar';
import FileTagManager, { FileTag } from './FileTagManager';
import PasswordPromptModal from './PasswordPromptModal';
import AssignToOrderModal from './AssignToOrderModal';
import {
  Folder, FolderPlus, Grid, List, RefreshCw, AlertCircle, Settings
} from 'lucide-react';
import JSZip from 'jszip';

export interface SavedFile {
  id: string;
  name: string;
  original_name: string;
  file_path: string;
  file_url: string;
  file_size: number;
  file_type: string;
  folder_id: string | null;
  folder_path: string;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
  is_favorite?: boolean;
  color_label?: string | null;
  last_accessed_at?: string | null;
  description?: string | null;
  file_version?: number;
}

export interface UserFolder {
  id: string;
  name: string;
  path: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  children?: UserFolder[];
  color?: string | null;
  is_favorite?: boolean;
  description?: string | null;
}

interface EnhancedFileManagerProps {
  onFileSelect?: (file: SavedFile) => void;
  selectedFiles?: SavedFile[];
  multiSelect?: boolean;
  showUploader?: boolean;
  onNewFilesUploaded?: (files: SavedFile[]) => void;
  className?: string;
}

const EnhancedFileManager: React.FC<EnhancedFileManagerProps> = ({
  onFileSelect,
  selectedFiles: externalSelectedFiles = [],
  multiSelect = false,
  showUploader = true,
  onNewFilesUploaded,
  className = ''
}) => {
  const { user, profile } = useAuth();
  const [folders, setFolders] = useState<UserFolder[]>([]);
  const [files, setFiles] = useState<SavedFile[]>([]);
  const [currentFolder, setCurrentFolder] = useState<UserFolder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewFile, setPreviewFile] = useState<SavedFile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [createFolderName, setCreateFolderName] = useState('');
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<SavedFile[]>([]);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<UserFolder | null>(null);
  const [tags, setTags] = useState<FileTag[]>([]);
  const [fileTags, setFileTags] = useState<Map<string, string[]>>(new Map());
  const [showTagManager, setShowTagManager] = useState(false);
  const [showAssignToOrder, setShowAssignToOrder] = useState(false);

  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    searchTerm: '',
    fileTypes: [],
    sizeRange: null,
    dateRange: null,
    folders: [],
    tags: [],
    onlyFavorites: false,
    colorLabels: []
  });

  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      fetchFiles(currentFolder?.id || null);
    }
  }, [currentFolder, user?.id]);

  useEffect(() => {
    if (user?.id) {
      fetchTags();
    }
  }, [user?.id]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      await Promise.all([fetchFolders(), fetchFiles(null)]);
    } catch (error: any) {
      setError('Failed to load file manager data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchFolders = async () => {
    try {
      const { data, error } = await supabase
        .from('user_folders')
        .select('*')
        .eq('user_id', user?.id)
        .order('name');

      if (error) throw error;

      const folderMap = new Map();
      const rootFolders: UserFolder[] = [];

      data?.forEach(folder => {
        folderMap.set(folder.id, { ...folder, children: [] });
      });

      data?.forEach(folder => {
        if (folder.parent_id) {
          const parent = folderMap.get(folder.parent_id);
          if (parent) {
            parent.children.push(folderMap.get(folder.id));
          }
        } else {
          rootFolders.push(folderMap.get(folder.id));
        }
      });

      setFolders(rootFolders);
    } catch (err: any) {
      console.error('Failed to load folders:', err);
      setError('Failed to load folders');
    }
  };

  const fetchFiles = async (folderId?: string | null) => {
    try {
      const query = supabase
        .from('saved_files')
        .select('*')
        .eq('user_id', user?.id);

      if (folderId) {
        query.eq('folder_id', folderId);
      } else {
        query.is('folder_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setFiles(data || []);

      if (data) {
        await fetchFileTagsForFiles(data.map(f => f.id));
      }
    } catch (err: any) {
      setError('Failed to load files');
    }
  };

  const fetchTags = async () => {
    try {
      const { data, error } = await supabase
        .from('file_tags')
        .select('*')
        .eq('user_id', user?.id)
        .order('name');

      if (error) throw error;
      setTags(data || []);
    } catch (err: any) {
      console.error('Failed to fetch tags:', err);
    }
  };

  const fetchFileTagsForFiles = async (fileIds: string[]) => {
    try {
      const { data, error } = await supabase
        .from('file_tag_assignments')
        .select('file_id, tag_id')
        .in('file_id', fileIds);

      if (error) throw error;

      const tagMap = new Map<string, string[]>();
      data?.forEach(assignment => {
        const existing = tagMap.get(assignment.file_id) || [];
        tagMap.set(assignment.file_id, [...existing, assignment.tag_id]);
      });

      setFileTags(tagMap);
    } catch (err: any) {
      console.error('Failed to fetch file tags:', err);
    }
  };

  const createFolder = async () => {
    const folderNameTrimmed = createFolderName.trim();

    if (!folderNameTrimmed) {
      setError('Folder name cannot be empty');
      return;
    }

    if (!/^[a-zA-Z0-9\s_-]+$/.test(folderNameTrimmed)) {
      setError('Folder name can only contain letters, numbers, spaces, hyphens, and underscores');
      return;
    }

    if (!user?.id) {
      setError('Authentication required');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const folderPath = currentFolder
        ? `${currentFolder.path}/${folderNameTrimmed}`
        : folderNameTrimmed;

      const { data: existingFolder } = await supabase
        .from('user_folders')
        .select('id')
        .eq('user_id', user.id)
        .eq('path', folderPath)
        .maybeSingle();

      if (existingFolder) {
        setError(`A folder with the name "${folderNameTrimmed}" already exists in this location`);
        setLoading(false);
        return;
      }

      const { error } = await supabase
        .from('user_folders')
        .insert({
          user_id: user.id,
          name: folderNameTrimmed,
          path: folderPath,
          parent_id: currentFolder?.id || null
        });

      if (error) throw error;

      setCreateFolderName('');
      setShowCreateFolder(false);
      await fetchFolders();
    } catch (err: any) {
      console.error('Error creating folder:', err);
      setError('Failed to create folder');
    } finally {
      setLoading(false);
    }
  };

  const editFolder = async (folder: UserFolder, newName: string) => {
    try {
      const newPath = folder.parent_id
        ? folder.path.replace(folder.name, newName)
        : newName;

      const { error } = await supabase
        .from('user_folders')
        .update({
          name: newName,
          path: newPath,
          updated_at: new Date().toISOString()
        })
        .eq('id', folder.id);

      if (error) throw error;
      await fetchFolders();
      await fetchFiles(currentFolder?.id || null);
    } catch (err: any) {
      setError('Failed to rename folder');
    }
  };

  const handleFolderDelete = (folder: UserFolder) => {
    setFolderToDelete(folder);
    setShowPasswordPrompt(true);
  };

  const confirmFolderDelete = async (password: string) => {
    if (!folderToDelete || !profile?.email) return;

    try {
      const { createClient } = await import('@supabase/supabase-js');
      const tempSupabase = createClient(
        import.meta.env.VITE_SUPABASE_URL,
        import.meta.env.VITE_SUPABASE_ANON_KEY
      );

      const { error: authError } = await tempSupabase.auth.signInWithPassword({
        email: profile.email,
        password: password
      });

      if (authError) {
        throw new Error('Incorrect password');
      }

      const { data: files } = await supabase
        .from('saved_files')
        .select('id')
        .eq('folder_id', folderToDelete.id);

      const { data: subfolders } = await supabase
        .from('user_folders')
        .select('id')
        .eq('parent_id', folderToDelete.id);

      if ((files && files.length > 0) || (subfolders && subfolders.length > 0)) {
        throw new Error('Cannot delete folder: it contains files or subfolders');
      }

      const { error: deleteError } = await supabase
        .from('user_folders')
        .delete()
        .eq('id', folderToDelete.id);

      if (deleteError) throw deleteError;

      if (currentFolder?.id === folderToDelete.id) {
        setCurrentFolder(null);
      }

      await fetchFolders();
      await fetchFiles(null);
      setShowPasswordPrompt(false);
      setFolderToDelete(null);
    } catch (err: any) {
      setError('Failed to delete folder: ' + err.message);
    } finally {
      setShowPasswordPrompt(false);
      setFolderToDelete(null);
    }
  };

  const handleFolderColorChange = async (folder: UserFolder, color: string | null) => {
    try {
      const { error } = await supabase
        .from('user_folders')
        .update({ color })
        .eq('id', folder.id);

      if (error) throw error;
      await fetchFolders();
    } catch (err: any) {
      setError('Failed to update folder color');
    }
  };

  const handleFolderFavoriteToggle = async (folder: UserFolder, isFavorite: boolean) => {
    try {
      const { error } = await supabase
        .from('user_folders')
        .update({ is_favorite: isFavorite })
        .eq('id', folder.id);

      if (error) throw error;
      await fetchFolders();
    } catch (err: any) {
      setError('Failed to update folder favorite');
    }
  };

  const handleFileUpload = async (uploadedFiles: File[]) => {
    setUploading(true);

    try {
      const savedFiles: SavedFile[] = [];

      for (const file of uploadedFiles) {
        const fileName = `${Date.now()}_${file.name}`;
        const filePath = `artwork/${user?.id}/${fileName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('artwork-files')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('artwork-files')
          .getPublicUrl(filePath);

        const { data: savedFile, error: saveError } = await supabase
          .from('saved_files')
          .insert({
            user_id: user?.id,
            folder_id: currentFolder?.id || null,
            name: file.name,
            original_name: file.name,
            file_path: filePath,
            file_url: publicUrl,
            file_size: file.size,
            file_type: file.type,
            folder_path: currentFolder?.path || ''
          })
          .select()
          .single();

        if (saveError) throw saveError;
        savedFiles.push(savedFile);
      }

      if (onNewFilesUploaded) {
        onNewFilesUploaded(savedFiles);
      } else {
        await fetchFiles(currentFolder?.id || null);
      }

      return savedFiles;
    } catch (err: any) {
      setError('Failed to upload files: ' + err.message);
      throw err;
    } finally {
      setUploading(false);
    }
  };

  const deleteFile = async (fileId: string) => {
    try {
      const file = files.find(f => f.id === fileId);
      if (!file) return;

      const { error: storageError } = await supabase.storage
        .from('artwork-files')
        .remove([file.file_path]);

      if (storageError) console.warn('Storage deletion failed:', storageError);

      const { error: dbError } = await supabase
        .from('saved_files')
        .delete()
        .eq('id', fileId);

      if (dbError) throw dbError;

      await fetchFiles(currentFolder?.id || null);
      setSelectedFiles(prev => prev.filter(f => f.id !== fileId));
    } catch (err: any) {
      setError('Failed to delete file');
    }
  };

  const renameFile = async (fileId: string, newName: string) => {
    try {
      const { error } = await supabase
        .from('saved_files')
        .update({
          name: newName,
          updated_at: new Date().toISOString()
        })
        .eq('id', fileId);

      if (error) throw error;
      await fetchFiles(currentFolder?.id || null);

      if (previewFile && previewFile.id === fileId) {
        setPreviewFile({ ...previewFile, name: newName });
      }
    } catch (err: any) {
      setError('Failed to rename file');
      throw err;
    }
  };

  const handleFileFavoriteToggle = async (fileId: string, isFavorite: boolean) => {
    try {
      const { error } = await supabase
        .from('saved_files')
        .update({ is_favorite: isFavorite })
        .eq('id', fileId);

      if (error) throw error;
      await fetchFiles(currentFolder?.id || null);

      if (previewFile && previewFile.id === fileId) {
        setPreviewFile({ ...previewFile, is_favorite: isFavorite });
      }
    } catch (err: any) {
      setError('Failed to update favorite');
    }
  };

  const handleDescriptionUpdate = async (fileId: string, description: string) => {
    try {
      const { error } = await supabase
        .from('saved_files')
        .update({ description })
        .eq('id', fileId);

      if (error) throw error;
      await fetchFiles(currentFolder?.id || null);

      if (previewFile && previewFile.id === fileId) {
        setPreviewFile({ ...previewFile, description });
      }
    } catch (err: any) {
      setError('Failed to update description');
    }
  };

  const handleFileSelect = (file: SavedFile, isMultiSelect: boolean) => {
    if (onFileSelect) {
      onFileSelect(file);
    }

    if (multiSelect || isMultiSelect) {
      setSelectedFiles(prev => {
        const isAlreadySelected = prev.some(f => f.id === file.id);
        if (isAlreadySelected) {
          return prev.filter(f => f.id !== file.id);
        } else {
          return [...prev, file];
        }
      });
    } else {
      setSelectedFiles([file]);
    }
  };

  const handleBatchDelete = async (fileIds: string[]) => {
    try {
      for (const fileId of fileIds) {
        await deleteFile(fileId);
      }
      setSelectedFiles([]);
    } catch (err: any) {
      setError('Failed to delete files');
    }
  };

  const handleBatchDownload = async (files: SavedFile[]) => {
    if (files.length === 1) {
      const response = await fetch(files[0].file_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = files[0].original_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } else {
      const zip = new JSZip();
      for (const file of files) {
        const response = await fetch(file.file_url);
        const blob = await response.blob();
        zip.file(file.original_name, blob);
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const url = window.URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'files.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }
  };

  const handleBatchFavorite = async (fileIds: string[], isFavorite: boolean) => {
    try {
      const { error } = await supabase
        .from('saved_files')
        .update({ is_favorite: isFavorite })
        .in('id', fileIds);

      if (error) throw error;
      await fetchFiles(currentFolder?.id || null);
      setSelectedFiles([]);
    } catch (err: any) {
      setError('Failed to update favorites');
    }
  };

  const handleBatchColorLabel = async (fileIds: string[], color: string | null) => {
    try {
      const { error } = await supabase
        .from('saved_files')
        .update({ color_label: color })
        .in('id', fileIds);

      if (error) throw error;
      await fetchFiles(currentFolder?.id || null);
      setSelectedFiles([]);
    } catch (err: any) {
      setError('Failed to update color labels');
    }
  };

  const applyFilters = (files: SavedFile[]): SavedFile[] => {
    return files.filter(file => {
      if (searchFilters.searchTerm) {
        const searchLower = searchFilters.searchTerm.toLowerCase();
        if (!file.name.toLowerCase().includes(searchLower) &&
            !file.original_name.toLowerCase().includes(searchLower)) {
          return false;
        }
      }

      if (searchFilters.fileTypes.length > 0) {
        const extension = file.name.toLowerCase().split('.').pop() || '';
        if (!searchFilters.fileTypes.includes(extension)) {
          return false;
        }
      }

      if (searchFilters.sizeRange) {
        if (file.file_size < searchFilters.sizeRange.min ||
            file.file_size > searchFilters.sizeRange.max) {
          return false;
        }
      }

      if (searchFilters.dateRange?.start || searchFilters.dateRange?.end) {
        const fileDate = new Date(file.created_at);
        if (searchFilters.dateRange.start && fileDate < new Date(searchFilters.dateRange.start)) {
          return false;
        }
        if (searchFilters.dateRange.end && fileDate > new Date(searchFilters.dateRange.end)) {
          return false;
        }
      }

      if (searchFilters.onlyFavorites && !file.is_favorite) {
        return false;
      }

      if (searchFilters.colorLabels.length > 0) {
        if (!file.color_label || !searchFilters.colorLabels.includes(file.color_label)) {
          return false;
        }
      }

      if (searchFilters.tags.length > 0) {
        const fileTagIds = fileTags.get(file.id) || [];
        const hasMatchingTag = searchFilters.tags.some(tagId => fileTagIds.includes(tagId));
        if (!hasMatchingTag) {
          return false;
        }
      }

      return true;
    });
  };

  const filteredFiles = applyFilters(files);

  const getAllFolders = (folderList: UserFolder[]): Array<{ id: string; name: string }> => {
    const result: Array<{ id: string; name: string }> = [];
    folderList.forEach(folder => {
      result.push({ id: folder.id, name: folder.name });
      if (folder.children && folder.children.length > 0) {
        result.push(...getAllFolders(folder.children));
      }
    });
    return result;
  };

  return (
    <div className={`bg-white rounded-lg shadow-lg overflow-hidden flex flex-col h-full ${className}`}>
      <div className="px-6 py-4 text-white flex-shrink-0" style={{ backgroundColor: '#000000' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Folder className="h-6 w-6" />
            <div>
              <h3 className="text-lg font-semibold">Enhanced File Manager</h3>
              <p className="text-gray-300 text-sm">
                {currentFolder ? currentFolder.path : 'Root Folder'} • {filteredFiles.length} files
                {selectedFiles.length > 0 && ` • ${selectedFiles.length} selected`}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowTagManager(!showTagManager)}
              className={`p-2 rounded transition-colors ${
                showTagManager ? 'text-white bg-gray-700' : 'text-gray-300 hover:text-white hover:bg-gray-700'
              }`}
              title="Manage Tags"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="p-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors"
            >
              {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
            </button>
            <button
              onClick={loadData}
              className="p-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="px-6 py-3 bg-red-50 border-b border-red-200 flex-shrink-0">
          <div className="flex items-center space-x-2 text-red-600">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      {showTagManager && (
        <div className="px-6 py-4 bg-gray-50 border-b flex-shrink-0">
          <FileTagManager showManagement={true} />
        </div>
      )}

      <div className="px-6 py-4 border-b flex-shrink-0">
        <AdvancedSearch
          filters={searchFilters}
          onFiltersChange={setSearchFilters}
          availableFolders={getAllFolders(folders)}
          availableTags={tags}
        />
      </div>

      <div className="flex flex-1 overflow-hidden" style={{ minHeight: '400px' }}>
        <div className="w-1/4 border-r border-gray-200 bg-gray-50 flex flex-col overflow-hidden">
          <div className="p-4 flex-shrink-0 border-b border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-gray-900">Folders</h4>
              <button
                onClick={() => setShowCreateFolder(true)}
                disabled={!user?.id || loading}
                className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Create Folder"
              >
                <FolderPlus className="h-4 w-4" />
              </button>
            </div>

            {showCreateFolder && (
              <div className="p-3 bg-white rounded border">
                <input
                  type="text"
                  value={createFolderName}
                  onChange={(e) => setCreateFolderName(e.target.value)}
                  placeholder="Folder name"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
                  onKeyPress={(e) => e.key === 'Enter' && createFolder()}
                />
                <div className="flex space-x-2 mt-2">
                  <button
                    onClick={createFolder}
                    disabled={loading}
                    className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 disabled:opacity-50"
                  >
                    Create
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateFolder(false);
                      setCreateFolderName('');
                    }}
                    className="px-3 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200">
            <EnhancedFolderTree
              folders={folders}
              currentFolder={currentFolder}
              onFolderSelect={setCurrentFolder}
              onFolderEdit={editFolder}
              onFolderDelete={handleFolderDelete}
              onFolderColorChange={handleFolderColorChange}
              onFolderFavoriteToggle={handleFolderFavoriteToggle}
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            {showUploader && (
              <FileUploadZone
                onUpload={handleFileUpload}
                uploading={uploading}
                currentFolder={currentFolder}
                showQueue={true}
              />
            )}
          </div>

          {selectedFiles.length > 0 && (
            <div className="px-4 pt-4">
              <BatchOperationsToolbar
                selectedFiles={selectedFiles}
                onClearSelection={() => setSelectedFiles([])}
                onBatchDelete={handleBatchDelete}
                onBatchDownload={handleBatchDownload}
                onBatchMove={async () => {}}
                onBatchFavorite={handleBatchFavorite}
                onBatchColorLabel={handleBatchColorLabel}
                onBatchTag={async () => {}}
                onAssignToOrder={() => setShowAssignToOrder(true)}
              />
            </div>
          )}

          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading files...</p>
                </div>
              </div>
            ) : (
              <EnhancedFileGrid
                files={filteredFiles}
                viewMode={viewMode}
                selectedFiles={selectedFiles}
                onFileSelect={handleFileSelect}
                onFilePreview={setPreviewFile}
                onFileDelete={deleteFile}
                multiSelect={multiSelect || selectedFiles.length > 0}
              />
            )}
          </div>
        </div>
      </div>

      {previewFile && (
        <EnhancedFilePreview
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onRename={renameFile}
          onFavoriteToggle={handleFileFavoriteToggle}
          onDescriptionUpdate={handleDescriptionUpdate}
          tags={tags.filter(tag => fileTags.get(previewFile.id)?.includes(tag.id))}
        />
      )}

      {showPasswordPrompt && folderToDelete && (
        <PasswordPromptModal
          isOpen={showPasswordPrompt}
          onClose={() => {
            setShowPasswordPrompt(false);
            setFolderToDelete(null);
          }}
          onConfirm={confirmFolderDelete}
          title="Delete Folder"
          message={`Are you sure you want to delete "${folderToDelete.name}"?`}
        />
      )}

      <AssignToOrderModal
        isOpen={showAssignToOrder}
        onClose={() => setShowAssignToOrder(false)}
        selectedFiles={selectedFiles}
        onAssignComplete={() => {
          setSelectedFiles([]);
          setShowAssignToOrder(false);
        }}
      />
    </div>
  );
};

export default EnhancedFileManager;
