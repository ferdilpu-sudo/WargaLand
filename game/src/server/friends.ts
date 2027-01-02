import type { Peer } from '../home/state.ts'

// Return only this player's ties. Never disclose another player's blocks or reports.
export async function friends(db: D1Database, account: string) {
  const rows = await db.prepare(`SELECT p.plot, coalesce(f.ticket,0) ticket,
    CASE WHEN b.peer IS NOT NULL THEN 'blocked'
         WHEN f.accepted=1 THEN 'friend'
         WHEN f.sender=me.plot THEN 'outgoing'
         WHEN f.recipient=me.plot THEN 'incoming' ELSE 'free' END status
    FROM residents me JOIN residents p ON p.plot<>me.plot
    LEFT JOIN friendships f ON (f.sender=me.plot AND f.recipient=p.plot)
      OR (f.sender=p.plot AND f.recipient=me.plot)
    LEFT JOIN friend_blocks b ON b.owner=me.plot AND b.peer=p.plot
    WHERE me.account=? AND json_extract(me.state,'$.stage')='home'
      AND json_extract(p.state,'$.stage')='home' ORDER BY p.plot`).bind(account).all<Peer>()
  return rows.results
}
