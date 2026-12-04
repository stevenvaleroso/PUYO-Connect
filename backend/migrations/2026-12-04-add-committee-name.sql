ALTER TABLE organization_officers
  ADD COLUMN committee_name VARCHAR(120) NULL AFTER roster_group;

UPDATE organization_officers
SET committee_name = 'Program Committee'
WHERE roster_group = 'PROGRAM_COMMITTEE'
  AND (committee_name IS NULL OR TRIM(committee_name) = '');
