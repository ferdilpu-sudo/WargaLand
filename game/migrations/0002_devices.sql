-- A device without a row owns the account named by its own hash, as before.
CREATE TABLE devices(
 device TEXT PRIMARY KEY NOT NULL,
 account TEXT NOT NULL,
 created INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE INDEX devices_account ON devices(account);
-- One open code per resident. Only the hash of the code is stored.
CREATE TABLE pairings(
 account TEXT PRIMARY KEY NOT NULL REFERENCES residents(account),
 code TEXT UNIQUE NOT NULL,
 expires INTEGER NOT NULL
);
