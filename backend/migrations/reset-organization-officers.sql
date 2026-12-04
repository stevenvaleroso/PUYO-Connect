-- Destructive: this removes all existing organization roster entries.
DROP TABLE IF EXISTS organization_officers;

CREATE TABLE organization_officers (
  id INT NOT NULL AUTO_INCREMENT,
  officer_name VARCHAR(150) NOT NULL,
  position_title VARCHAR(150) NOT NULL,
  roster_group VARCHAR(50) NOT NULL DEFAULT 'PUYO_EXECUTIVE',
  committee_name VARCHAR(120) DEFAULT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;
