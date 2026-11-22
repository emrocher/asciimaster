-- asciimaster: the real schema is created by netlify/functions/lib/db.js on the first request
-- (tables + SQL functions, versioned in lib/schema.js). This migration only makes Netlify create the database.
CREATE TABLE IF NOT EXISTS meta (k text PRIMARY KEY, v text NOT NULL);
