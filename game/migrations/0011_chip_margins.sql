-- Keep the last five paid packs in the same transaction as the seller receipt.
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
    '$.xp.trading',coalesce(json_extract(state,'$.xp.trading'),0) +
      CASE WHEN json_extract(state,'$.chipCustomers.p'||NEW.plot) IS NOT NULL THEN 0
           WHEN json_extract(state,'$.listing.ticket')=json_extract(state,'$.lastConsignment.ticket') THEN 3
           ELSE 10 END,
    '$.chipCustomers',json_set(coalesce(json_extract(state,'$.chipCustomers'),'{}'),'$.p'||NEW.plot,1),
    '$.balance',json_extract(state,'$.balance')+json_extract(NEW.state,'$.purchase.unit')-json_extract(NEW.state,'$.purchase.fee'),
    -- Preserve scheduled replacement prices. Manual stock uses the market at settlement.
    '$.margins',json_insert(
      CASE WHEN json_array_length(state,'$.margins')>=5
           THEN json_remove(json_extract(state,'$.margins'),'$[0]')
           ELSE coalesce(json_extract(state,'$.margins'),'[]') END,
      '$[#]',json_object(
        'unit',json_extract(NEW.state,'$.purchase.unit'),
        'fee',json_extract(NEW.state,'$.purchase.fee'),
        'cassava',coalesce(
          CASE WHEN json_extract(state,'$.listing.ticket')=json_extract(state,'$.lastConsignment.ticket')
               THEN json_extract(state,'$.lastConsignment.cassava') END,
          (SELECT (reference*110+50)/100 FROM cassava_market WHERE id=1)),
        'at',unixepoch())),
    '$.sale',json_object('plot',NEW.plot,'unit',json_extract(NEW.state,'$.purchase.unit'),
      'fee',json_extract(NEW.state,'$.purchase.fee'),'at',unixepoch())
  )
 WHERE plot=json_extract(NEW.state,'$.purchase.plot') AND account<>NEW.account
   AND json_extract(state,'$.listing.quantity')>0
   AND json_extract(state,'$.listing.unit')=json_extract(NEW.state,'$.purchase.unit')
   AND json_extract(state,'$.listing.ticket')=json_extract(NEW.state,'$.purchase.ticket');
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'table-updated') END;
END;
