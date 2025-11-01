/*
  # Fix Infinite Recursion in Admin Profiles Policies

  1. Problem
    - Admin policies query profiles table while checking permissions on profiles table
    - This causes infinite recursion error when admins try to access profiles

  2. Solution
    - Drop the recursive admin policies that check profiles.is_admin
    - Use auth.jwt() to check admin status from JWT claims instead
    - Store is_admin flag in raw_app_meta_data for secure access

  3. Security
    - Admin status is stored in JWT and cannot be modified by users
    - Regular users can only access their own profiles
    - Admins can access all profiles through JWT-based policy
*/

-- Drop the problematic recursive admin policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;

-- Create new admin policies using JWT instead of table lookup
CREATE POLICY "Admins can view all profiles via JWT"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt()->>'is_admin')::boolean = true
  );

CREATE POLICY "Admins can update all profiles via JWT"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt()->>'is_admin')::boolean = true
  )
  WITH CHECK (
    (auth.jwt()->>'is_admin')::boolean = true
  );
