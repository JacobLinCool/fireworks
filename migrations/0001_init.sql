-- 計數欄位由觸發器維護：檢查上限只要讀一列，不必每次 COUNT。
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  show TEXT,
  firework_count INTEGER NOT NULL DEFAULT 0,
  claim_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
) WITHOUT ROWID;

-- retired = 1：作者已刪除，但還有人收藏，所以保留給收藏者使用。
CREATE TABLE fireworks (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  recipe TEXT NOT NULL,
  claims INTEGER NOT NULL DEFAULT 0,
  retired INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX fireworks_by_owner ON fireworks (owner_id, created_at) WHERE retired = 0;

CREATE TABLE claims (
  user_id TEXT NOT NULL REFERENCES users(id),
  firework_id TEXT NOT NULL REFERENCES fireworks(id),
  claimed_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, firework_id)
) WITHOUT ROWID;
CREATE INDEX claims_by_firework ON claims (firework_id);

CREATE TRIGGER firework_added AFTER INSERT ON fireworks BEGIN
  UPDATE users SET firework_count = firework_count + 1 WHERE id = NEW.owner_id;
END;

CREATE TRIGGER firework_retired AFTER UPDATE OF retired ON fireworks WHEN OLD.retired = 0 AND NEW.retired = 1 BEGIN
  UPDATE users SET firework_count = firework_count - 1 WHERE id = NEW.owner_id;
  DELETE FROM fireworks WHERE id = NEW.id AND claims = 0;
END;

CREATE TRIGGER claim_added AFTER INSERT ON claims BEGIN
  UPDATE users SET claim_count = claim_count + 1 WHERE id = NEW.user_id;
  UPDATE fireworks SET claims = claims + 1 WHERE id = NEW.firework_id;
END;

CREATE TRIGGER claim_removed AFTER DELETE ON claims BEGIN
  UPDATE users SET claim_count = claim_count - 1 WHERE id = OLD.user_id;
  UPDATE fireworks SET claims = claims - 1 WHERE id = OLD.firework_id;
  DELETE FROM fireworks WHERE id = OLD.firework_id AND retired = 1 AND claims = 0;
END;
