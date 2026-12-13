-- Gallery images remain publicly readable, but all mutations must go through
-- the Owner-authorized Edge Function using the service role.
DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND (
        COALESCE(qual, '') ILIKE '%gallery-photos%'
        OR COALESCE(with_check, '') ILIKE '%gallery-photos%'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', policy_record.policyname);
  END LOOP;
END $$;

CREATE POLICY "gallery_photos_public_read"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'gallery-photos');
