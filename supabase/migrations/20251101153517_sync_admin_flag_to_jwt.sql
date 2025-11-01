/*
  # Sync Admin Flag to JWT Metadata

  1. Purpose
    - Automatically sync is_admin flag from profiles table to auth.users JWT metadata
    - Ensures admin status is always reflected in JWT for RLS policies

  2. Implementation
    - Create function to update raw_app_meta_data when profile changes
    - Create trigger to call function on profile updates

  3. Security
    - Only updates JWT metadata, users cannot modify this directly
    - Ensures consistent admin status across profile and JWT
*/

-- Function to sync is_admin flag to JWT
CREATE OR REPLACE FUNCTION sync_admin_flag_to_jwt()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the auth.users raw_app_meta_data with is_admin flag
  UPDATE auth.users
  SET raw_app_meta_data = 
    COALESCE(raw_app_meta_data, '{}'::jsonb) || 
    jsonb_build_object('is_admin', NEW.is_admin)
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS sync_admin_flag_trigger ON profiles;

-- Create trigger to sync on insert or update
CREATE TRIGGER sync_admin_flag_trigger
  AFTER INSERT OR UPDATE OF is_admin ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_admin_flag_to_jwt();

-- Sync existing admin users
UPDATE auth.users
SET raw_app_meta_data = 
  COALESCE(raw_app_meta_data, '{}'::jsonb) || 
  jsonb_build_object('is_admin', profiles.is_admin)
FROM profiles
WHERE auth.users.id = profiles.id
AND profiles.is_admin = true;
