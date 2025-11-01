import React, { useState, useEffect } from 'react';
import { Tag, X, Plus, Edit2, Trash2, Check } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

export interface FileTag {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
}

interface FileTagManagerProps {
  fileId?: string;
  selectedTags?: string[];
  onTagsChange?: (tagIds: string[]) => void;
  showManagement?: boolean;
}

const TAG_COLORS = [
  '#EF4444', '#F97316', '#EAB308', '#22C55E', '#3B82F6',
  '#A855F7', '#EC4899', '#6B7280', '#14B8A6', '#F59E0B'
];

const FileTagManager: React.FC<FileTagManagerProps> = ({
  fileId,
  selectedTags = [],
  onTagsChange,
  showManagement = false
}) => {
  const { user } = useAuth();
  const [tags, setTags] = useState<FileTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateTag, setShowCreateTag] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[0]);
  const [editingTag, setEditingTag] = useState<FileTag | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.id) {
      fetchTags();
    }
  }, [user?.id]);

  const fetchTags = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('file_tags')
        .select('*')
        .eq('user_id', user?.id)
        .order('name');

      if (error) throw error;
      setTags(data || []);
    } catch (err: any) {
      console.error('Failed to fetch tags:', err);
      setError('Failed to load tags');
    } finally {
      setLoading(false);
    }
  };

  const createTag = async () => {
    if (!newTagName.trim()) {
      setError('Tag name is required');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('file_tags')
        .insert({
          user_id: user?.id,
          name: newTagName.trim(),
          color: newTagColor
        })
        .select()
        .single();

      if (error) throw error;

      setTags(prev => [...prev, data]);
      setNewTagName('');
      setShowCreateTag(false);
      setError('');
    } catch (err: any) {
      console.error('Failed to create tag:', err);
      setError('Failed to create tag');
    }
  };

  const updateTag = async (tag: FileTag) => {
    try {
      const { error } = await supabase
        .from('file_tags')
        .update({ name: tag.name, color: tag.color })
        .eq('id', tag.id);

      if (error) throw error;

      setTags(prev => prev.map(t => t.id === tag.id ? tag : t));
      setEditingTag(null);
      setError('');
    } catch (err: any) {
      console.error('Failed to update tag:', err);
      setError('Failed to update tag');
    }
  };

  const deleteTag = async (tagId: string) => {
    if (!window.confirm('Delete this tag? It will be removed from all files.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('file_tags')
        .delete()
        .eq('id', tagId);

      if (error) throw error;

      setTags(prev => prev.filter(t => t.id !== tagId));
      if (onTagsChange && selectedTags.includes(tagId)) {
        onTagsChange(selectedTags.filter(id => id !== tagId));
      }
      setError('');
    } catch (err: any) {
      console.error('Failed to delete tag:', err);
      setError('Failed to delete tag');
    }
  };

  const toggleTagSelection = async (tagId: string) => {
    if (!fileId || !onTagsChange) return;

    const isSelected = selectedTags.includes(tagId);

    try {
      if (isSelected) {
        const { error } = await supabase
          .from('file_tag_assignments')
          .delete()
          .eq('file_id', fileId)
          .eq('tag_id', tagId);

        if (error) throw error;
        onTagsChange(selectedTags.filter(id => id !== tagId));
      } else {
        const { error } = await supabase
          .from('file_tag_assignments')
          .insert({
            file_id: fileId,
            tag_id: tagId
          });

        if (error) throw error;
        onTagsChange([...selectedTags, tagId]);
      }
    } catch (err: any) {
      console.error('Failed to toggle tag:', err);
      setError('Failed to update file tags');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-2 bg-red-50 border border-red-200 rounded text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-gray-900 flex items-center space-x-2">
            <Tag className="h-4 w-4" />
            <span>Tags</span>
          </h4>
          {showManagement && (
            <button
              onClick={() => setShowCreateTag(true)}
              className="text-xs text-green-600 hover:text-green-700 flex items-center space-x-1"
            >
              <Plus className="h-3 w-3" />
              <span>New Tag</span>
            </button>
          )}
        </div>

        {showCreateTag && (
          <div className="p-3 bg-gray-50 border border-gray-200 rounded space-y-2">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Tag name"
              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
              onKeyPress={(e) => e.key === 'Enter' && createTag()}
            />
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-600">Color:</span>
              <div className="flex space-x-1">
                {TAG_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewTagColor(color)}
                    className={`w-6 h-6 rounded border-2 transition-all ${
                      newTagColor === color ? 'border-gray-900 scale-110' : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={createTag}
                className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition-colors"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowCreateTag(false);
                  setNewTagName('');
                }}
                className="px-3 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {tags.length === 0 ? (
            <p className="text-sm text-gray-500">No tags created yet</p>
          ) : (
            tags.map((tag) => (
              <div
                key={tag.id}
                className={`group relative flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-all ${
                  fileId && selectedTags.includes(tag.id)
                    ? 'ring-2 ring-offset-1'
                    : 'opacity-75 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: `${tag.color}20`,
                  color: tag.color,
                  ringColor: tag.color
                }}
              >
                {editingTag?.id === tag.id ? (
                  <div className="flex items-center space-x-1">
                    <input
                      type="text"
                      value={editingTag.name}
                      onChange={(e) => setEditingTag({ ...editingTag, name: e.target.value })}
                      className="w-20 px-1 py-0 text-xs border border-gray-300 rounded"
                      autoFocus
                    />
                    <button
                      onClick={() => updateTag(editingTag)}
                      className="p-0.5 hover:bg-white rounded"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => setEditingTag(null)}
                      className="p-0.5 hover:bg-white rounded"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => fileId && toggleTagSelection(tag.id)}
                      className="flex-1"
                      disabled={!fileId}
                    >
                      {tag.name}
                    </button>
                    {showManagement && (
                      <div className="hidden group-hover:flex items-center space-x-0.5 ml-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTag(tag);
                          }}
                          className="p-0.5 hover:bg-white rounded"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteTag(tag.id);
                          }}
                          className="p-0.5 hover:bg-white rounded"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default FileTagManager;
