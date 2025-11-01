import React from 'react';
import EnhancedFileManager from '../components/FileManager/EnhancedFileManager';

const MyFiles: React.FC = () => {
  return (
    <div className="h-full bg-gray-50 py-8 flex flex-col">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex-1 flex flex-col">
        <div className="mb-6 flex-shrink-0">
          <h1 className="text-3xl font-bold text-gray-900">My Files</h1>
          <p className="mt-2 text-gray-600">
            Manage, organize, and preview your uploaded files. Use folders, tags, and colors to stay organized.
          </p>
        </div>

        <div className="flex-1 flex flex-col min-h-0">
          <EnhancedFileManager
            multiSelect={true}
            showUploader={true}
            className="h-full"
          />
        </div>
      </div>
    </div>
  );
};

export default MyFiles;
