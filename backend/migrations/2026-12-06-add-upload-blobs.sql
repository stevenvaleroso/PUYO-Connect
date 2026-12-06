ALTER TABLE secretariat_documents
  ADD COLUMN file_data LONGBLOB NULL AFTER file_size;

ALTER TABLE organization_officers
  ADD COLUMN photo_data LONGBLOB NULL AFTER photo_filename;

ALTER TABLE organization_officers
  ADD COLUMN photo_mime_type VARCHAR(120) NULL AFTER photo_data;

ALTER TABLE financial_records
  ADD COLUMN evidence_data LONGBLOB NULL AFTER evidence_path;

ALTER TABLE financial_records
  ADD COLUMN evidence_mime_type VARCHAR(120) NULL AFTER evidence_data;
