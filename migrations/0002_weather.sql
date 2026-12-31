-- 每座城市最近一次的天氣，所有玩家共用。
-- 更新的權利用 next_at 搶：同一時間只有一個請求會去問天氣服務，用量因此有固定上限。
CREATE TABLE weather (
  place TEXT PRIMARY KEY,
  data TEXT,
  next_at INTEGER NOT NULL
) WITHOUT ROWID;
