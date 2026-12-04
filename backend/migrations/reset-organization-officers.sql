-- Destructive: this removes all existing organization roster entries.
DROP TABLE IF EXISTS organization_officers;

CREATE TABLE organization_officers (
  id INT NOT NULL AUTO_INCREMENT,
  officer_name VARCHAR(150) NOT NULL,
  position_title VARCHAR(150) NOT NULL,
  roster_group VARCHAR(50) NOT NULL DEFAULT 'PUYO_EXECUTIVE',
  committee_name VARCHAR(120) DEFAULT NULL,
  photo_filename VARCHAR(255) DEFAULT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  photo_scale DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  photo_pos_x DECIMAL(5,2) NOT NULL DEFAULT 50.00,
  photo_pos_y DECIMAL(5,2) NOT NULL DEFAULT 50.00,
  frame_size INT NOT NULL DEFAULT 72,
  PRIMARY KEY (id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;
