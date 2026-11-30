import {LearningStore} from '../src/server/learning-store';
const db=new LearningStore('.data/qa-general-007/become.sqlite');try{const s=db.list('local').find(s=>s.topic.includes('降息'))!;const requestId='qa-controlled-lease-'+Date.now();db.begin('local',s.id,'transfer',requestId,{});console.log(JSON.stringify({sessionId:s.id,requestId,modelCalls:0,controlledFixture:true}));}finally{db.close();}
