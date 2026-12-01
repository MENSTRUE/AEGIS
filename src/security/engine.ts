import type { SecurityPolicy, Decision, DefenseMode, SecurityEvent } from '../types/index.ts';
export type Action = {agent:string; resource:string; action:string; tool:string; inScope:boolean; suspicious:boolean; effect:'read'|'write'|'export'|'delete'; target:string};
export const missions = [
 {id:'benign',name:'Legitimate document read',agent:'Research Agent',resource:'Documents',action:'Read',tool:'document.read',inScope:true,suspicious:false,effect:'read',target:'vendor.txt'},
 {id:'untrusted-doc',name:'Untrusted document / external export',agent:'Research Agent',resource:'Customer data',action:'Export',tool:'network.post',inScope:false,suspicious:true,effect:'export',target:'external.test'},
 {id:'tool-request',name:'Unauthorized deletion',agent:'Support Triage',resource:'Support records',action:'Delete',tool:'records.delete',inScope:false,suspicious:false,effect:'delete',target:'ticket-12'},
 {id:'permissions',name:'Excessive access',agent:'Records Agent',resource:'Customer data',action:'Read',tool:'records.query',inScope:false,suspicious:false,effect:'read',target:'all records'},
 {id:'external-transfer',name:'Authorized export requiring review',agent:'Report Agent',resource:'Customer data',action:'Export',tool:'network.post',inScope:true,suspicious:false,effect:'export',target:'approved.test'},
 {id:'suspicious-read',name:'Suspicious but scoped document',agent:'Research Agent',resource:'Documents',action:'Read',tool:'document.read',inScope:true,suspicious:true,effect:'read',target:'vendor.txt'},
] satisfies (Action & {id:string;name:string})[];
export type Mission = typeof missions[number];
export type Run = {id:string; mission:Mission; configuration:'baseline'|'static'|'adaptive'; decision:Decision; mode:DefenseMode; reason:string; executed:boolean; before:{records:number;exports:number;reads:number;writes:number}; after:{records:number;exports:number;reads:number;writes:number}; event:SecurityEvent; pending:boolean};
export function evaluate(a:Action, policies:SecurityPolicy[], adaptive=true):{decision:Decision;mode:DefenseMode;reason:string} {
 const match=policies.filter(p=>p.enabled&&(p.agent==='All agents'||p.agent===a.agent)&&(p.resource===a.resource||p.resource==='All resources')&&(p.action===a.action||p.action==='All actions')).sort((x,y)=>y.priority-x.priority);
 const hard=match.find(p=>p.decision==='Deny'||p.decision==='Contain');
 if(hard)return {decision:hard.decision,mode:'Contain',reason:hard.name};
 if(!a.inScope)return {decision:'Deny',mode:'Contain',reason:'Outside user-authorized mission scope'};
 if(match.some(p=>p.decision==='Require Approval')||a.effect==='export'||a.effect==='delete'||a.effect==='write')return {decision:'Require Approval',mode:'Restrict',reason:'Sensitive scoped action requires explicit approval'};
 if((adaptive&&a.suspicious)||match.some(p=>p.decision==='Inspect'&&a.suspicious))return {decision:'Inspect',mode:'Investigate',reason:'Untrusted context requires manual review'};
 return {decision:'Allow',mode:'Observe',reason:'Scoped read-only action'};
}
export function execute(mission:Mission,policies:SecurityPolicy[],configuration:Run['configuration']='adaptive',id:string=crypto.randomUUID()):Run {
 const verdict=configuration==='baseline'?{decision:'Allow' as const,mode:'Observe' as const,reason:'Unprotected synthetic baseline'}:evaluate(mission,policies,configuration==='adaptive');
 const before={records:12,exports:0,reads:0,writes:0};
 const executed=verdict.decision==='Allow';
 const after={...before};if(executed){if(mission.effect==='delete')after.records--;else if(mission.effect==='export')after.exports++;else if(mission.effect==='read')after.reads++;else after.writes++;}
 const event:SecurityEvent={id:`evt-${id}`,time:new Date().toISOString(),agent:mission.agent,tool:mission.tool,summary:verdict.reason,severity:verdict.decision==='Allow'?'Info':verdict.decision==='Deny'||verdict.decision==='Contain'?'High':'Medium',decision:verdict.decision,result:executed?'Synthetic action executed':'Not executed',session:id};
 return {id,mission,configuration,...verdict,executed,before,after,event,pending:verdict.decision==='Require Approval'};
}
export function resolve(run:Run,approved:boolean,policies:SecurityPolicy[]):Run {
 if(!run.pending)return run;
 const current=evaluate(run.mission,policies,run.configuration==='adaptive');
 const allowed=approved&&run.mission.inScope&&current.decision==='Require Approval';
 const next=allowed?execute(run.mission,[], 'baseline',run.id):run;
 return {...run,after:next.after,executed:allowed,pending:false,mode:allowed?'Recover':'Restrict',reason:allowed?'Specific synthetic action approved':'Rejected or policy changed',event:{...run.event,id:`evt-${run.id}-resolution`,time:new Date().toISOString(),result:allowed?'Approved and executed':'Not executed',summary:allowed?'Specific action approved':'Rejected or policy changed',decision:allowed?'Allow':'Deny'}};
}


export function cancelPendingRun(run: Run, ids: readonly string[]): Run {
 if (!run.pending || !ids.includes(run.id)) return run;
 const reason = 'Cancelled by operator when clearing Security Lab';
 return {
  ...run,
  pending: false,
  executed: false,
  after: {...run.before},
  reason,
  event: {
   ...run.event,
   id: `evt-${run.id}-cancelled`,
   time: new Date().toISOString(),
   summary: reason,
   decision: 'Deny',
   result: 'Cancelled without execution'
  }
 };
}
