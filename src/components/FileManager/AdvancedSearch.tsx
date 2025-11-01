import React, { useState } from 'react';
import { Search, Filter, X, Calendar, HardDrive, FileType, Folder, Tag, Star } from 'lucide-react';

export interface SearchFilters {
  searchTerm: string;
  fileTypes: string[];
  sizeRange: { min: number; max: number } | null;
  dateRange: { start: string; end: string } | null;
  folders: string[];
  tags: string[];
  onlyFavorites: boolean;
  colorLabels: string[];
}

interface AdvancedSearchProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  availableFolders?: Array<{ id: string; name: string }>;
  availableTags?: Array<{ id: string; name: string; color: string }>;
}

const FILE_TYPES = [
  { value: 'pdf', label: 'PDF', icon: '📄' },
  { value: 'png', label: 'PNG', icon: '🖼️' },
  { value: 'eps', label: 'EPS', icon: '📐' },
];

const SIZE_RANGES = [
  { label: 'Any size', value: null },
  { label: 'Less than 1 MB', value: { min: 0, max: 1024 * 1024 } },
  { label: '1 MB - 5 MB', value: { min: 1024 * 1024, max: 5 * 1024 * 1024 } },
  { label: '5 MB - 10 MB', value: { min: 5 * 1024 * 1024, max: 10 * 1024 * 1024 } },
  { label: 'More than 10 MB', value: { min: 10 * 1024 * 1024, max: Infinity } },
];

const COLOR_LABELS = [
  { value: '#EF4444', label: 'Red' },
  { value: '#F97316', label: 'Orange' },
  { value: '#EAB308', label: 'Yellow' },
  { value: '#22C55E', label: 'Green' },
  { value: '#3B82F6', label: 'Blue' },
  { value: '#A855F7', label: 'Purple' },
  { value: '#EC4899', label: 'Pink' },
];

const AdvancedSearch: React.FC<AdvancedSearchProps> = ({
  filters,
  onFiltersChange,
  availableFolders = [],
  availableTags = []
}) => {
  const [showFilters, setShowFilters] = useState(false);

  const updateFilter = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const toggleFileType = (type: string) => {
    const newTypes = filters.fileTypes.includes(type)
      ? filters.fileTypes.filter(t => t !== type)
      : [...filters.fileTypes, type];
    updateFilter('fileTypes', newTypes);
  };

  const toggleFolder = (folderId: string) => {
    const newFolders = filters.folders.includes(folderId)
      ? filters.folders.filter(f => f !== folderId)
      : [...filters.folders, folderId];
    updateFilter('folders', newFolders);
  };

  const toggleTag = (tagId: string) => {
    const newTags = filters.tags.includes(tagId)
      ? filters.tags.filter(t => t !== tagId)
      : [...filters.tags, tagId];
    updateFilter('tags', newTags);
  };

  const toggleColorLabel = (color: string) => {
    const newColors = filters.colorLabels.includes(color)
      ? filters.colorLabels.filter(c => c !== color)
      : [...filters.colorLabels, color];
    updateFilter('colorLabels', newColors);
  };

  const clearAllFilters = () => {
    onFiltersChange({
      searchTerm: '',
      fileTypes: [],
      sizeRange: null,
      dateRange: null,
      folders: [],
      tags: [],
      onlyFavorites: false,
      colorLabels: []
    });
    setShowFilters(false);
  };

  const activeFilterCount =
    filters.fileTypes.length +
    (filters.sizeRange ? 1 : 0) +
    (filters.dateRange ? 1 : 0) +
    filters.folders.length +
    filters.tags.length +
    (filters.onlyFavorites ? 1 : 0) +
    filters.colorLabels.length;

  return (
    <div className="space-y-3">
      <div className="flex items-center space-x-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={filters.searchTerm}
            onChange={(e) => updateFilter('searchTerm', e.target.value)}
            placeholder="Search files..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
            showFilters || activeFilterCount > 0
              ? 'bg-green-600 text-white hover:bg-green-700'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Filter className="h-4 w-4" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 bg-white text-green-600 rounded text-xs font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {showFilters && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-gray-900">Advanced Filters</h4>
            <button
              onClick={clearAllFilters}
              className="text-sm text-red-600 hover:text-red-700 flex items-center space-x-1"
            >
              <X className="h-3 w-3" />
              <span>Clear All</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <FileType className="h-4 w-4" />
                <span>File Types</span>
              </label>
              <div className="space-y-2">
                {FILE_TYPES.map((type) => (
                  <label key={type.value} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.fileTypes.includes(type.value)}
                      onChange={() => toggleFileType(type.value)}
                      className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-700">{type.icon} {type.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <HardDrive className="h-4 w-4" />
                <span>File Size</span>
              </label>
              <select
                value={filters.sizeRange ? JSON.stringify(filters.sizeRange) : 'null'}
                onChange={(e) => updateFilter('sizeRange', e.target.value === 'null' ? null : JSON.parse(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {SIZE_RANGES.map((range, index) => (
                  <option key={index} value={range.value ? JSON.stringify(range.value) : 'null'}>
                    {range.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <Calendar className="h-4 w-4" />
                <span>Date Range</span>
              </label>
              <div className="space-y-2">
                <input
                  type="date"
                  value={filters.dateRange?.start || ''}
                  onChange={(e) => updateFilter('dateRange', {
                    start: e.target.value,
                    end: filters.dateRange?.end || ''
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Start date"
                />
                <input
                  type="date"
                  value={filters.dateRange?.end || ''}
                  onChange={(e) => updateFilter('dateRange', {
                    start: filters.dateRange?.start || '',
                    end: e.target.value
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="End date"
                />
              </div>
            </div>

            {availableFolders.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                  <Folder className="h-4 w-4" />
                  <span>Folders</span>
                </label>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {availableFolders.map((folder) => (
                    <label key={folder.id} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.folders.includes(folder.id)}
                        onChange={() => toggleFolder(folder.id)}
                        className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                      />
                      <span className="text-sm text-gray-700">{folder.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {availableTags.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                  <Tag className="h-4 w-4" />
                  <span>Tags</span>
                </label>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {availableTags.map((tag) => (
                    <label key={tag.id} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.tags.includes(tag.id)}
                        onChange={() => toggleTag(tag.id)}
                        className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                      />
                      <span
                        className="text-sm px-2 py-0.5 rounded font-medium"
                        style={{
                          backgroundColor: `${tag.color}20`,
                          color: tag.color
                        }}
                      >
                        {tag.name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Color Labels</label>
              <div className="flex flex-wrap gap-2">
                {COLOR_LABELS.map((color) => (
                  <button
                    key={color.value}
                    onClick={() => toggleColorLabel(color.value)}
                    className={`w-8 h-8 rounded border-2 transition-all ${
                      filters.colorLabels.includes(color.value)
                        ? 'border-gray-900 scale-110'
                        : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.label}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.onlyFavorites}
                onChange={(e) => updateFilter('onlyFavorites', e.target.checked)}
                className="rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <Star className={`h-4 w-4 ${filters.onlyFavorites ? 'fill-yellow-500 text-yellow-500' : 'text-gray-500'}`} />
              <span className="text-sm font-medium text-gray-700">Show only favorites</span>
            </label>
          </div>
        </div>
      )}

      {activeFilterCount > 0 && !showFilters && (
        <div className="flex flex-wrap gap-2">
          {filters.fileTypes.map((type) => (
            <span
              key={type}
              className="inline-flex items-center space-x-1 px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium"
            >
              <span>{type.toUpperCase()}</span>
              <button
                onClick={() => toggleFileType(type)}
                className="hover:text-green-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {filters.onlyFavorites && (
            <span className="inline-flex items-center space-x-1 px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-medium">
              <Star className="h-3 w-3 fill-current" />
              <span>Favorites</span>
              <button
                onClick={() => updateFilter('onlyFavorites', false)}
                className="hover:text-yellow-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default AdvancedSearch;
