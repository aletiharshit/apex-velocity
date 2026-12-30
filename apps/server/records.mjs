import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {entry} from '../../packages/track-system/catalog.ts'
import {version} from '../../packages/networking/protocol.ts'
export function records(file){
 const db=new DatabaseSync(file)
 db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000')
 db.exec(readFileSync(new URL('./migrations/001-records.sql',import.meta.url),'utf8'))
 const result=db.prepare('INSERT INTO results VALUES (?,?,?,?,?,?,?,?,?,?)')
 const ready=db.prepare('SELECT 1 FROM times LIMIT 1')
 const insert=db.prepare('INSERT INTO times VALUES(?,?,?,?)')
 const top=db.prepare('SELECT name,class,seconds,stamp FROM times WHERE class=? AND stamp>=? ORDER BY seconds ASC LIMIT 50')
 const groups=db.prepare('SELECT DISTINCT class FROM times ORDER BY class')
 return {
  health(){ready.get()},
  finish(race,ranked,config){
    const stamp=Date.now()
    db.exec('BEGIN IMMEDIATE')
    try{
      for(const [i,p] of ranked.entries()){
        if(p.info.bot)continue
        const status=p.finish?'finished':p.car.retired?'retired':'unclassified'
        result.run(race,p.info.name,config.id,entry(config.id).version,JSON.stringify([version,config,p.info.auto]),p.finish?i+1:null,p.finish||null,p.car.lap-1,status,stamp)
      }
      db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
  },
  save(p,config){
    const c=p.car
    if(p.info.bot||p.invalid||c.retired||c.penalty||!Number.isFinite(c.lastLap)||c.lastLap<entry(config.id).metres/110)return
    const group=JSON.stringify([config.id,entry(config.id).version,config.weather,p.info.auto,version,config.rules,config.bots,config.pace,config.laps,config.hour])
    insert.run(p.info.name,group,c.lastLap,Date.now())
  },
  read(group,days=0){
    return {groups:groups.all().map(r=>r.class),rows:top.all(String(group),days===7||days===30?Date.now()-days*86400000:0)}
  },
  close(){db.close()}
 }
}
// Called on authoritative ticks only. A pit visit, missed gate or cut disqualifies this lap.
export function validate(p,t,lap,gate,config,store){
 const c=p.car,s=t.project(c.x,c.z,c.index)
 if(c.ghost>0||c.lane>=0||Math.abs(s.offset)>s.width||!p.info.online||c.autoLimit||c.retired)p.invalid=true
 if(c.lap!==lap){
   if(gate===8&&c.gate===1&&c.lap===lap+1)store.save(p,config)
   p.invalid=c.lane>=0||!p.info.online
 }
}
