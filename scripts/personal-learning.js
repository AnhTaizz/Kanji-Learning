'use strict';
function validatePersonalFields(value){
 if('selectedMnemonicId' in value&&(typeof value.selectedMnemonicId!=='string'||value.selectedMnemonicId.length>200))throw Error('Lựa chọn mẹo nhớ không hợp lệ.');
 if('personalMnemonicVi' in value&&(typeof value.personalMnemonicVi!=='string'||value.personalMnemonicVi.length>4000))throw Error('Mẹo cá nhân không hợp lệ.');
 if('mnemonicHistoryVi' in value&&(!Array.isArray(value.mnemonicHistoryVi)||value.mnemonicHistoryVi.length>20||value.mnemonicHistoryVi.some(v=>typeof v!=='string'||v.length>4000)))throw Error('Lịch sử mẹo cá nhân không hợp lệ.');
}
function validatePersonalConfusions(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>500)throw Error('Danh sách cặp tự ghi nhận không hợp lệ.');
 return value.map(pair=>{if(!pair||typeof pair!=='object'||typeof pair.expected!=='string'||[...pair.expected].length!==1||typeof pair.actual!=='string'||[...pair.actual].length!==1||pair.expected===pair.actual||!Number.isSafeInteger(pair.count)||pair.count<1)throw Error('Cặp tự ghi nhận không hợp lệ.');return {...pair}});
}
function getPersonalConfusions(){return validatePersonalConfusions(savedEnvelope.personalConfusions)}
function mergePersonalConfusions(existing,incoming){const map=new Map(existing.map(p=>[p.expected+'|'+p.actual,{...p}]));for(const pair of incoming){const key=pair.expected+'|'+pair.actual,old=map.get(key);map.set(key,{...old,...pair,count:Math.max(old?.count||0,pair.count)})}return validatePersonalConfusions([...map.values()])}
function recordPersonalConfusion(expected,actual){
 const pair={expected,actual,count:1,kind:'learner-reported',reviewStatus:'personal-unverified'};validatePersonalConfusions([pair]);const pairs=getPersonalConfusions(),old=pairs.find(p=>p.expected===expected&&p.actual===actual);if(old)old.count=Math.min(Number.MAX_SAFE_INTEGER,old.count+1);else{if(pairs.length>=500)throw Error('Đã đạt giới hạn 500 cặp cá nhân; hãy xuất bản sao trước khi quản lý thêm.');pairs.push(pair)}const prev=savedEnvelope;savedEnvelope={...savedEnvelope,personalConfusions:pairs};if(saveProgress()===false)savedEnvelope=prev;
}
function setPersonalMnemonic(ch,text,{remember=true}={}){if(typeof text!=='string'||text.length>4000)throw Error('Mẹo quá dài.');const old=record(ch),history=(old.mnemonicHistoryVi||[]).slice();if(remember&&(old.personalMnemonicVi||'')!==text)history.push(old.personalMnemonicVi||'');progress[ch]={...old,personalMnemonicVi:text,mnemonicHistoryVi:history.slice(-10)};saveProgress()}
let mnemonicFocus=null;
document.addEventListener('focusin',e=>{if(e.target.matches('[data-personal-mnemonic]'))mnemonicFocus={character:e.target.dataset.personalMnemonic,remembered:false}});
document.addEventListener('input',e=>{const ch=e.target.dataset.personalMnemonic;if(!ch)return;if(!mnemonicFocus||mnemonicFocus.character!==ch)mnemonicFocus={character:ch,remembered:false};setPersonalMnemonic(ch,e.target.value,{remember:!mnemonicFocus.remembered});mnemonicFocus.remembered=true});
document.addEventListener('click',e=>{const b=e.target.closest('[data-mnemonic-clear],[data-mnemonic-restore]');if(!b)return;const ch=b.dataset.mnemonicClear||b.dataset.mnemonicRestore;if(b.dataset.mnemonicClear)setPersonalMnemonic(ch,'');else{const old=record(ch),history=(old.mnemonicHistoryVi||[]).slice();if(history.length){progress[ch]={...old,personalMnemonicVi:history.pop(),mnemonicHistoryVi:history};saveProgress()}}renderDetail();window.KanjiLearningUI?.render()});
