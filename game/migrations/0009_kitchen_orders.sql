-- Each of five funded slots covers two packs. A delivery consumes its slot
-- for 30 minutes. Cancellation and expiry immediately release reservations.
CREATE TABLE kitchen_deliveries (
 account TEXT NOT NULL REFERENCES residents(account),
 version INTEGER NOT NULL,
 paid_at INTEGER NOT NULL,
 amount INTEGER NOT NULL CHECK(amount=15000),
 PRIMARY KEY(account,version)
);
CREATE INDEX kitchen_paid ON kitchen_deliveries(paid_at);
CREATE VIEW kitchen_budget AS
 SELECT 5 - (SELECT count(*) FROM residents WHERE json_extract(state,'$.kitchenOrder.due')>unixepoch())
          - (SELECT count(*) FROM kitchen_deliveries WHERE paid_at>unixepoch()-1800) AS available;

CREATE TRIGGER settle_kitchen AFTER UPDATE OF version ON residents
WHEN json_extract(NEW.command,'$[1]') IN ('acceptKitchen','deliverKitchen')
BEGIN
 SELECT CASE WHEN json_extract(NEW.command,'$[1]')='deliverKitchen' AND
   (coalesce(json_extract(OLD.state,'$.kitchenOrder.due'),0)<=unixepoch()
    OR json_extract(NEW.state,'$.balance')-json_extract(OLD.state,'$.balance')<>15000
    OR coalesce(json_extract(OLD.state,'$.chipBag'),0)-json_extract(NEW.state,'$.chipBag')<>2)
   THEN RAISE(ABORT,'kitchen-expired') END;
 INSERT INTO kitchen_deliveries
 SELECT NEW.account,NEW.version,unixepoch(),15000 WHERE json_extract(NEW.command,'$[1]')='deliverKitchen';
 SELECT CASE WHEN (SELECT available FROM kitchen_budget)<0 THEN RAISE(ABORT,'kitchen-full') END;
END;

-- Record the buyer's plot in the same seller write as stock, cash and receipt.
DROP TRIGGER pay_chip_seller;
CREATE TRIGGER pay_chip_seller AFTER UPDATE OF version ON residents
WHEN json_extract(NEW.command,'$[1]')='buyChips'
BEGIN
 UPDATE residents SET
  request_id='sale-' || NEW.plot || '-' || NEW.version,
  command=json_array(version,'chipSale',NEW.plot),
  version=version+1,
  state=json_set(
    CASE WHEN json_extract(state,'$.listing.quantity')=1 THEN json_remove(state,'$.listing')
         ELSE json_set(state,'$.listing.quantity',json_extract(state,'$.listing.quantity')-1) END,
    '$.version',version+1,
    '$.chipCustomers',json_set(coalesce(json_extract(state,'$.chipCustomers'),'{}'),'$.p'||NEW.plot,1),
    '$.balance',json_extract(state,'$.balance')+json_extract(NEW.state,'$.purchase.unit')-json_extract(NEW.state,'$.purchase.fee'),
    '$.sale',json_object('plot',NEW.plot,'unit',json_extract(NEW.state,'$.purchase.unit'),
      'fee',json_extract(NEW.state,'$.purchase.fee'),'at',unixepoch())
  )
 WHERE plot=json_extract(NEW.state,'$.purchase.plot') AND account<>NEW.account
   AND json_extract(state,'$.listing.quantity')>0
   AND json_extract(state,'$.listing.unit')=json_extract(NEW.state,'$.purchase.unit')
   AND json_extract(state,'$.listing.ticket')=json_extract(NEW.state,'$.purchase.ticket');
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'table-updated') END;
END;

-- Restore distinct buyers from the server's 0008 sale receipts. Do not replay
-- payments or advance the resident version (which would issue a new receipt).
WITH buyers AS (
 SELECT DISTINCT account,json_extract(command,'$[2]') AS plot
 FROM receipts WHERE request_id LIKE 'sale-%' AND json_extract(command,'$[1]')='chipSale'
), histories AS (
 SELECT account,json_group_object('p'||plot,1) AS customers FROM buyers GROUP BY account
)
UPDATE residents SET state=json_set(state,'$.chipCustomers',
 json((SELECT customers FROM histories WHERE histories.account=residents.account)))
WHERE account IN (SELECT account FROM histories);
