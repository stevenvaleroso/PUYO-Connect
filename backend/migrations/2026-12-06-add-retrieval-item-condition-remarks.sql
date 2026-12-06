ALTER TABLE retrieval_items
  ADD COLUMN condition_remarks VARCHAR(500) NOT NULL DEFAULT '' AFTER quantity;
