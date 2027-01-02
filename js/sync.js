// Pure three-way merge helpers. A server revision compare-and-swap prevents
// two devices from overwriting each other's complete learning history.
const copyState = value => JSON.parse(JSON.stringify(value));
// JSONB changes object key order; compare values, not serialization order.
function equalState(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const ak=Object.keys(a),bk=Object.keys(b);
  return ak.length===bk.length&&ak.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&equalState(a[k],b[k]));
}
function hasStudyData(p){
  return !!(Object.keys(p.words).length||Object.keys(p.days).length||p.quizzes.length||Object.keys(p.exercises).length||Object.keys(p.grammar).length||Object.keys(p.exerciseReviews||{}).length);
}
function mergedRow(base,local,remote,combine){
  if(equalState(local,base))return remote;
  if(equalState(remote,base)||equalState(local,remote))return local;
  if(local===undefined)return remote;
  if(remote===undefined)return local;
  return combine(base,local,remote);
}
function mergeMaps(base,local,remote,combine){
  const out={};
  for(const key of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)])){
    const record=mergedRow(base[key],local[key],remote[key],combine);
    if(record!==undefined)out[key]=record;
  }
  return out;
}
function mergeStudyProgress(base,local,remote,guestImport=false){
  const conflicts=[];
  const count=(old,a,b)=>guestImport?Math.max(a||0,b||0):Math.max(0,(a||0)+(b||0)-(old||0));
  const words=mergeMaps(base.words,local.words,remote.words,(old,a,b)=>{
    const newer=(a.last||0)>=(b.last||0)?a:b;
    return {...newer,attempts:count(old?.attempts,a.attempts,b.attempts),correct:count(old?.correct,a.correct,b.correct),wrong:count(old?.wrong,a.wrong,b.wrong)};
  });
  const days=mergeMaps(base.days,local.days,remote.days,(_,a,b)=>[...new Set([...a,...b])]);
  const grammar=mergeMaps(base.grammar,local.grammar,remote.grammar,(old,a,b)=>({attempts:count(old?.attempts,a.attempts,b.attempts),done:a.done||b.done}));
  const exercises=mergeMaps(base.exercises,local.exercises,remote.exercises,(old,a,b)=>{
    const row={};
    for(const field of ['draft','answers','checked','done']){
      row[field]=mergedRow(old?.[field],a[field],b[field],(_,x,y)=>{
        if(field==='checked'||field==='done')return !!(x||y);
        if(!x?.length)return y;
        if(!y?.length)return x;
        if(field==='answers'){
          const result=[];
          for(let i=0;i<Math.max(x.length,y.length);i++){
            const localAnswer=x[i]||[],remoteAnswer=y[i]||[],previous=old?.answers?.[i]||[];
            result[i]=Array.from({length:Math.max(localAnswer.length,remoteAnswer.length)},(_,j)=>mergedRow(previous[j],localAnswer[j],remoteAnswer[j],(_,l,r)=>{
              conflicts.push({type:'exercise-answer',local:l,remote:r});return l||r;
            })??'');
          }
          return result;
        }
        conflicts.push({type:'exercise-draft',local:x,remote:y});return x;
      });
    }
    return row;
  });
  const exerciseReviews=mergeMaps(base.exerciseReviews||{},local.exerciseReviews||{},remote.exerciseReviews||{},(old,a,b)=>{
    const newest=(_,x,y)=>(x?.at||0)>=(y?.at||0)?x:y;
    return {items:mergeMaps(old?.items||{},a.items||{},b.items||{},newest),
      self:mergedRow(old?.self,a.self,b.self,newest)??null,
      answerOpen:mergedRow(old?.answerOpen,a.answerOpen,b.answerOpen,(_,x,y)=>!!(x||y))};
  });
  let quizzes;
  if(equalState(local.quizzes,base.quizzes))quizzes=remote.quizzes;
  else if(equalState(remote.quizzes,base.quizzes))quizzes=local.quizzes;
  else{
    const baseKeys=new Set(base.quizzes.map(q=>JSON.stringify(q)));
    const localKeys=new Set(local.quizzes.map(q=>JSON.stringify(q)));
    const remoteKeys=new Set(remote.quizzes.map(q=>JSON.stringify(q)));
    const unique=new Map([...remote.quizzes,...local.quizzes].map(q=>[JSON.stringify(q),q]));
    quizzes=[...unique.entries()].filter(([k])=>!baseKeys.has(k)||(localKeys.has(k)&&remoteKeys.has(k))).map(([,q])=>q).sort((a,b)=>b.date-a.date).slice(0,200);
  }
  return {state:validateProgress({version:1,words,days,quizzes,exercises,grammar,exerciseReviews}),conflicts};
}
