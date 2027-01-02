-- Only public terms appear on the village board.
CREATE VIEW chip_tables AS
 SELECT plot, json_extract(state,'$.listing.unit') AS unit,
 json_extract(state,'$.listing.quantity') AS quantity,
 json_extract(state,'$.listing.ticket') AS ticket
 FROM residents WHERE json_extract(state,'$.listing.quantity')>0;

-- The buyer CAS and this seller update share a transaction and roll back together.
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
