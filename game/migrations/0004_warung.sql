-- One shared stall. Villagers eat one cassava a minute, so stock is settled whenever someone trades.
CREATE TABLE warung(
 id INTEGER PRIMARY KEY CHECK(id=1),
 stock INTEGER NOT NULL CHECK(stock>=0),
 at INTEGER NOT NULL
);
INSERT INTO warung(id,stock,at) VALUES(1,12,unixepoch());
-- Runs inside the resident's own update. A full stall cancels the sale, the payment and the receipt together.
CREATE TRIGGER supply_warung AFTER UPDATE OF version ON residents
WHEN COALESCE(json_extract(NEW.state,'$.supplied'),0) > COALESCE(json_extract(OLD.state,'$.supplied'),0)
 OR json_extract(NEW.state,'$.order.due') IS NOT json_extract(OLD.state,'$.order.due')
BEGIN
 UPDATE warung SET
  stock=MAX(0,stock-(unixepoch()-at)/60)
   +COALESCE(json_extract(NEW.state,'$.supplied'),0)-COALESCE(json_extract(OLD.state,'$.supplied'),0),
  at=at+(unixepoch()-at)/60*60;
 SELECT RAISE(ABORT,'warung-penuh')
 WHERE (SELECT stock FROM warung)
  +(SELECT COALESCE(SUM(json_extract(state,'$.order.quantity')),0) FROM residents
    WHERE plot IS NOT NULL AND json_extract(state,'$.order.due')>unixepoch())>30;
END;
