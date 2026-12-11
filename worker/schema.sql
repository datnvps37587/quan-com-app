-- One table holds every record (menu, customers, orders, settings, screenshots).
CREATE TABLE IF NOT EXISTS docs (coll TEXT NOT NULL, id TEXT NOT NULL, data TEXT, day TEXT, updated INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (coll, id));
CREATE INDEX IF NOT EXISTS docs_updated ON docs(updated);
CREATE INDEX IF NOT EXISTS docs_day ON docs(coll, day);
-- The shop code is kept only as a salted hash.
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
