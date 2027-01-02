-- An invite reserves one plot. Only the hash of its code is stored.
CREATE TABLE invites(
 plot INTEGER PRIMARY KEY NOT NULL CHECK(plot BETWEEN 1 AND 30),
 code TEXT UNIQUE NOT NULL,
 expires INTEGER NOT NULL,
 account TEXT UNIQUE REFERENCES residents(account)
);
