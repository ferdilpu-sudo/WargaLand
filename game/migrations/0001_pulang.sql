CREATE TABLE residents(
 account TEXT PRIMARY KEY NOT NULL,
 writer TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0),
 plot INTEGER UNIQUE CHECK(plot BETWEEN 1 AND 30),
 state TEXT NOT NULL CHECK(json_valid(state)
    AND json_extract(state,'$.balance')>=0 AND json_extract(state,'$.bag')>=0
    AND json_extract(state,'$.chest')>=0 AND json_extract(state,'$.feast')>=0
    AND json_extract(state,'$.version')=version AND json_extract(state,'$.plot') IS plot),
 request_id TEXT, command TEXT
);
CREATE TABLE receipts(
 account TEXT NOT NULL REFERENCES residents(account),
 request_id TEXT NOT NULL, command TEXT NOT NULL, result TEXT NOT NULL,
 created INTEGER NOT NULL DEFAULT(unixepoch()),
 PRIMARY KEY(account,request_id)
);
CREATE TRIGGER record_action AFTER UPDATE OF version ON residents
BEGIN
 INSERT INTO receipts(account,request_id,command,result)
 VALUES(NEW.account,NEW.request_id,NEW.command,NEW.state);
END;
