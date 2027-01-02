-- Neighbours may take a task only while the owner keeps the site open to them.
DROP TRIGGER take_task;
CREATE TRIGGER take_task AFTER UPDATE OF version ON residents
WHEN json_type(NEW.state,'$.job') IS NOT NULL AND json_type(OLD.state,'$.job') IS NULL
BEGIN
 SELECT RAISE(ABORT,'tugas-diambil') WHERE NOT EXISTS(
  SELECT 1 FROM works WHERE plot=json_extract(NEW.state,'$.job.plot') AND task=json_extract(NEW.state,'$.job.task')
   AND npc=0 AND finished IS NULL AND (worker IS NULL OR worker=NEW.account OR lease<=unixepoch()))
  OR NOT EXISTS(
  SELECT 1 FROM residents WHERE plot=json_extract(NEW.state,'$.job.plot')
   AND (account=NEW.account OR json_extract(state,'$.terrace.help')=1));
 UPDATE works SET worker=NEW.account,lease=unixepoch()+60
 WHERE plot=json_extract(NEW.state,'$.job.plot') AND task=json_extract(NEW.state,'$.job.task');
END;
