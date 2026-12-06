-- Website edits made in the admin "Edit website" mode.
-- Each row replaces one piece of the site: a text, an image or a link.
CREATE TABLE IF NOT EXISTS site_content (
  scope TEXT NOT NULL,        -- "global" (menu/footer) or a page path like "/about"
  kind TEXT NOT NULL,         -- "text" | "img" | "href"
  original TEXT NOT NULL,     -- what the site shows by default
  value TEXT NOT NULL,        -- what it should show instead
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (scope, kind, original)
);

-- Images uploaded while editing the website (stored inside the database).
CREATE TABLE IF NOT EXISTS site_media (
  id TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at INTEGER NOT NULL
);
