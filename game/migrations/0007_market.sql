-- One cassava market in Tejakula. Each funded slot covers one unit up to the price ceiling.
CREATE TABLE cassava_market (
 id INTEGER PRIMARY KEY CHECK(id=1),
 reference INTEGER NOT NULL CHECK(reference BETWEEN 2800 AND 5600),
 previous INTEGER NOT NULL,
 closes INTEGER NOT NULL,
 spent INTEGER NOT NULL CHECK(spent BETWEEN 0 AND 30),
 backup INTEGER NOT NULL CHECK(backup BETWEEN 0 AND 5)
);
INSERT INTO cassava_market VALUES(1,4000,4000,unixepoch()+1800,0,0);

CREATE TABLE stall_quotes (
 account TEXT PRIMARY KEY REFERENCES residents(account),
 token TEXT NOT NULL,
 reference INTEGER NOT NULL,
 expires INTEGER NOT NULL
);
CREATE VIEW open_orders AS
 SELECT json_extract(state,'$.order.quantity') AS qty,json_extract(state,'$.order.due') AS due
 FROM residents WHERE plot IS NOT NULL AND json_extract(state,'$.order.due') IS NOT NULL;

-- Same SQLite statement as the bag, wallet, receipt and the P1 capacity trigger.
CREATE TRIGGER market_trade AFTER UPDATE OF version ON residents
WHEN json_extract(NEW.command,'$[1]') IN ('buy','supply','accept','deliver','backup')
BEGIN
 SELECT RAISE(ABORT,'market-expired')
 WHERE (SELECT closes FROM cassava_market)<=unixepoch()
 OR (json_extract(NEW.command,'$[1]')='deliver' AND json_extract(OLD.state,'$.order.due')<=unixepoch())
 OR (json_extract(NEW.command,'$[1]')<>'deliver' AND NOT EXISTS(
   SELECT 1 FROM stall_quotes WHERE account=NEW.account AND expires>unixepoch()
   AND token=json_extract(NEW.command,'$[2].token')));

 UPDATE warung SET stock=MAX(0,stock-(unixepoch()-at)/60),
  at=at+(unixepoch()-at)/60*60 WHERE json_extract(NEW.command,'$[1]')='buy';
 SELECT RAISE(ABORT,'market-empty') WHERE json_extract(NEW.command,'$[1]')='buy'
  AND (SELECT stock FROM warung)<1;
 UPDATE warung SET stock=stock-1 WHERE json_extract(NEW.command,'$[1]')='buy';

 SELECT RAISE(ABORT,'market-budget') FROM cassava_market WHERE json_extract(NEW.command,'$[1]')='backup'
  AND (backup>=5 OR spent+(SELECT COALESCE(SUM(qty),0) FROM open_orders WHERE due>unixepoch())<30);
 UPDATE cassava_market SET backup=backup+1 WHERE json_extract(NEW.command,'$[1]')='backup';

 SELECT RAISE(ABORT,'market-budget') FROM cassava_market
 WHERE spent+(SELECT COALESCE(SUM(qty),0) FROM open_orders WHERE due>unixepoch())
  +COALESCE(json_extract(NEW.state,'$.supplied'),0)-COALESCE(json_extract(OLD.state,'$.supplied'),0)>30;
 UPDATE cassava_market SET spent=spent+
  COALESCE(json_extract(NEW.state,'$.supplied'),0)-COALESCE(json_extract(OLD.state,'$.supplied'),0)
 WHERE json_extract(NEW.command,'$[1]') IN ('supply','deliver');
END;
