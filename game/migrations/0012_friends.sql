-- One row per unordered pair. Only the recipient can accept the exact invitation.
CREATE TABLE friendships(
 sender INTEGER NOT NULL REFERENCES residents(plot),
 recipient INTEGER NOT NULL REFERENCES residents(plot),
 ticket INTEGER NOT NULL, accepted INTEGER NOT NULL DEFAULT 0,
 CHECK(sender <> recipient)
);
CREATE UNIQUE INDEX friend_pair ON friendships(min(sender,recipient), max(sender,recipient));
CREATE TABLE friend_blocks(owner INTEGER, peer INTEGER, PRIMARY KEY(owner,peer));
CREATE TABLE friend_reports(owner INTEGER, peer INTEGER, created INTEGER, PRIMARY KEY(owner,peer));
CREATE TABLE friend_wait(owner INTEGER, peer INTEGER, until_time INTEGER, PRIMARY KEY(owner,peer));

CREATE TRIGGER friend_action AFTER UPDATE OF command ON residents
WHEN json_extract(NEW.command,'$[1]')='friend'
BEGIN
 SELECT RAISE(ABORT,'friend-changed') WHERE NOT EXISTS(
   SELECT 1 FROM residents WHERE plot=json_extract(NEW.command,'$[2].plot')
     AND plot<>NEW.plot AND json_extract(state,'$.stage')='home');
 SELECT RAISE(ABORT,'friend-changed') WHERE json_extract(NEW.command,'$[2].op')='ask' AND (
   EXISTS(SELECT 1 FROM residents WHERE plot=json_extract(NEW.command,'$[2].plot') AND json_extract(state,'$.noInvites')=1)
   OR EXISTS(SELECT 1 FROM friend_blocks WHERE (owner=NEW.plot AND peer=json_extract(NEW.command,'$[2].plot'))
     OR (peer=NEW.plot AND owner=json_extract(NEW.command,'$[2].plot')))
   OR EXISTS(SELECT 1 FROM friend_wait WHERE owner=NEW.plot AND peer=json_extract(NEW.command,'$[2].plot') AND until_time>unixepoch())
 );
 INSERT OR IGNORE INTO friendships(sender,recipient,ticket)
   SELECT NEW.plot,json_extract(NEW.command,'$[2].plot'),NEW.version WHERE json_extract(NEW.command,'$[2].op')='ask';
 SELECT RAISE(ABORT,'friend-changed') WHERE json_extract(NEW.command,'$[2].op')='ask' AND changes()<>1;
 INSERT OR REPLACE INTO friend_wait SELECT NEW.plot,json_extract(NEW.command,'$[2].plot'),unixepoch()+86400
   WHERE json_extract(NEW.command,'$[2].op')='ask';
 UPDATE friendships SET accepted=1 WHERE json_extract(NEW.command,'$[2].op')='accept'
   AND sender=json_extract(NEW.command,'$[2].plot') AND recipient=NEW.plot AND accepted=0
   AND ticket=json_extract(NEW.command,'$[2].ticket');
 SELECT RAISE(ABORT,'friend-changed') WHERE json_extract(NEW.command,'$[2].op')='accept' AND changes()<>1;
 DELETE FROM friendships WHERE
   ((sender=NEW.plot AND recipient=json_extract(NEW.command,'$[2].plot'))
   OR (recipient=NEW.plot AND sender=json_extract(NEW.command,'$[2].plot')))
   AND (json_extract(NEW.command,'$[2].op') IN ('block','report') OR
   (json_extract(NEW.command,'$[2].op')='remove' AND ticket=json_extract(NEW.command,'$[2].ticket')));
 INSERT OR IGNORE INTO friend_blocks SELECT NEW.plot,json_extract(NEW.command,'$[2].plot')
   WHERE json_extract(NEW.command,'$[2].op') IN ('block','report');
 DELETE FROM friend_blocks WHERE owner=NEW.plot AND peer=json_extract(NEW.command,'$[2].plot')
   AND json_extract(NEW.command,'$[2].op')='unblock';
 INSERT OR IGNORE INTO friend_reports SELECT NEW.plot,json_extract(NEW.command,'$[2].plot'),unixepoch()
   WHERE json_extract(NEW.command,'$[2].op')='report';
END;
CREATE TRIGGER pause_friends AFTER UPDATE OF command ON residents
WHEN json_extract(NEW.command,'$[1]')='invites' AND json_extract(NEW.state,'$.noInvites')=1
BEGIN
 DELETE FROM friendships WHERE recipient=NEW.plot AND accepted=0;
END;
