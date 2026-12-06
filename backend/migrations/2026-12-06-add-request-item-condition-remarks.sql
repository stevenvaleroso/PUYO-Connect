ALTER TABLE project_request_items
  ADD COLUMN condition_remarks VARCHAR(500) NOT NULL DEFAULT '' AFTER requested_qty;
