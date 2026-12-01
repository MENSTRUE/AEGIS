import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {initialPolicies} from '../data/fixtures';
import {execute,resolve,cancelPendingRun,type Mission,type Run} from '../security/engine';
import type {SecurityPolicy,DefenseMode,SecurityEvent} from '../types';
function useStore(){
 const [theme,setTheme]=useState<'dark'|'light'>(()=>localStorage.getItem('aegis-theme')==='light'?'light':'dark');
 const [mode,setMode]=useState<DefenseMode>('Observe');
 const [defenseHistory,setDefenseHistory]=useState<{
  from: DefenseMode;
  to: DefenseMode;
  reason: string;
  timestamp: string;
 }[]>([]);
 function recordDefense(next: DefenseMode, event: SecurityEvent){
  if(mode !== next){
   setDefenseHistory(old=>[{
    from:mode,
    to:next,
    reason:event.summary,
    timestamp:event.time
   },...old]);
  }
  setMode(next);
 }
 const [policies,setPolicies]=useState<SecurityPolicy[]>(()=>{try{const p=JSON.parse(localStorage.getItem('aegis-policies')||'null');return Array.isArray(p)?p:initialPolicies}catch{return initialPolicies}});
 const [runs,setRuns]=useState<Run[]>([]);const [events,setEvents]=useState<SecurityEvent[]>([]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('aegis-theme',theme)},[theme]);
 useEffect(()=>{localStorage.setItem('aegis-policies',JSON.stringify(policies))},[policies]);
 function run(m:Mission,configuration:Run['configuration']='adaptive'){const r=execute(m,policies,configuration);setRuns(old=>[r,...old]);setEvents(old=>[r.event,...old]);if(configuration==='adaptive')recordDefense(r.mode,r.event);return r}
 function decide(id:string,approved:boolean){const r=runs.find(x=>x.id===id&&x.pending);if(!r)return;const next=resolve(r,approved,policies);setRuns(old=>old.map(x=>x.id===id?next:x));setEvents(old=>[next.event,...old]);recordDefense(next.mode,next.event)}
 function cancelPending(ids: readonly string[]){
  const cancelled = runs
   .filter(r => r.pending && ids.includes(r.id))
   .map(r => cancelPendingRun(r, ids));
  if (!cancelled.length) return;
  const byId = new Map(cancelled.map(r => [r.id, r]));
  setRuns(old => old.map(r => byId.get(r.id) ?? r));
  setEvents(old => [...cancelled.map(r => r.event), ...old]);
 }
 return {theme,toggleTheme:()=>setTheme(t=>t==='dark'?'light':'dark'),mode,setMode,defenseHistory,policies,addPolicy:(p:SecurityPolicy)=>setPolicies(old=>[p,...old]),togglePolicy:(id:string)=>setPolicies(old=>old.map(p=>p.id===id?{...p,enabled:!p.enabled}:p)),runs,events,run,decide,cancelPending,reset:()=>{setRuns([]);setEvents([]);setDefenseHistory([]);setPolicies(initialPolicies);setMode('Observe')}};
}
const Store=createContext<ReturnType<typeof useStore>|null>(null);
export function PrototypeProvider({children}:{children:ReactNode}){return <Store.Provider value={useStore()}>{children}</Store.Provider>}
export function usePrototype(){const s=useContext(Store);if(!s)throw Error('Missing provider');return s}
