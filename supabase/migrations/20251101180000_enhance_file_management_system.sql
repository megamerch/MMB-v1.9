/*
  # Enhanced File Management System

  1. Schema Enhancements
    - Add metadata columns to `saved_files`:
      - `is_favorite` (boolean) - Mark files as favorites
      - `color_label` (text) - Color coding for files
      - `last_accessed_at` (timestamp) - Track file access
      - `description` (text) - File description
      - `file_version` (integer) - Version tracking

    - Add columns to `user_folders`:
      - `color` (text) - Folder color coding
      - `is_favorite` (boolean) - Mark folders as favorites
      - `description` (text) - Folder description

    - Create `file_tags` table:
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key)
      - `name` (text) - Tag name
      - `color` (text) - Tag color
      - `created_at` (timestamp)

    - Create `file_tag_assignments` table:
      - `id` (uuid, primary key)
      - `file_id` (uuid, foreign key)
      - `tag_id` (uuid, foreign key)
      - `created_at` (timestamp)

  2. Indexes
    - Add indexes for performance on new columns

  3. Security
    - RLS policies for new tables
*/

-- Add columns to saved_files
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'saved_files' AND column_name = 'is_favorite'
  ) THEN
    ALTER TABLE saved_files ADD COLUMN is_favorite boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'saved_files' AND column_name = 'color_label'
  ) THEN
    ALTER TABLE saved_files ADD COLUMN color_label text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'saved_files' AND column_name = 'last_accessed_at'
  ) THEN
    ALTER TABLE saved_files ADD COLUMN last_accessed_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'saved_files' AND column_name = 'description'
  ) THEN
    ALTER TABLE saved_files ADD COLUMN description text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'saved_files' AND column_name = 'file_version'
  ) THEN
    ALTER TABLE saved_files ADD COLUMN file_version integer DEFAULT 1;
  END IF;
END $$;

-- Add columns to user_folders
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_folders' AND column_name = 'color'
  ) THEN
    ALTER TABLE user_folders ADD COLUMN color text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_folders' AND column_name = 'is_favorite'
  ) THEN
    ALTER TABLE user_folders ADD COLUMN is_favorite boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_folders' AND column_name = 'description'
  ) THEN
    ALTER TABLE user_folders ADD COLUMN description text;
  END IF;
END $$;

-- Create file_tags table
CREATE TABLE IF NOT EXISTS file_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text DEFAULT '#6B7280',
  created_at timestamptz DEFAULT now()
);

-- Create file_tag_assignments table
CREATE TABLE IF NOT EXISTS file_tag_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id uuid NOT NULL REFERENCES saved_files(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES file_tags(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(file_id, tag_id)
);

-- Enable RLS on new tables
ALTER TABLE file_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_tag_assignments ENABLE ROW LEVEL SECURITY;

-- Create policies for file_tags
CREATE POLICY "Users can view own tags"
  ON file_tags
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create own tags"
  ON file_tags
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own tags"
  ON file_tags
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own tags"
  ON file_tags
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Create policies for file_tag_assignments
CREATE POLICY "Users can view own file tag assignments"
  ON file_tag_assignments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM saved_files
      WHERE saved_files.id = file_tag_assignments.file_id
      AND saved_files.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create own file tag assignments"
  ON file_tag_assignments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM saved_files
      WHERE saved_files.id = file_tag_assignments.file_id
      AND saved_files.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own file tag assignments"
  ON file_tag_assignments
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM saved_files
      WHERE saved_files.id = file_tag_assignments.file_id
      AND saved_files.user_id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_saved_files_is_favorite ON saved_files(user_id, is_favorite) WHERE is_favorite = true;
CREATE INDEX IF NOT EXISTS idx_saved_files_color_label ON saved_files(color_label) WHERE color_label IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_saved_files_last_accessed ON saved_files(user_id, last_accessed_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_folders_is_favorite ON user_folders(user_id, is_favorite) WHERE is_favorite = true;
CREATE INDEX IF NOT EXISTS idx_user_folders_color ON user_folders(color) WHERE color IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_file_tags_user_id ON file_tags(user_id);
CREATE INDEX IF NOT EXISTS idx_file_tags_name ON file_tags(user_id, name);

CREATE INDEX IF NOT EXISTS idx_file_tag_assignments_file_id ON file_tag_assignments(file_id);
CREATE INDEX IF NOT EXISTS idx_file_tag_assignments_tag_id ON file_tag_assignments(tag_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for automatic updated_at updates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_saved_files_updated_at'
  ) THEN
    CREATE TRIGGER update_saved_files_updated_at
      BEFORE UPDATE ON saved_files
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_user_folders_updated_at'
  ) THEN
    CREATE TRIGGER update_user_folders_updated_at
      BEFORE UPDATE ON user_folders
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
