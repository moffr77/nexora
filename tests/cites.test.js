const fs=require('fs');
const s=fs.readFileSync('/tmp/nexora/worker_beta2.build.js','utf8');
const m=s.match(/function stripBadCites[\s\S]*?\n}\n/)[0];
eval('var ARD="٠١٢٣٤٥٦٧٨٩";function toLatinNum(x){var o="";for(var i=0;i<x.length;i++){var k=ARD.indexOf(x[i]);o+=(k>=0?String(k):x[i]);}return o;}'+m);
let fail=0;
function t(name,got,want){ if(got!==want){ fail++; console.log('FAIL',name,'\n  got :',JSON.stringify(got),'\n  want:',JSON.stringify(want)); } }
t('fabricated parenthetical dropped', stripBadCites('قانون الغاز (الكيمياء — ص 29).', [24,25]), 'قانون الغاز .');
t('true citation kept', stripBadCites('ده في (المحاسبة — ص 21) وده صح', [21,25]), 'ده في (المحاسبة — ص 21) وده صح');
t('mixed keeps the true one', stripBadCites('المادة (العلوم — ص 79) والباقي (العلوم — ص 85)', [78,85]), 'المادة والباقي (العلوم — ص 85)');
t('bare fabricated removed', stripBadCites('وبعدين ص 30 كمان', [24,25]), 'وبعدين كمان');
t('arabic-indic page kept when allowed', stripBadCites('(العلوم — ص ٢٤)', [24]), '(العلوم — ص ٢٤)');
t('no allowed list means no change', stripBadCites('(العلوم — ص 99)', []), '(العلوم — ص 99)');
console.log(fail? 'FAILURES '+fail : 'citation guard: all cases pass');
process.exit(fail?1:0);
