-- Terrace tasks live outside the owner's state, so a helper never edits the owner's record.
CREATE TABLE works(
 plot INTEGER NOT NULL CHECK(plot BETWEEN 1 AND 30),
 task INTEGER NOT NULL CHECK(task BETWEEN 0 AND 2),
 npc INTEGER NOT NULL,
 started INTEGER NOT NULL,
 worker TEXT REFERENCES residents(account),
 lease INTEGER NOT NULL DEFAULT 0,
 finished INTEGER,
 PRIMARY KEY(plot,task)
);
-- Each trigger runs inside the resident's own update. RAISE cancels payment, progress and receipt together.
CREATE TRIGGER open_site AFTER UPDATE OF version ON residents
WHEN json_type(NEW.state,'$.terrace') IS NOT NULL AND json_type(OLD.state,'$.terrace') IS NULL
BEGIN
 INSERT INTO works(plot,task,npc,started)
 SELECT NEW.plot,key,value,unixepoch() FROM json_each(NEW.state,'$.terrace.npc');
END;
CREATE TRIGGER assign_task AFTER UPDATE OF version ON residents
WHEN json_type(OLD.state,'$.terrace') IS NOT NULL
 AND json_extract(NEW.state,'$.terrace.npc') IS NOT json_extract(OLD.state,'$.terrace.npc')
BEGIN
 SELECT RAISE(ABORT,'tugas-diambil') WHERE EXISTS(
  SELECT 1 FROM works WHERE plot=NEW.plot AND npc<>json_extract(NEW.state,'$.terrace.npc['||task||']')
   AND (finished IS NOT NULL OR lease>unixepoch()));
 UPDATE works SET npc=json_extract(NEW.state,'$.terrace.npc['||task||']'),started=unixepoch(),worker=NULL,lease=0
 WHERE plot=NEW.plot AND npc<>json_extract(NEW.state,'$.terrace.npc['||task||']');
END;
CREATE TRIGGER take_task AFTER UPDATE OF version ON residents
WHEN json_type(NEW.state,'$.job') IS NOT NULL AND json_type(OLD.state,'$.job') IS NULL
BEGIN
 SELECT RAISE(ABORT,'tugas-diambil') WHERE NOT EXISTS(
  SELECT 1 FROM works WHERE plot=json_extract(NEW.state,'$.job.plot') AND task=json_extract(NEW.state,'$.job.task')
   AND npc=0 AND finished IS NULL AND (worker IS NULL OR worker=NEW.account OR lease<=unixepoch()));
 UPDATE works SET worker=NEW.account,lease=unixepoch()+60
 WHERE plot=json_extract(NEW.state,'$.job.plot') AND task=json_extract(NEW.state,'$.job.task');
END;
CREATE TRIGGER finish_task AFTER UPDATE OF version ON residents
WHEN COALESCE(json_extract(NEW.state,'$.built'),0)>COALESCE(json_extract(OLD.state,'$.built'),0)
BEGIN
 SELECT RAISE(ABORT,'tugas-diambil') WHERE NOT EXISTS(
  SELECT 1 FROM works WHERE plot=json_extract(OLD.state,'$.job.plot') AND task=json_extract(OLD.state,'$.job.task')
   AND npc=0 AND finished IS NULL AND worker=NEW.account);
 UPDATE works SET finished=unixepoch(),lease=0
 WHERE plot=json_extract(OLD.state,'$.job.plot') AND task=json_extract(OLD.state,'$.job.task');
END;
CREATE TRIGGER quit_task AFTER UPDATE OF version ON residents
WHEN json_type(OLD.state,'$.job') IS NOT NULL AND json_type(NEW.state,'$.job') IS NULL
 AND COALESCE(json_extract(NEW.state,'$.built'),0)=COALESCE(json_extract(OLD.state,'$.built'),0)
BEGIN
 UPDATE works SET worker=NULL,lease=0
 WHERE plot=json_extract(OLD.state,'$.job.plot') AND task=json_extract(OLD.state,'$.job.task')
  AND worker=NEW.account AND finished IS NULL;
END;
