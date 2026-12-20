/**
 * nexora-beta — beta brain v2 (precomputed inverted index in KV + coverage gate)
 * Index keys: xidx/<family>:<grade>  -> {f,g,books:[id],docs:[[bookIdx,page,len]],avg,post:{term:"d:tf,d:tf"}}
 */
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type,authorization",
  "access-control-max-age": "86400",
};
function json(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: Object.assign({ "content-type": "application/json; charset=utf-8" }, CORS) }); }
function bad(m, c, s) { return json({ error: { message: m, code: c || "error" } }, s || 400); }

function norm(s) {
  return String(s || "").normalize("NFKC")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[\u0640]/g, "")

    .replace(/[إأآا]/g, "ا").replace(/[ىي]/g, "ي").replace(/ة/g, "ه").replace(/[ؤئ]/g, "و")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .toLowerCase().trim();
}
var STOP = { "في": 1, "لخصلي":1,"لخص":1,"لخصه":1,"تلخيص":1,"ملخص":1,"ملخصلي":1,"اعمل":1,"اعملي":1,"اعمللي":1,"امتحن":1,"امتحني":1,"امتحنّي":1,"اختبر":1,"اختبرني":1,"حل":1,"حللي":1,"اسئله":1,"أسئلة":1,"اسئلة":1,"سؤال":1,"سوال":1,"قوليلي":1,"قوللي":1,"عاوز":1,"ممكن":1,"لو":1,"سمحت":1, "من": 1, "على": 1, "عن": 1, "الى": 1, "مع": 1, "هو": 1, "هي": 1, "ده": 1, "دي": 1, "دا": 1, "ايه": 1, "يعني": 1, "اشرح": 1, "اشرحلي": 1, "اشرحلى": 1, "وضح": 1, "فسر": 1, "قولي": 1, "عايز": 1, "ازاي": 1, "ليه": 1, "لماذا": 1, "ما": 1, "ماذا": 1, "هل": 1, "ثم": 1, "او": 1, "و": 1, "بين": 1, "الفرق": 1, "انواع": 1, "كل": 1, "the": 1, "a": 1, "an": 1, "of": 1, "to": 1, "in": 1, "is": 1, "are": 1, "what": 1, "how": 1, "why": 1, "and": 1, "explain": 1, "difference": 1, "between": 1, "كلمه":1,"كلمة":1,"بعد":1,"قبل":1,"جمله":1,"جملة":1,"زي":1,"زى":1,"مثل":1,"لو":1,"عايز":1,"عاوز":1,"اعرف":1,"أعرف":1,"قولى":1,"قوللي":1,"بتاع":1,"بتاعة":1,"حاجه":1,"حاجة":1,"يعنى":1,"يعني":1,"برضو":1,"كمان":1,"تاني":1,"تانى":1,"دلوقتي":1,"النهارده":1,"امتى":1,"إمتى":1,"فين":1,"مين":1,"كام":1,"قد":1,"ايه":1,"إيه":1,"اية":1,"آية":1,"وضح":1,"وضحلي":1,"فسر":1,"فسرلي":1,"اذكر":1,"عرف":1,"عرّف":1,"احسب":1,"احسبلي":1,"اوجد":1,"أوجد":1,"قارن":1,"اذكرلي":1,"بين":1,"الفرق":1,"فرق":1,"ممكن":1,"اقدر":1,"أقدر":1,"محتاج":1,"عندى":1,"عندي":1,"عندك":1,"لى":1,"لي":1,"لى":1,"بس":1,"كده":1,"كدا":1,"هو":1,"هى":1,"هم":1,"انت":1,"إنت":1,"انا":1,"أنا":1,"احنا":1,"إحنا":1,"ولا":1,"او":1,"أو":1,"و":1,"ف":1,"ب":1,"ل":1,"ال":1,"يا":1,"ياريت":1,"خلينا":1,"نبدا":1,"نبدأ":1,"قول":1,"قل":1,"شرح":1,"اشرحلي":1,"اشرحلى":1,"مش":1,"مفيش":1,"فيه":1,"فيها":1,"فيهم":1,"علشان":1,"عشان":1,"لأن":1,"لان":1,"لأنه":1,"لكن":1,"بس":1,"برضه":1,"طيب":1,"تمام":1,"ماشي":1,"please":1,"tell":1,"me":1,"can":1,"you":1,"do":1,"does":1,"did":1,"it":1,"its":1,"this":1,"that":1,"these":1,"those":1,"with":1,"from":1,"for":1,"about":1,"into":1,"than":1,"then":1,"there":1,"here":1,"not":1,"no":1,"yes":1,"be":1,"was":1,"were":1,"has":1,"have":1,"had":1,"will":1,"would":1,"should":1,"could":1,"may":1,"might":1,"must":1,"some":1,"any":1,"all":1,"each":1,"other":1,"more":1,"most":1,"such":1,"only":1,"also":1,"just":1,"very":1,};
function tokens(s) { return norm(s).split(/\s+/).filter(function (t) { return t.length > 1 && !STOP[t]; }); } /* stemmer reverted 2026-12-20: query-only stemming broke the prebuilt index */

var GLOSS = {
  "التاريخ": ["الاسرات", "القدماء", "حضاره", "الفراعنه"],
  "الضوئي": ["التمثيل"], "البناء": ["التمثيل"], "التمثيل": ["الضوئي"],
  "نيوتن": ["الحركه", "العجله", "التسارع", "القانون"],
  "التسارع": ["العجله"], "العجله": ["التسارع"],
  "الخبر": ["المبتدا", "الاسميه"], "المبتدا": ["الخبر"], "الاسم": ["علامات"],
  "الخلافه": ["الراشده", "الامويه", "العباسيه"],
  "الوراثه": ["الجين", "الكروموسوم", "الصفات"],
  "المناعه": ["الاجسام", "المضاد"],
  "الضغط": ["القوه", "المساحه"],
  "السرعه": ["المسافه", "الزمن"],
  "المتجهات": ["المتجه", "المحصله"],
};
var AR_SIB_STRICT = {"Math_EN_Prp1_T1":"Math_Prep1_T1","Science_EN_Prp1_TR1.":"Science_Prep1_T1","Science_FR_Prp1_TR1":"Science_Prep1_T1","Math_EN_Prp2_T1":"Math_Ar_prep2_t1","Math_FR_Prp2_T1":"Math_Ar_prep2_t1","Science_EN_Pep2_T1":"Science_Ar_prep2_t1","Science_FR_Pep2_T1":"Science_Ar_prep2_t1","ICT_EN_Prp2_Tr1":"ICT_ARABIC_Prp2_TR1","Math_EN_prep3_t1":"Math_Ar_prep3_t1","Math_fr_prep3_t1":"Math_Ar_prep3_t1","Science_EN_Prp3_TR1":"Science_AR_Prp3_Tr1","Science_FR_Prp3_TR1":"Science_AR_Prp3_Tr1","ICT_EN_Prp3_TR1":"ICT_ARABIC_Prp3_TR1","Math_EN_P1_T1":"Math_Ar_prim1_t1","Math_FR_P1_T1":"Math_Ar_prim1_t1","Math_EN_P2_T1":"Math_Ar_prim2_t1","Math_EN_P3_T1":"Math_Ar_prim3_t1","Math_FR_P3_T1":"Math_Ar_prim3_t1","Math_EN_P4_T1":"Math_Ar_prim4_t1","Math_FR_P4_T1":"Math_Ar_prim4_t1","Science_EN_PRIM4_Tr1":"Science_Ar_prim4_t1","Science_FR_prim4_TR1":"Science_Ar_prim4_t1","Math_EN_prim5_t1":"Math_Ar_prim5_t1","Math_FR_prim5_TR1":"Math_Ar_prim5_t1","Science_EN_Prim5_TR1":"Science_Ar_prim5_t1","Science_FR_prim5_TR1":"Science_Ar_prim5_t1","Math_EN_P6_T1":"Math_Primary6_T1","Math_FR_P6_T1":"Math_Primary6_T1","Science_EN_prim6_TR1":"Science_Primary6_T1","Science_FR_prim6_TR1":"Science_Primary6_T1","ICT_EN__Sec1_Tr1":"ICT_AR__Sec1_Tr1","Mathematics_EN_Tr1_Secondary":"Mathematics_AR_Tr1_Secondary","Mathematics_FR_Tr1_Secondary":"Mathematics_AR_Tr1_Secondary","integratedscience_EN_1_Secondary_TR1":"integratedscience_ARABIC_1_Secondary_TR1","integratedscience_FR_1_Secondary_TR1":"integratedscience_ARABIC_1_Secondary_TR1","pure_Mathematics_ENGLISH_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","General_Mathematics_ENGLISH_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","Application_Mathematics_EN_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","pure_Mathematics_FR_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","Application_des_Mathematiques_FR_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","Physics_EN_Secondary2_TR1":"Physics_Arabic_2_Secondary_TR1","chemistry_English_Sec2_TR1":"Chemistry_Arabic_2_Secondary_TR1","chemistry_FR_Sec2_TR1":"Chemistry_Arabic_2_Secondary_TR1","ICT_En_SEC2_Tr1":"ICT_AR_SEC2_Tr1","Programming-ArtificialIntelligence-En-EB-Assessments-1":"Programming-ArtificialIntelligence-Ar-EB-Assessments-1","Programming-ArtificialIntelligence-En-EB-part1":"Programming-ArtificialIntelligence-Ar-EB-Assessments-1","Programming-ArtificialIntelligence-En-EB-part2":"Programming-ArtificialIntelligence-Ar-EB-Assessments-1","Mathematics-En-EB-Assessments-1":"Mathematics-Ar-EB-Assessments-1","Mathematics-En-EB-Part1":"Mathematics-Ar-EB-Assessments-1","Mathematics-En-EB-Part2":"Mathematics-Ar-EB-Assessments-1","Mathematics-Fr-EB-Part2":"Mathematics-Ar-EB-Assessments-1","Physics-En-EB-Assessments-1":"Physics-Ar-EB-Assessments-1","Physics-En-EB-Part1":"Physics-Ar-EB-Assessments-1","Physics-En-EB-Part2":"Physics-Ar-EB-Assessments-1","Physics-Fr-EB-Part1":"Physics-Ar-EB-Assessments-1","Chemistry-En-EB-Assessments-1":"Chemistry-Ar-EB-Assessments-1","Chemistry-Fr-EB-Assessments-1":"Chemistry-Ar-EB-Assessments-1","Chemistry-En-EB-part1":"Chemistry-Ar-EB-Assessments-1","Chemistry-En-EB-part2":"Chemistry-Ar-EB-Assessments-1","Chemistry-Fr-EB-part1":"Chemistry-Ar-EB-Assessments-1","Biology_English_Sec3":"Biology_ARABIC_Sec3","Biology_FR_Sec3":"Biology_ARABIC_Sec3","Statistics_English_Sec3":"Statistics_Arabic_Sec3","Statistics_Fr_Sec3":"Statistics_Arabic_Sec3","pure_Mathematics_ENGLISH_Sec3":"pure_Mathematics_ARABIC_Sec3","applied_Mathematics_ENGLISH_Sec3":"pure_Mathematics_ARABIC_Sec3","pure_Mathematics_FRENCH_Sec3":"pure_Mathematics_ARABIC_Sec3","applied_Mathematics_FRENCH_Sec3":"pure_Mathematics_ARABIC_Sec3","Physics_English_Sec3":"Physics_Arabic_Sec3","Physics_French_Sec3":"Physics_Arabic_Sec3","Chemistry_English_Sec3":"Chemistry_Arabic_Sec3","Chemistry_FR_Sec3":"Chemistry_Arabic_Sec3","ICT_EN_Sec3":"ICT_AR_Sec3"};
var AR_SIB = {"Math_EN_Prp1_T1":"Math_Prep1_T1","Science_EN_Prp1_TR1.":"Science_Prep1_T1","Science_FR_Prp1_TR1":"Science_Prep1_T1","Math_EN_Prp2_T1":"Math_Ar_prep2_t1","Math_FR_Prp2_T1":"Math_Ar_prep2_t1","Science_EN_Pep2_T1":"Science_Ar_prep2_t1","Science_FR_Pep2_T1":"Science_Ar_prep2_t1","ICT_EN_Prp2_Tr1":"ICT_ARABIC_Prp2_TR1","Math_EN_prep3_t1":"Math_Ar_prep3_t1","Math_fr_prep3_t1":"Math_Ar_prep3_t1","Science_EN_Prp3_TR1":"Science_AR_Prp3_Tr1","Science_FR_Prp3_TR1":"Science_AR_Prp3_Tr1","ICT_EN_Prp3_TR1":"ICT_ARABIC_Prp3_TR1","Math_EN_P1_T1":"Math_Ar_prim1_t1","Math_FR_P1_T1":"Math_Ar_prim1_t1","Math_EN_P2_T1":"Math_Ar_prim2_t1","Math_EN_P3_T1":"Math_Ar_prim3_t1","Math_FR_P3_T1":"Math_Ar_prim3_t1","Math_EN_P4_T1":"Math_Ar_prim4_t1","Math_FR_P4_T1":"Math_Ar_prim4_t1","Science_EN_PRIM4_Tr1":"Science_Ar_prim4_t1","Science_FR_prim4_TR1":"Science_Ar_prim4_t1","Math_EN_prim5_t1":"Math_Ar_prim5_t1","Math_FR_prim5_TR1":"Math_Ar_prim5_t1","Science_EN_Prim5_TR1":"Science_Ar_prim5_t1","Science_FR_prim5_TR1":"Science_Ar_prim5_t1","Math_EN_P6_T1":"Math_Primary6_T1","Math_FR_P6_T1":"Math_Primary6_T1","Science_EN_prim6_TR1":"Science_Primary6_T1","Science_FR_prim6_TR1":"Science_Primary6_T1","Premiere_langue_francaise_Sec1_Tr1":"deen_islamy_1sec_t1_t2","Premiere_langue_francaise_STORY_Sec1_Tr1":"deen_islamy_1sec_t1_t2","Premiere_langue_francaise_WB_Sec1_Tr1":"deen_islamy_1sec_t1_t2","Une_deuxieme_langue_francaise_Sec1_Tr1":"deen_islamy_1sec_t1_t2","ICT_EN__Sec1_Tr1":"ICT_AR__Sec1_Tr1","Mathematics_EN_Tr1_Secondary":"Mathematics_AR_Tr1_Secondary","Mathematics_FR_Tr1_Secondary":"Mathematics_AR_Tr1_Secondary","integratedscience_EN_1_Secondary_TR1":"integratedscience_ARABIC_1_Secondary_TR1","integratedscience_FR_1_Secondary_TR1":"integratedscience_ARABIC_1_Secondary_TR1","Premiere_langue_francaise_SB_Sec2_Tr1-125":"Citizenship_and_Human_Rights_Sec2_Tr1","Premiere_langue_francaise_STORY_Sec2_Tr1":"Citizenship_and_Human_Rights_Sec2_Tr1","Premiere_langue_francaise_WB_Sec2_Tr1":"Citizenship_and_Human_Rights_Sec2_Tr1","Une_deuxieme_langue_francaise_Sec2_Tr1":"Citizenship_and_Human_Rights_Sec2_Tr1","pure_Mathematics_ENGLISH_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","General_Mathematics_ENGLISH_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","Application_Mathematics_EN_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","pure_Mathematics_FR_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","Application_des_Mathematiques_FR_Sec2_Tr1":"pure_Mathematics_ARABIC_Sec2_Tr1","Physics_EN_Secondary2_TR1":"Physics_Arabic_2_Secondary_TR1","chemistry_English_Sec2_TR1":"Chemistry_Arabic_2_Secondary_TR1","chemistry_FR_Sec2_TR1":"Chemistry_Arabic_2_Secondary_TR1","ICT_En_SEC2_Tr1":"ICT_AR_SEC2_Tr1","FinancialLiteracy-En-EB-part1":"FinancialLiteracy-Ar-EB-part1","german-L2-EB-Assessments-1":"FinancialLiteracy-Ar-EB-part1","Spanish-L2-EB-Assessments-1":"FinancialLiteracy-Ar-EB-part1","Italy-L2-EB-Assessments-1":"FinancialLiteracy-Ar-EB-part1","Chinese-L2-EB-Assessments-1":"FinancialLiteracy-Ar-EB-part1","Story-En-EB-L1":"FinancialLiteracy-Ar-EB-part1","Story-Fr-EB-L1":"FinancialLiteracy-Ar-EB-part1","german-L2-EB-Part2":"FinancialLiteracy-Ar-EB-part1","german-L2-EB-Part1":"FinancialLiteracy-Ar-EB-part1","Spanish-L2-EB-part1":"FinancialLiteracy-Ar-EB-part1","Italy-L2-EB-part1":"FinancialLiteracy-Ar-EB-part1","Chinese-L2-EB-part1":"FinancialLiteracy-Ar-EB-part1","Chinese-L2-EB-part2":"FinancialLiteracy-Ar-EB-part1","Business-En-EB-Assessments-1":"Business-AR-EB-Assessments-1","Business-En-EB-Part1":"Business-AR-EB-Assessments-1","Business-En-EB-part2":"Business-AR-EB-Assessments-1","Business-Fr-EB-Part1":"Business-AR-EB-Assessments-1","Programming-ArtificialIntelligence-En-EB-Assessments-1":"Programming-ArtificialIntelligence-Ar-EB-Assessments-1","Programming-ArtificialIntelligence-En-EB-part1":"Programming-ArtificialIntelligence-Ar-EB-Assessments-1","Programming-ArtificialIntelligence-En-EB-part2":"Programming-ArtificialIntelligence-Ar-EB-Assessments-1","Mathematics-En-EB-Assessments-1":"Mathematics-Ar-EB-Assessments-1","Mathematics-En-EB-Part1":"Mathematics-Ar-EB-Assessments-1","Mathematics-En-EB-Part2":"Mathematics-Ar-EB-Assessments-1","Mathematics-Fr-EB-Part2":"Mathematics-Ar-EB-Assessments-1","Physics-En-EB-Assessments-1":"Physics-Ar-EB-Assessments-1","Physics-En-EB-Part1":"Physics-Ar-EB-Assessments-1","Physics-En-EB-Part2":"Physics-Ar-EB-Assessments-1","Physics-Fr-EB-Part1":"Physics-Ar-EB-Assessments-1","Chemistry-En-EB-Assessments-1":"Chemistry-Ar-EB-Assessments-1","Chemistry-Fr-EB-Assessments-1":"Chemistry-Ar-EB-Assessments-1","Chemistry-En-EB-part1":"Chemistry-Ar-EB-Assessments-1","Chemistry-En-EB-part2":"Chemistry-Ar-EB-Assessments-1","Chemistry-Fr-EB-part1":"Chemistry-Ar-EB-Assessments-1","Accuonting-En-EB-Assessments-1":"Accuonting-Ar-EB-Assessments-1","Accounting-En-EB-part1":"Accuonting-Ar-EB-Assessments-1","Accounting-En-EB-Part2":"Accuonting-Ar-EB-Assessments-1","Accounting-Fr-EB-part1":"Accuonting-Ar-EB-Assessments-1","Premiere_langue_francaise_SB_Sec3":"National_Education_Sec3_tr1","Premiere_langue_francaise_Story_Sec3":"National_Education_Sec3_tr1","Premiere_langue_francaise_WB_Sec3":"National_Education_Sec3_tr1","Une_deuxieme_langue_francaise_Sec3":"National_Education_Sec3_tr1","Biology_English_Sec3":"Biology_ARABIC_Sec3","Biology_FR_Sec3":"Biology_ARABIC_Sec3","Statistics_English_Sec3":"Statistics_Arabic_Sec3","Statistics_Fr_Sec3":"Statistics_Arabic_Sec3","pure_Mathematics_ENGLISH_Sec3":"pure_Mathematics_ARABIC_Sec3","applied_Mathematics_ENGLISH_Sec3":"pure_Mathematics_ARABIC_Sec3","pure_Mathematics_FRENCH_Sec3":"pure_Mathematics_ARABIC_Sec3","applied_Mathematics_FRENCH_Sec3":"pure_Mathematics_ARABIC_Sec3","Physics_English_Sec3":"Physics_Arabic_Sec3","Physics_French_Sec3":"Physics_Arabic_Sec3","Chemistry_English_Sec3":"Chemistry_Arabic_Sec3","Chemistry_FR_Sec3":"Chemistry_Arabic_Sec3","ICT_EN_Sec3":"ICT_AR_Sec3"};
var GLOSS2 = {"الطاقه":["energy"],"energy":["الطاقه"],"الشغل":["work"],"work":["الشغل"],"القدره":["power"],"power":["القدره"],"السرعه":["velocity"],"velocity":["السرعه"],"العجله":["acceleration"],"acceleration":["العجله"],"الازاحه":["displacement"],"displacement":["الازاحه"],"الكتله":["mass"],"mass":["الكتله"],"الوزن":["weight"],"weight":["الوزن"],"القوه":["force"],"force":["القوه"],"الاحتكاك":["friction"],"friction":["الاحتكاك"],"الضغط":["pressure"],"pressure":["الضغط"],"الكثافه":["density"],"density":["الكثافه"],"الحراره":["heat"],"heat":["الحراره"],"درجه الحراره":["temperature"],"temperature":["درجه الحراره"],"التيار الكهربي":["electric current"],"electric current":["التيار الكهربي"],"فرق الجهد":["potential difference"],"potential difference":["فرق الجهد"],"المقاومه":["resistance"],"resistance":["المقاومه"],"قانون اوم":["ohm s law"],"ohm s law":["قانون اوم"],"الداوره الكهربيه":["electric circuit"],"electric circuit":["الداوره الكهربيه"],"المجال المغناطيسي":["magnetic field"],"magnetic field":["المجال المغناطيسي"],"الموجه":["wave"],"wave":["الموجه"],"الطول الموجي":["wavelength"],"wavelength":["الطول الموجي"],"التردد":["frequency"],"frequency":["التردد"],"السعه":["amplitude"],"amplitude":["السعه"],"الصوت":["sound"],"sound":["الصوت"],"الضوء":["light"],"light":["الضوء"],"الانعكاس":["reflection"],"reflection":["الانعكاس"],"الانكسار":["refraction"],"refraction":["الانكسار"],"العدسه":["lens"],"lens":["العدسه"],"المجال الكهرباوي":["electric field"],"electric field":["المجال الكهرباوي"],"الشحنه الكهربيه":["electric charge"],"electric charge":["الشحنه الكهربيه"],"المكثف":["capacitor"],"capacitor":["المكثف"],"المحرك":["motor"],"motor":["المحرك"],"المولد":["generator"],"generator":["المولد"],"الحث الكهرومغناطيسي":["electromagnetic induction"],"electromagnetic induction":["الحث الكهرومغناطيسي"],"الطاقه الحركيه":["kinetic energy"],"kinetic energy":["الطاقه الحركيه"],"طاقه الوضع":["potential energy"],"potential energy":["طاقه الوضع"],"كميه التحرك":["momentum"],"momentum":["كميه التحرك"],"التصادم":["collision"],"collision":["التصادم"],"الذره":["atom"],"atom":["الذره"],"الجزو":["molecule"],"molecule":["الجزو"],"الايون":["ion"],"ion":["الايون"],"التكافو":["valency"],"valency":["التكافو"],"الرابطه الايونيه":["ionic bond"],"ionic bond":["الرابطه الايونيه"],"الجدول الدوري":["periodic table"],"periodic table":["الجدول الدوري"],"الفلزات":["metals"],"metals":["الفلزات"],"اللافلزات":["nonmetals"],"nonmetals":["اللافلزات"],"الاكسده":["oxidation"],"oxidation":["الاكسده"],"الاختزال":["reduction"],"reduction":["الاختزال"],"التفاعل الكيمياوي":["chemical reaction"],"chemical reaction":["التفاعل الكيمياوي"],"المحلول":["solution"],"solution":["المحلول"],"الحمض":["acid"],"acid":["الحمض"],"القاعده":["base"],"base":["القاعده"],"الملح":["salt"],"salt":["الملح"],"التركيز":["concentration"],"concentration":["التركيز"],"التحليل الكهربي":["electrolysis"],"electrolysis":["التحليل الكهربي"],"العناصر الانتقاليه":["transition elements"],"transition elements":["العناصر الانتقاليه"],"الهيدروكربونات":["hydrocarbons"],"hydrocarbons":["الهيدروكربونات"],"الالكانات":["alkanes"],"alkanes":["الالكانات"],"الالكينات":["alkenes"],"alkenes":["الالكينات"],"الكحولات":["alcohols"],"alcohols":["الكحولات"],"الاحماض الامينيه":["amino acids"],"amino acids":["الاحماض الامينيه"],"العدد الذري":["atomic number"],"atomic number":["العدد الذري"],"العدد الكتلي":["mass number"],"mass number":["العدد الكتلي"],"النظاور":["isotopes"],"isotopes":["النظاور"],"الغازات النبيله":["noble gases"],"noble gases":["الغازات النبيله"],"التحليل الكيمياوي":["chemical analysis"],"chemical analysis":["التحليل الكيمياوي"],"الرواسب":["precipitate"],"precipitate":["الرواسب"],"الخليه":["cell"],"cell":["الخليه"],"النواه":["nucleus"],"nucleus":["النواه"],"السيتوبلازم":["cytoplasm"],"cytoplasm":["السيتوبلازم"],"الانقسام الميتوزي":["mitosis"],"mitosis":["الانقسام الميتوزي"],"الانقسام الميوزي":["meiosis"],"meiosis":["الانقسام الميوزي"],"الحمض النووي":["dna"],"dna":["الحمض النووي"],"الجين":["gene"],"gene":["الجين"],"الكروموسوم":["chromosome"],"chromosome":["الكروموسوم"],"الوراثه":["heredity"],"heredity":["الوراثه"],"الطفره":["mutation"],"mutation":["الطفره"],"التنفس الخلوي":["cellular respiration"],"cellular respiration":["التنفس الخلوي"],"البناء الضووي":["photosynthesis"],"photosynthesis":["البناء الضووي"],"التمثيل الغذاوي":["metabolism"],"metabolism":["التمثيل الغذاوي"],"الهرمونات":["hormones"],"hormones":["الهرمونات"],"الجهاز العصبي":["nervous system"],"nervous system":["الجهاز العصبي"],"الجهاز الدوري":["circulatory system"],"circulatory system":["الجهاز الدوري"],"الجهاز التنفسي":["respiratory system"],"respiratory system":["الجهاز التنفسي"],"الجهاز الهضمي":["digestive system"],"digestive system":["الجهاز الهضمي"],"المناعه":["immunity"],"immunity":["المناعه"],"الانسجه":["tissues"],"tissues":["الانسجه"],"الاعضاء":["organs"],"organs":["الاعضاء"],"التكاثر":["reproduction"],"reproduction":["التكاثر"],"الدعامه":["support"],"support":["الدعامه"],"الحركه":["movement"],"movement":["الحركه"],"النتح":["transpiration"],"transpiration":["النتح"],"الجينوم البشري":["human genome"],"human genome":["الجينوم البشري"],"الانزيمات":["enzymes"],"enzymes":["الانزيمات"],"البروتينات":["proteins"],"proteins":["البروتينات"],"الكربوهيدرات":["carbohydrates"],"carbohydrates":["الكربوهيدرات"],"المعادله":["equation"],"equation":["المعادله"],"الداله":["function"],"function":["الداله"],"النهايه":["limit"],"limit":["النهايه"],"الاشتقاق":["differentiation"],"differentiation":["الاشتقاق"],"التكامل":["integration"],"integration":["التكامل"],"المتجه":["vector"],"vector":["المتجه"],"الاحتمال":["probability"],"probability":["الاحتمال"],"الاحصاء":["statistics"],"statistics":["الاحصاء"],"المتوسط":["mean"],"mean":["المتوسط"],"الوسيط":["median"],"median":["الوسيط"],"الانحراف المعياري":["standard deviation"],"standard deviation":["الانحراف المعياري"],"المثلث":["triangle"],"triangle":["المثلث"],"المحيط":["perimeter"],"perimeter":["المحيط"],"الداوره":["circle"],"circle":["الداوره"],"نصف القطر":["radius"],"radius":["نصف القطر"],"الزاويه":["angle"],"angle":["الزاويه"],"الوتر":["hypotenuse"],"hypotenuse":["الوتر"],"التشابه":["similarity"],"similarity":["التشابه"],"التطابق":["congruence"],"congruence":["التطابق"],"المضلع":["polygon"],"polygon":["المضلع"],"القطع المكافو":["parabola"],"parabola":["القطع المكافو"],"اللوغاريتم":["logarithm"],"logarithm":["اللوغاريتم"],"الاس":["exponent"],"exponent":["الاس"],"المتتابعه":["sequence"],"sequence":["المتتابعه"],"المتسلسله":["series"],"series":["المتسلسله"],"الاعداد المركبه":["complex numbers"],"complex numbers":["الاعداد المركبه"],"المتباينه":["inequality"],"inequality":["المتباينه"],"التفاضل":["calculus"],"calculus":["التفاضل"],"البرمجه":["programming"],"programming":["البرمجه"],"الخوارزميه":["algorithm"],"algorithm":["الخوارزميه"],"قاعده البيانات":["database"],"database":["قاعده البيانات"],"الشبكه":["network"],"network":["الشبكه"],"الانترنت":["internet"],"internet":["الانترنت"],"المتصفح":["browser"],"browser":["المتصفح"],"الملف":["file"],"file":["الملف"],"المجلد":["folder"],"folder":["المجلد"],"الذاكره":["memory"],"memory":["الذاكره"],"نظام التشغيل":["operating system"],"operating system":["نظام التشغيل"],"البرنامج":["software"],"software":["البرنامج"],"الامن السيبراني":["cybersecurity"],"cybersecurity":["الامن السيبراني"],"كلمه المرور":["password"],"password":["كلمه المرور"],"البيانات":["data"],"data":["البيانات"],"المعلومات":["information"],"information":["المعلومات"],"الذكاء الاصطناعي":["artificial intelligence"],"artificial intelligence":["الذكاء الاصطناعي"],"المتغير":["variable"],"variable":["المتغير"],"الحلقه التكراريه":["loop"],"loop":["الحلقه التكراريه"]};
/* cross-language expansion: the student asks in Arabic about a book printed in English,
   so the terms in his question are looked up and the other language's term is searched too.
   every pair here was verified to appear in its own edition of the book. */
function expandTerms(ts, q) {
  var out = [], seen = {};
  function add(t) {
    var n = norm(t); if (!n) return;
    /* the index is token-based, so a multi-word term has to enter as its words too */
    n.split(' ').forEach(function (w) { if (w && !seen[w]) { seen[w] = 1; out.push(w); } });
  }
  ts.forEach(function (t) { add(t); (GLOSS[t] || []).forEach(add); (GLOSS2[t] || []).forEach(add); });
  var nq = norm(q || '');
  Object.keys(GLOSS2).forEach(function (k) {
    if (k.indexOf(' ') > 0 && nq.indexOf(k) >= 0) { add(k); GLOSS2[k].forEach(add); }
  });
  return out;
}

var BOOKMETA = {"English_language_kg1_t1":["kg","english","اللغة الإنجليزية، المستوى الأول (KG1)"],"English_language_kg2_t1":["kg","english","اللغة الإنجليزية، المستوى الثاني (KG2)"],"Arabic_langugae_kg1_t1":["kg","arabic","اللغة العربية، المستوى الأول (KG1)"],"Arabic_langugae_kg2_t1":["kg","arabic","اللغة العربية، المستوى الثاني (KG2)"],"Educational_media_Pep1_Tr1":["prep-1","other","الإعلام التربوي"],"Islamic_Education_Prep1_T1":["prep-1","islamic","التربية الدينية الإسلامية"],"Christian_Education_Prep1_T1":["prep-1","islamic","التربية الدينية المسيحية"],"Thetar_prep1_Tr1":["prep-1","other","التربية المسرحية"],"Librarie_research_skills_prep1_Tr1":["prep-1","other","المكتبات ومهارات البحث"],"Industry_Skills_prep1_t1":["prep-1","other","مهارات الصناعة وريادة الأعمال"],"Social_Studies_Prep1_T1":["prep-1","social","الدراسات الاجتماعية"],"Math_Prep1_T1":["prep-1","math","الرياضيات"],"Science_Prep1_T1":["prep-1","science","العلوم"],"ICT_ARABIC_Prp1_TR1":["prep-1","science","الكمبيوتر وتكنولوجيا المعلومات والاتصالات"],"English_Prep1_T1":["prep-1","english","اللغة الإنجليزية (لغة أجنبية أولى)"],"Arabic_Prep1_T1":["prep-1","arabic","اللغة العربية"],"Math_EN_Prp1_T1":["prep-1","math","الرياضيات (بالإنجليزية)"],"Science_EN_Prp1_TR1.":["prep-1","science","العلوم (بالإنجليزية)"],"Science_FR_Prp1_TR1":["prep-1","science","العلوم (بالفرنسية)"],"English_sec_lang_prep1_t1":["prep-1","english","اللغة الإنجليزية (لغة أجنبية ثانية)"],"TEXTBOOK":["prep-1","other","اللغة اليابانية — كتاب الطالب"],"EJSWorkbook":["prep-1","other","اللغة اليابانية — كراسة التدريبات"],"Islamic_religion_prep2_t1":["prep-2","islamic","التربية الدينية الإسلامية"],"Cristian_religion_prep2_t1":["prep-2","islamic","التربية الدينية المسيحية"],"Libraries_2prep_tr1":["prep-2","other","المكتبات ومهارات البحث"],"Agriculture_2_Preparatory_TR1":["prep-2","other","مهارات الزراعة وريادة الأعمال"],"Industry_Prep2_T1":["prep-2","other","مهارات الصناعة وريادة الأعمال"],"Social_studies_prep2_t1":["prep-2","social","الدراسات الاجتماعية"],"Math_Ar_prep2_t1":["prep-2","math","الرياضيات"],"Science_Ar_prep2_t1":["prep-2","science","العلوم"],"ICT_ARABIC_Prp2_TR1":["prep-2","science","الكمبيوتر وتكنولوجيا المعلومات والاتصالات"],"English_language_prep2_t1":["prep-2","english","اللغة الإنجليزية (لغة أجنبية أولى)"],"Arabic_language_prep2_t1":["prep-2","arabic","اللغة العربية"],"Math_EN_Prp2_T1":["prep-2","math","الرياضيات (بالإنجليزية)"],"Science_EN_Pep2_T1":["prep-2","science","العلوم (بالإنجليزية)"],"ICT_EN_Prp2_Tr1":["prep-2","science","الكمبيوتر وتكنولوجيا المعلومات والاتصالات (بالإنجليزية)"],"Math_FR_Prp2_T1":["prep-2","math","الرياضيات (بالفرنسية)"],"Science_FR_Pep2_T1":["prep-2","science","العلوم (بالفرنسية)"],"English_sec_lang_prep2_t1":["prep-2","english","اللغة الإنجليزية (لغة أجنبية ثانية)"],"Italiano_prep2_t1":["prep-2","other","اللغة الإيطالية (لغة أجنبية ثانية)"],"Edu_media_prep3_t1":["prep-3","other","الإعلام التربوي"],"Islamic_religion_prep3_t1":["prep-3","islamic","التربية الدينية الإسلامية"],"Cristian_Prp3_Tr1":["prep-3","islamic","التربية الدينية المسيحية"],"Theatre_Edu_prep3_t1":["prep-3","other","التربية المسرحية"],"Social_studies_prep3_t1":["prep-3","social","الدراسات الاجتماعية"],"Math_Ar_prep3_t1":["prep-3","math","الرياضيات"],"Science_AR_Prp3_Tr1":["prep-3","science","العلوم"],"ICT_ARABIC_Prp3_TR1":["prep-3","science","الكمبيوتر وتكنولوجيا المعلومات والاتصالات"],"English_language_prep3_t1":["prep-3","english","اللغة الإنجليزية (لغة أجنبية أولى)"],"Arabic_language_prep3_t1":["prep-3","arabic","اللغة العربية"],"Math_EN_prep3_t1":["prep-3","math","الرياضيات (بالإنجليزية)"],"Science_EN_Prp3_TR1":["prep-3","science","العلوم (بالإنجليزية)"],"ICT_EN_Prp3_TR1":["prep-3","science","الكمبيوتر وتكنولوجيا المعلومات والاتصالات (بالإنجليزية)"],"Math_fr_prep3_t1":["prep-3","math","الرياضيات (بالفرنسية)"],"Science_FR_Prp3_TR1":["prep-3","science","العلوم (بالفرنسية)"],"English_sec_lang_prep3_t1":["prep-3","english","اللغة الإنجليزية (لغة أجنبية ثانية)"],"Islamic_religion_prim1_t1":["primary-1","islamic","التربية الدينية الإسلامية"],"Cristian_religion_prim1_t1":["primary-1","islamic","التربية الدينية المسيحية"],"Math_Ar_prim1_t1":["primary-1","math","الرياضيات"],"English_language_prim1_t1":["primary-1","english","اللغة الإنجليزية"],"Arabic_language_prim1_t1":["primary-1","arabic","اللغة العربية"],"Math_EN_P1_T1":["primary-1","math","الرياضيات (بالإنجليزية)"],"Math_FR_P1_T1":["primary-1","math","الرياضيات (بالفرنسية)"],"Islamic_religion_prim2_t1":["primary-2","islamic","التربية الدينية الإسلامية"],"Cristian_religion_prim2_t1":["primary-2","islamic","التربية الدينية المسيحية"],"Math_Ar_prim2_t1":["primary-2","math","الرياضيات"],"English_language_prim2_t1":["primary-2","english","اللغة الإنجليزية"],"Arabic_language_prim2_t1":["primary-2","arabic","اللغة العربية"],"Math_EN_P2_T1":["primary-2","math","الرياضيات (بالإنجليزية)"],"Islamic_religion_prim3_t1":["primary-3","islamic","التربية الدينية الإسلامية"],"Cristian_religion_prim3_t1":["primary-3","islamic","التربية الدينية المسيحية"],"Math_Ar_prim3_t1":["primary-3","math","الرياضيات"],"English_language_prim3_t1":["primary-3","english","اللغة الإنجليزية"],"Arabic_language_prim3_t1":["primary-3","arabic","اللغة العربية"],"Math_EN_P3_T1":["primary-3","math","الرياضيات (بالإنجليزية)"],"Math_FR_P3_T1":["primary-3","math","الرياضيات (بالفرنسية)"],"Islamic_religion_prim4_t1":["primary-4","islamic","التربية الدينية الإسلامية"],"Cristian_religion_prim4_t1":["primary-4","islamic","التربية الدينية المسيحية"],"Theater_prim4_t1":["primary-4","other","التربية المسرحية"],"Libraries_prim4_t1":["primary-4","other","المكتبات ومهارات البحث"],"Family_management_Prim4_TR1":["primary-4","other","مهارات إدارة الأسرة وريادة الأعمال"],"Farming_skills_prim4_t1":["primary-4","other","مهارات الزراعة وريادة الأعمال"],"Social_studies_prim4_t1":["primary-4","social","الدراسات الاجتماعية"],"Math_Ar_prim4_t1":["primary-4","math","الرياضيات"],"Science_Ar_prim4_t1":["primary-4","science","العلوم"],"English_language_prim4_t1":["primary-4","english","اللغة الإنجليزية"],"Arabic_language_prim4_t1":["primary-4","arabic","اللغة العربية"],"ICT_ARABIC_Prim4_TR1":["primary-4","science","تكنولوجيا المعلومات والاتصالات"],"Math_EN_P4_T1":["primary-4","math","الرياضيات (بالإنجليزية)"],"Science_EN_PRIM4_Tr1":["primary-4","science","العلوم (بالإنجليزية)"],"Math_FR_P4_T1":["primary-4","math","الرياضيات (بالفرنسية)"],"Science_FR_prim4_TR1":["primary-4","science","العلوم (بالفرنسية)"],"Islamic_prim5_tr1":["primary-5","islamic","التربية الدينية الإسلامية"],"Cristian_reliogion_prim5_t1":["primary-5","islamic","التربية الدينية المسيحية"],"Theater_prim5_t1":["primary-5","other","التربية المسرحية"],"Libraries_prim5_t1":["primary-5","other","المكتبات ومهارات البحث"],"Family_management_Prim5_TR1":["primary-5","other","مهارات إدارة الأسرة وريادة الأعمال"],"Farming_skills_prim5_t1":["primary-5","other","مهارات الزراعة وريادة الأعمال"],"Social_studies_prim5_t1":["primary-5","social","الدراسات الاجتماعية"],"Math_Ar_prim5_t1":["primary-5","math","الرياضيات"],"Science_Ar_prim5_t1":["primary-5","science","العلوم"],"English_language_prim5_t1":["primary-5","english","اللغة الإنجليزية"],"Arabic_langugae_prim5_t1":["primary-5","arabic","اللغة العربية"],"ICT_ARABIC_Prim5_TR1":["primary-5","science","تكنولوجيا المعلومات والاتصالات"],"Math_EN_prim5_t1":["primary-5","math","الرياضيات (بالإنجليزية)"],"Science_EN_Prim5_TR1":["primary-5","science","العلوم (بالإنجليزية)"],"Math_FR_prim5_TR1":["primary-5","math","الرياضيات (بالفرنسية)"],"Science_FR_prim5_TR1":["primary-5","science","العلوم (بالفرنسية)"],"Educational_Media_prim6_t1":["primary-6","other","الإعلام التربوي"],"Islamic_Education_Primary6_T1":["primary-6","islamic","التربية الدينية الإسلامية"],"Christian_Education_Primary6_T1":["primary-6","islamic","التربية الدينية المسيحية"],"Libraries_prim6_t1":["primary-6","other","المكتبات ومهارات البحث"],"Family_management_Prim6_TR1":["primary-6","other","مهارات إدارة الأسرة وريادة الأعمال"],"Farming_skills_prim6_t1":["primary-6","other","مهارات الزراعة وريادة الأعمال"],"Social_Studies_Primary6_T1":["primary-6","social","الدراسات الاجتماعية"],"Math_Primary6_T1":["primary-6","math","الرياضيات"],"Science_Primary6_T1":["primary-6","science","العلوم"],"English_Primary6_T1":["primary-6","english","اللغة الإنجليزية"],"Arabic_Primary6_T1":["primary-6","arabic","اللغة العربية"],"ICT_ARABIC_Prim6_TR1":["primary-6","science","تكنولوجيا المعلومات والاتصالات"],"Math_EN_P6_T1":["primary-6","math","الرياضيات (بالإنجليزية)"],"Science_EN_prim6_TR1":["primary-6","science","العلوم (بالإنجليزية)"],"Math_FR_P6_T1":["primary-6","math","الرياضيات (بالفرنسية)"],"Science_FR_prim6_TR1":["primary-6","science","العلوم (بالفرنسية)"],"deen_islamy_1sec_t1_t2":["sec-1","islamic","التربية الدينية الإسلامية"],"Christian_1sec_t1":["sec-1","islamic","التربية الدينية المسيحية"],"ICT_AR__Sec1_Tr1":["sec-1","other","البرمجة والذكاء الاصطناعي"],"History_Sec1_Tr1":["sec-1","social","التاريخ"],"Mathematics_AR_Tr1_Secondary":["sec-1","math","الرياضيات"],"integratedscience_ARABIC_1_Secondary_TR1":["sec-1","science","العلوم المتكاملة"],"Philosophy_and_Logic_Tr1_1sec":["sec-1","other","الفلسفة والمنطق"],"English_1sec_t1":["sec-1","english","اللغة الإنجليزية (لغة أجنبية أولى)"],"arabic_1sec_t1":["sec-1","arabic","اللغة العربية"],"Arabic_language_STORY_Sec1_Tr1":["sec-1","arabic","اللغة العربية: القصة"],"naho_general_TR1_1sec":["sec-1","arabic","اللغة العربية: القواعد الأساسية للنحو والصرف"],"ICT_EN__Sec1_Tr1":["sec-1","english","البرمجة والذكاء الاصطناعي (بالإنجليزية)"],"Mathematics_EN_Tr1_Secondary":["sec-1","math","الرياضيات (بالإنجليزية)"],"integratedscience_EN_1_Secondary_TR1":["sec-1","science","العلوم المتكاملة (بالإنجليزية)"],"Mathematics_FR_Tr1_Secondary":["sec-1","math","الرياضيات (بالفرنسية)"],"integratedscience_FR_1_Secondary_TR1":["sec-1","science","العلوم المتكاملة (بالفرنسية)"],"Premiere_langue_francaise_Sec1_Tr1":["sec-1","french","اللغة الفرنسية (لغة أجنبية أولى)"],"Premiere_langue_francaise_STORY_Sec1_Tr1":["sec-1","french","اللغة الفرنسية لغة أولى: القصة"],"Premiere_langue_francaise_WB_Sec1_Tr1":["sec-1","french","اللغة الفرنسية لغة أولى: كراسة التدريبات"],"Deutschl_anguage_Sec1_Tr1":["sec-1","other","اللغة الألمانية (لغة أجنبية ثانية)"],"Espanol_language_Sec1_Tr1":["sec-1","other","اللغة الإسبانية (لغة أجنبية ثانية)"],"English_second_language_secondary1":["sec-1","english","اللغة الإنجليزية (لغة أجنبية ثانية)"],"Italiano_language_Sec1_Tr1":["sec-1","other","اللغة الإيطالية (لغة أجنبية ثانية)"],"Une_deuxieme_langue_francaise_Sec1_Tr1":["sec-1","french","اللغة الفرنسية (لغة أجنبية ثانية)"],"Islamic_religion_Sec2_Tr1":["sec-2","islamic","التربية الدينية الإسلامية"],"Christian_religion_Sec2_Tr1":["sec-2","islamic","التربية الدينية المسيحية"],"Citizenship_and_Human_Rights_Sec2_Tr1":["sec-2","other","المواطنة وحقوق الإنسان"],"History_Sec2_Tr1":["sec-2","social","التاريخ"],"pure_Mathematics_ARABIC_Sec2_Tr1":["sec-2","math","الرياضيات البحتة"],"General_Mathematics_ARABIC_Sec2_Tr1":["sec-2","math","الرياضيات العامة"],"Physics_Arabic_2_Secondary_TR1":["sec-2","science","الفيزياء"],"Chemistry_Arabic_2_Secondary_TR1":["sec-2","science","الكيمياء"],"English_language_2sec_t1":["sec-2","english","اللغة الإنجليزية (لغة أجنبية أولى)"],"Arabic_language_Sec2_Tr1":["sec-2","arabic","اللغة العربية"],"Arabic_language_Story_Sec2_Tr1":["sec-2","arabic","اللغة العربية: القصة"],"Application_Mathematics_AR_Sec2_Tr1":["sec-2","math","تطبيقات الرياضيات"],"ICT_AR_SEC2_Tr1":["sec-2","science","تكنولوجيا المعلومات والاتصالات"],"Geography_Sec2_Tr1":["sec-2","social","جغرافيا التنمية"],"Psychologyand_sociology_Sec2_Tr1":["sec-2","other","علم النفس والاجتماع"],"pure_Mathematics_ENGLISH_Sec2_Tr1":["sec-2","math","الرياضيات البحتة (بالإنجليزية)"],"General_Mathematics_ENGLISH_Sec2_Tr1":["sec-2","math","الرياضيات العامة (بالإنجليزية)"],"Physics_EN_Secondary2_TR1":["sec-2","science","الفيزياء (بالإنجليزية)"],"chemistry_English_Sec2_TR1":["sec-2","science","الكيمياء (بالإنجليزية)"],"Application_Mathematics_EN_Sec2_Tr1":["sec-2","math","تطبيقات الرياضيات (بالإنجليزية)"],"ICT_En_SEC2_Tr1":["sec-2","science","تكنولوجيا المعلومات والاتصالات (بالإنجليزية)"],"pure_Mathematics_FR_Sec2_Tr1":["sec-2","math","الرياضيات البحتة (بالفرنسية)"],"Physics_F_Secondary2_TR1":["sec-2","science","الفيزياء (بالفرنسية)"],"chemistry_FR_Sec2_TR1":["sec-2","science","الكيمياء (بالفرنسية)"],"Premiere_langue_francaise_SB_Sec2_Tr1-125":["sec-2","french","اللغة الفرنسية (لغة أجنبية أولى)"],"Premiere_langue_francaise_STORY_Sec2_Tr1":["sec-2","french","اللغة الفرنسية لغة أولى: القصة"],"Premiere_langue_francaise_WB_Sec2_Tr1":["sec-2","french","اللغة الفرنسية لغة أولى: كراسة التدريبات"],"Application_des_Mathematiques_FR_Sec2_Tr1":["sec-2","math","تطبيقات الرياضيات (بالفرنسية)"],"Deutsch_language_Sec2_Tr1":["sec-2","other","اللغة الألمانية (لغة أجنبية ثانية)"],"Espanol_language_Sec2_Tr1":["sec-2","other","اللغة الإسبانية (لغة أجنبية ثانية)"],"English_second_language_secondary2":["sec-2","english","اللغة الإنجليزية (لغة أجنبية ثانية)"],"Italiano_language_Sec2_Tr1":["sec-2","other","اللغة الإيطالية (لغة أجنبية ثانية)"],"Une_deuxieme_langue_francaise_Sec2_Tr1":["sec-2","french","اللغة الفرنسية (لغة أجنبية ثانية)"],"FinancialLiteracy-Ar-EB-part1":["sec-2-baccalaureate","other","الثقافة المالية"],"FinancialLiteracy-En-EB-part1":["sec-2-baccalaureate","english","الثقافة المالية (بالإنجليزية)"],"Business-En-EB-Assessments-1":["sec-2-baccalaureate","english","تقييمات إدارة الأعمال (بالإنجليزية)، الجزء الأول"],"Business-AR-EB-Assessments-1":["sec-2-baccalaureate","other","تقييمات إدارة الأعمال، الجزء الأول"],"Programming-ArtificialIntelligence-En-EB-Assessments-1":["sec-2-baccalaureate","english","تقييمات البرمجة والذكاء الاصطناعي (بالإنجليزية)، الجزء الأول"],"Programming-ArtificialIntelligence-Ar-EB-Assessments-1":["sec-2-baccalaureate","other","تقييمات البرمجة والذكاء الاصطناعي، الجزء الأول"],"EgyptianHistory-Ar-EB-Assessments-1":["sec-2-baccalaureate","social","تقييمات التاريخ الوطني، الجزء الأول"],"Mathematics-En-EB-Assessments-1":["sec-2-baccalaureate","math","تقييمات الرياضيات (بالإنجليزية)، الجزء الأول"],"Mathematics-Ar-EB-Assessments-1":["sec-2-baccalaureate","math","تقييمات الرياضيات، الجزء الأول"],"Physics-En-EB-Assessments-1":["sec-2-baccalaureate","science","تقييمات الفيزياء (بالإنجليزية)، الجزء الأول"],"Physics-Ar-EB-Assessments-1":["sec-2-baccalaureate","science","تقييمات الفيزياء، الجزء الأول"],"Chemistry-En-EB-Assessments-1":["sec-2-baccalaureate","science","تقييمات الكيمياء (بالإنجليزية)، الجزء الأول"],"Chemistry-Fr-EB-Assessments-1":["sec-2-baccalaureate","science","تقييمات الكيمياء (بالفرنسية)، الجزء الأول"],"Chemistry-Ar-EB-Assessments-1":["sec-2-baccalaureate","science","تقييمات الكيمياء، الجزء الأول"],"german-L2-EB-Assessments-1":["sec-2-baccalaureate","other","تقييمات اللغة الألمانية، الجزء الأول"],"Spanish-L2-EB-Assessments-1":["sec-2-baccalaureate","other","تقييمات اللغة الإسبانية، الجزء الأول"],"Eng-L1-EB-Assessments-1":["sec-2-baccalaureate","english","تقييمات اللغة الإنجليزية (لغة أولى)، الجزء الأول"],"Italy-L2-EB-Assessments-1":["sec-2-baccalaureate","other","تقييمات اللغة الإيطالية، الجزء الأول"],"Chinese-L2-EB-Assessments-1":["sec-2-baccalaureate","other","تقييمات اللغة الصينية، الجزء الأول"],"Arabic-EB-Assessments-1":["sec-2-baccalaureate","arabic","تقييمات اللغة العربية، الجزء الأول"],"Frensh-L1-EB-Assessments-1":["sec-2-baccalaureate","french","تقييمات اللغة الفرنسية (لغة أولى)، الجزء الأول"],"Frensh-L2-EB-Assessments-1":["sec-2-baccalaureate","french","تقييمات اللغة الفرنسية (لغة ثانية)، الجزء الأول"],"Accuonting-En-EB-Assessments-1":["sec-2-baccalaureate","english","تقييمات المحاسبة (بالإنجليزية)، الجزء الأول"],"Accuonting-Ar-EB-Assessments-1":["sec-2-baccalaureate","other","تقييمات المحاسبة، الجزء الأول"],"Psychology-EB-Assessments-1":["sec-2-baccalaureate","other","تقييمات علم النفس، الجزء الأول"],"EgyptianHistory-Ar-EB-part1":["sec-2-baccalaureate","social","التاريخ الوطني (المصري)، الجزء الأول"],"EgyptianHistory-Ar-EB-part2":["sec-2-baccalaureate","social","التاريخ الوطني (المصري)، الجزء الثاني"],"Eng-L1-EB-Part1":["sec-2-baccalaureate","english","اللغة الإنجليزية (لغة أجنبية أولى)، الجزء الأول"],"Eng-L1-EB-Part2":["sec-2-baccalaureate","english","اللغة الإنجليزية (لغة أجنبية أولى)، الجزء الثاني"],"Arabic-EB-part1":["sec-2-baccalaureate","arabic","اللغة العربية، الجزء الأول"],"Arabic-EB-part2":["sec-2-baccalaureate","arabic","اللغة العربية، الجزء الثاني"],"Story-En-EB-L1":["sec-2-baccalaureate","english","قصة اللغة الإنجليزية: The Lost World"],"Story-Ar-EB":["sec-2-baccalaureate","arabic","قصة اللغة العربية: من روائع الأدب العربي"],"Business-En-EB-Part1":["sec-2-baccalaureate","english","إدارة الأعمال (بالإنجليزية)، الجزء الأول"],"Business-En-EB-part2":["sec-2-baccalaureate","english","إدارة الأعمال (بالإنجليزية)، الجزء الثاني"],"Programming-ArtificialIntelligence-En-EB-part1":["sec-2-baccalaureate","english","البرمجة والذكاء الاصطناعي (بالإنجليزية)، الجزء الأول"],"Programming-ArtificialIntelligence-En-EB-part2":["sec-2-baccalaureate","english","البرمجة والذكاء الاصطناعي (بالإنجليزية)، الجزء الثاني"],"Mathematics-En-EB-Part1":["sec-2-baccalaureate","math","الرياضيات (بالإنجليزية)، الجزء الأول"],"Mathematics-En-EB-Part2":["sec-2-baccalaureate","math","الرياضيات (بالإنجليزية)، الجزء الثاني"],"Physics-En-EB-Part1":["sec-2-baccalaureate","science","الفيزياء (بالإنجليزية)، الجزء الأول"],"Physics-En-EB-Part2":["sec-2-baccalaureate","science","الفيزياء (بالإنجليزية)، الجزء الثاني"],"Chemistry-En-EB-part1":["sec-2-baccalaureate","science","الكيمياء (بالإنجليزية)، الجزء الأول"],"Chemistry-En-EB-part2":["sec-2-baccalaureate","science","الكيمياء (بالإنجليزية)، الجزء الثاني"],"Accounting-En-EB-part1":["sec-2-baccalaureate","english","المحاسبة (بالإنجليزية)، الجزء الأول"],"Accounting-En-EB-Part2":["sec-2-baccalaureate","english","المحاسبة (بالإنجليزية)، الجزء الثاني"],"Business-Fr-EB-Part1":["sec-2-baccalaureate","french","إدارة الأعمال (بالفرنسية)، الجزء الأول"],"Mathematics-Fr-EB-Part2":["sec-2-baccalaureate","math","الرياضيات (بالفرنسية)، الجزء الأول"],"Physics-Fr-EB-Part1":["sec-2-baccalaureate","science","الفيزياء (بالفرنسية)، الجزء الأول"],"Chemistry-Fr-EB-part1":["sec-2-baccalaureate","science","الكيمياء (بالفرنسية)، الجزء الأول"],"French-L1-EB-part1":["sec-2-baccalaureate","french","اللغة الفرنسية (لغة أجنبية أولى)، الجزء الأول"],"French-L1-EB-part2":["sec-2-baccalaureate","french","اللغة الفرنسية (لغة أجنبية أولى)، الجزء الثاني"],"Accounting-Fr-EB-part1":["sec-2-baccalaureate","french","المحاسبة (بالفرنسية)، الجزء الأول"],"Story-Fr-EB-L1":["sec-2-baccalaureate","french","قصة اللغة الفرنسية: La Tulipe Noire"],"german-L2-EB-Part2":["sec-2-baccalaureate","other","اللغة الألمانية (لغة أجنبية ثانية)، كتاب التدريبات"],"german-L2-EB-Part1":["sec-2-baccalaureate","other","اللغة الألمانية (لغة أجنبية ثانية)، كتاب الطالب"],"Spanish-L2-EB-part1":["sec-2-baccalaureate","other","اللغة الإسبانية (لغة أجنبية ثانية)، الجزء الأول"],"Eng-L2-EB-Part1":["sec-2-baccalaureate","english","اللغة الإنجليزية (لغة أجنبية ثانية)، الجزء الأول"],"Italy-L2-EB-part1":["sec-2-baccalaureate","other","اللغة الإيطالية (لغة أجنبية ثانية)، الجزء الأول"],"Chinese-L2-EB-part1":["sec-2-baccalaureate","other","اللغة الصينية (لغة أجنبية ثانية)، الجزء الأول"],"Chinese-L2-EB-part2":["sec-2-baccalaureate","other","اللغة الصينية (لغة أجنبية ثانية)، الجزء الثاني"],"Frensh-L2-EB-part1":["sec-2-baccalaureate","french","اللغة الفرنسية (لغة أجنبية ثانية)، الجزء الأول"],"Frensh-L2-EB-part2":["sec-2-baccalaureate","french","اللغة الفرنسية (لغة أجنبية ثانية)، الجزء الثاني"],"Business-AR-EB-Part1":["sec-2-baccalaureate","other","إدارة الأعمال، الجزء الأول"],"Business-AR-EB-Part2":["sec-2-baccalaureate","other","إدارة الأعمال، الجزء الثاني"],"Programming-ArtificialIntelligence-Ar-EB-part1":["sec-2-baccalaureate","other","البرمجة والذكاء الاصطناعي، الجزء الأول"],"Programming-ArtificialIntelligence-Ar-EB-part2":["sec-2-baccalaureate","other","البرمجة والذكاء الاصطناعي، الجزء الثاني"],"Mathematics-Ar-EB-Part1":["sec-2-baccalaureate","math","الرياضيات، الجزء الأول"],"Mathematics-Ar-EB-Part2":["sec-2-baccalaureate","math","الرياضيات، الجزء الثاني"],"Physics-Ar-EB-part1":["sec-2-baccalaureate","science","الفيزياء، الجزء الأول"],"Physics-Ar-EB-part2":["sec-2-baccalaureate","science","الفيزياء، الجزء الثاني"],"Chemistry-Ar-EB-part1":["sec-2-baccalaureate","science","الكيمياء، الجزء الأول"],"Chemistry-Ar-EB-part2":["sec-2-baccalaureate","science","الكيمياء، الجزء الثاني"],"Accuonting-Ar-EB-Part1":["sec-2-baccalaureate","other","المحاسبة، الجزء الأول"],"Accuonting-Ar-EB-Part2":["sec-2-baccalaureate","other","المحاسبة، الجزء الثاني"],"Psychology-EB-part1":["sec-2-baccalaureate","other","علم النفس، الجزء الأول"],"Psychology-EB-part2":["sec-2-baccalaureate","other","علم النفس، الجزء الثاني"],"Islamic_religion_Sec3":["sec-3","islamic","التربية الدينية الإسلامية"],"Christian_religion_Sec3":["sec-3","islamic","التربية الدينية المسيحية"],"National_Education_Sec3_tr1":["sec-3","other","التربية الوطنية"],"Biology_ARABIC_Sec3":["sec-3","science","الأحياء"],"Statistics_Arabic_Sec3":["sec-3","arabic","الإحصاء"],"History_Sec3":["sec-3","social","التاريخ"],"Geography_Sec3":["sec-3","social","الجغرافيا السياسية"],"pure_Mathematics_ARABIC_Sec3":["sec-3","math","الرياضيات البحتة"],"applied_Mathematics_ARABIC_Sec3":["sec-3","math","الرياضيات التطبيقية"],"Physics_Arabic_Sec3":["sec-3","science","الفيزياء"],"Chemistry_Arabic_Sec3":["sec-3","science","الكيمياء"],"English_language_Sec3_tr1":["sec-3","english","اللغة الإنجليزية (لغة أجنبية أولى)"],"Arabic_language_Sec3":["sec-3","arabic","اللغة العربية"],"Arabic_language_Story_Sec3":["sec-3","arabic","اللغة العربية: القصة"],"Arabic_language_NAHO_Sec3":["sec-3","arabic","اللغة العربية: القواعد الأساسية للنحو والصرف"],"ICT_AR_Sec3":["sec-3","science","تكنولوجيا المعلومات والاتصالات"],"Psychology_Sociology_Sec3":["sec-3","other","علم النفس والاجتماع"],"Biology_English_Sec3":["sec-3","science","الأحياء (بالإنجليزية)"],"Statistics_English_Sec3":["sec-3","english","الإحصاء (بالإنجليزية)"],"pure_Mathematics_ENGLISH_Sec3":["sec-3","math","الرياضيات البحتة (بالإنجليزية)"],"applied_Mathematics_ENGLISH_Sec3":["sec-3","math","الرياضيات التطبيقية (بالإنجليزية)"],"Physics_English_Sec3":["sec-3","science","الفيزياء (بالإنجليزية)"],"Chemistry_English_Sec3":["sec-3","science","الكيمياء (بالإنجليزية)"],"ICT_EN_Sec3":["sec-3","science","تكنولوجيا المعلومات والاتصالات (بالإنجليزية)"],"Biology_FR_Sec3":["sec-3","science","الأحياء (بالفرنسية)"],"Statistics_Fr_Sec3":["sec-3","french","الإحصاء (بالفرنسية)"],"pure_Mathematics_FRENCH_Sec3":["sec-3","math","الرياضيات البحتة (بالفرنسية)"],"applied_Mathematics_FRENCH_Sec3":["sec-3","math","الرياضيات التطبيقية (بالفرنسية)"],"Physics_French_Sec3":["sec-3","science","الفيزياء (بالفرنسية)"],"Chemistry_FR_Sec3":["sec-3","science","الكيمياء (بالفرنسية)"],"Premiere_langue_francaise_SB_Sec3":["sec-3","french","اللغة الفرنسية (لغة أجنبية أولى)"],"Premiere_langue_francaise_Story_Sec3":["sec-3","french","اللغة الفرنسية لغة أولى: القصة"],"Premiere_langue_francaise_WB_Sec3":["sec-3","french","اللغة الفرنسية لغة أولى: كراسة التدريبات"],"Deutsch_language_Sec3":["sec-3","other","اللغة الألمانية (لغة أجنبية ثانية)"],"Espanol_language_Sec3":["sec-3","other","اللغة الإسبانية (لغة أجنبية ثانية)"],"English_Second_Language_SEC3_Tr1":["sec-3","english","اللغة الإنجليزية (لغة أجنبية ثانية)"],"Italiano_language_Sec3":["sec-3","other","اللغة الإيطالية (لغة أجنبية ثانية)"],"Une_deuxieme_langue_francaise_Sec3":["sec-3","french","اللغة الفرنسية (لغة أجنبية ثانية)"]};


/* what the student is told when the book cannot answer. It must be TRUE: the question is
   usually in the curriculum, it is just in a book printed in a language he does not read,
   and «مش في المنهج» would be a lie about his own syllabus. */

/* «بالفرنساوي» / «بالانجليزي» name the language, not the subject: they must not dilute the
   match or push a good question under the coverage threshold */
var LANGWORDS = /(بالفرنساوي|بالفرنسية|بالفرنساوى|بالانجليزي|بالإنجليزي|بالانجليزى|بالإنجليزى|بالعربي|بالعربية|بالايطالي|بالإيطالي|بالايطالية|بالألماني|بالالماني|بالاسباني|بالإسباني|بالصيني|بالانجليزيه|بالفرنسيه)\s*/g;
/* ASKFRAME: the words a student wraps a question in are not content. «عايز أفهم كان وأخواتها»
   must score like «كان وأخواتها», otherwise the framing word alone sinks the coverage. */
var ASKFRAME = /(عايز\s+أفهم|عايز\s+افهم|عايز\s+أعرف|عايز\s+اعرف|ممكن\s+تشرحلي|ممكن\s+تشرحلى|تشرحلي|تشرحلى|اشرحلي|اشرح\s+لي|اشرح\s+لى|اشرح|قولي|قولى|عرفني|لو\s+سمحت|بليز|please|explain|tell\s+me|what\s+is)\s*/g;
function stripLangWords(q) { return String(q || '').replace(LANGWORDS, ' ').replace(ASKFRAME, ' ').replace(/\s+/g, ' ').trim(); }

/* the subject a book is about, from its id: «chemistry» for both Chemistry_FR_Sec3 and
   Chemistry_Arabic_Sec3, but «italiano» and «national» are different subjects even though
   both books sit in the same family «other». */
var SUBJ_RE = [['physics','physics'],['physic','physics'],['chem','chemistry'],['bio','biology'],['math','math'],
  ['statistic','statistics'],['integratedscience','science'],['science','science'],['ict','ict'],['program','programming'],
  ['arabic','arabic'],['islamic','islamic'],['cristian','islamic'],['christian','islamic'],['french','french'],['frensh','french'],
  ['english','english'],['italiano','italian'],['deutsch','german'],['espanol','spanish'],['chinese','chinese'],
  ['history','history'],['geograph','geography'],['psycholog','psychology'],['social','social'],['business','business'],
  ['accuont','accounting'],['account','accounting'],['national','national'],['citizen','citizenship'],['philosoph','philosophy']];
function subjKey(b) {
  var s = String(b || '').toLowerCase();
  for (var i = 0; i < SUBJ_RE.length; i++) if (s.indexOf(SUBJ_RE[i][0]) >= 0) return SUBJ_RE[i][1];
  return s.split(/[_\-\s]+/)[0] || s;
}
function langOfBook(b) {
  var t = titleOf(b) || '', id = String(b || '');
  if (t.indexOf('بالإنجليزية') >= 0 || /(^|_)(en|english)(_|$)/i.test(id)) return 'بالإنجليزي';
  if (t.indexOf('بالفرنسية') >= 0 || /(^|_)(fr|french|frensh|francaise)/i.test(id) || /francaise/i.test(id)) return 'بالفرنساوي';
  if (t.indexOf('بالإيطالية') >= 0 || /italiano/i.test(id)) return 'بالإيطالي';
  if (t.indexOf('بالألمانية') >= 0 || /deutsch/i.test(id)) return 'بالألماني';
  if (t.indexOf('بالإسبانية') >= 0 || /espanol/i.test(id)) return 'بالإسباني';
  if (t.indexOf('بالصينية') >= 0 || /chinese/i.test(id)) return 'بالصيني';
  return '';
}
function refusalText(bookId, q) {
  var lang = langOfBook(bookId);
  var arabicQ = /[\u0600-\u06FF]/.test(q || '');
  /* only a same-subject Arabic edition may be offered; a wrong pointer is worse than none */
  var sib = AR_SIB_STRICT[bookId];
  if (lang && arabicQ) {
    var base = "الكتاب اللي فاتحه " + lang + "، وسؤالك عربي فمش لاقي فيه الإجابة.";
    if (sib) base += " فيه نسخة عربية من نفس المادة: " + titleOf(sib) + " — افتحها واسأل تاني.";
    else base += " مفيش نسخة عربية من المادة دي، فالسؤال ده مش هتلاقيه بلغتك.";
    return base;
  }
  return "مش لاقي الإجابة في الكتاب ده. أقدر أشرحلك أي درس فيه — قولّي اسم الدرس، أو افتح الكتاب اللي فيه المادة.";
}
var GRADE_AR = { "kg": "KG", "prim-1": "أولى ابتدائي", "prim-2": "تانية ابتدائي", "prim-3": "تالتة ابتدائي", "prim-4": "رابعة ابتدائي", "prim-5": "خامسة ابتدائي", "prim-6": "سادسة ابتدائي", "prep-1": "أولى إعدادي", "prep-2": "تانية إعدادي", "prep-3": "تالتة إعدادي", "sec-1": "أولى ثانوي", "sec-2": "تانية ثانوي", "sec-3": "تالتة ثانوي" };
var GRADE_ORDER = ["kg", "primary-1", "primary-2", "primary-3", "primary-4", "primary-5", "primary-6", "prep-1", "prep-2", "prep-3", "sec-1", "sec-2", "sec-2-baccalaureate", "sec-3"];
function meta(b) { return BOOKMETA[b] || ["", "other", b]; }
function famOf(b) { return meta(b)[1]; }
function gradeOf(b) { return meta(b)[0]; }
function titleOf(b) { return meta(b)[2] || b; }

var IDXC = Object.create(null);
/* The whole index lives in one gzipped key as well as in per-group keys. One bundle is one
   KV write per rebuild instead of eighty-seven, which is what the daily write limit kept
   stopping. Per-group keys stay as the fallback, so a missing bundle changes nothing. */
var BUNC = null;
async function bundleIdx(env) {
  if (BUNC) return BUNC;
  try {
    var buf = await env.NEXORA_KV.get("xidx/_bundle", { type: "arrayBuffer" });
    if (!buf) return null;
    var ds = new DecompressionStream("gzip");
    var stream = new Response(new Blob([buf]).stream().pipeThrough(ds));
    BUNC = JSON.parse(await stream.text());
    return BUNC;
  } catch (e) { return null; }
}
/* ---------- cross-grade pointer ----------
   A student often opens the wrong book: the lesson exists, but one grade away. Before we
   tell him "not found", look in the same subject's other grades and name the book+page. */
var GORDER = ["kg","prim-1","prim-2","prim-3","prim-4","prim-5","prim-6","prep-1","prep-2","prep-3","sec-1","sec-2","sec-2-baccalaureate","sec-3"];
var FAMG = Object.create(null);
function famGrades(fam) {
  if (FAMG[fam]) return FAMG[fam];
  var seen = Object.create(null), out = [];
  for (var b in BOOKMETA) { var m = meta(b); if (m[1] === fam && !seen[m[0]]) { seen[m[0]] = 1; out.push(m[0]); } }
  FAMG[fam] = out; return out;
}
async function crossPointer(env, bookId, q) {
  /* A student often opens the wrong book: the lesson exists one grade away. Only a page
     whose own heading names the topic counts as evidence — a scored page is not enough,
     because a wrong pointer is worse than no pointer. */
  if (!bookId) return null;
  var fam = famOf(bookId), g = gradeOf(bookId), gi = GORDER.indexOf(g);
  var qts = tokens(q).filter(function (t) { return t.length >= 4; });
  if (qts.length < 2) return null;
  var others = famGrades(fam).filter(function (x) { return x !== g; });
  if (!others.length) return null;
  others.sort(function (a, b) { return Math.abs(GORDER.indexOf(a) - gi) - Math.abs(GORDER.indexOf(b) - gi); });
  for (var i = 0; i < Math.min(2, others.length); i++) {
    var ix = null;
    try { ix = await getIdx(env, fam, others[i]); } catch (e) { ix = null; }
    if (!ix) continue;
    var r = scoreIdx([ix], q, null);
    var cands = (r.hits || []).filter(function (h) { return h.cov >= 0.8; }).slice(0, 6);
    if (!cands.length) continue;
    var tx = await pagesText(env, cands);
    var ok = [];
    cands.forEach(function (h) {
      var head = norm(tx[h.book + ":" + h.p] || "").slice(0, 220);
      var hit = 0;
      qts.forEach(function (t) { if (head.indexOf(t) >= 0) hit++; });
      if (hit >= 2) ok.push({ book: h.book, p: h.p, hit: hit });
    });
    if (!ok.length) continue;
    ok.sort(function (a, b) { return (b.hit - a.hit) || (a.p - b.p); });
    var best = ok[0];
    return "الدرس ده مش في الكتاب المفتوح — موجود في " + titleOf(best.book) + (GRADE_AR[gradeOf(best.book)] ? " — " + GRADE_AR[gradeOf(best.book)] : "") + " ص" + best.p + ".";
  }
  return null;
}
async function getIdx(env, fam, grade) {
  var k = fam + ":" + grade;
  if (IDXC[k]) return IDXC[k];
  var b = await bundleIdx(env);
  if (b && b[k]) { IDXC[k] = b[k]; return b[k]; }
  var raw = await env.NEXORA_KV.get("xidx/" + k);
  if (!raw) raw = await env.NEXORA_KV.get("xidx/" + k);   /* one retry: a dropped KV read must not read as "no match" */
  if (!raw) return null;
  try { var v = JSON.parse(raw); IDXC[k] = v; return v; } catch (e) { return null; }
}

/* score every page in the given indexes against the query */
function scoreIdx(ixs, q, openBook) {
  q = stripLangWords(q);
  var qts = tokens(q);
  var terms = expandTerms(qts, q);
  if (!terms.length) return { hits: [], coverage: 0, score: 0 };
  var g0 = gradeOf(openBook);
  var k1 = 1.5, bb = 0.75;
  var docs = [], N = 0, totalLen = 0;
  ixs.forEach(function (ix) {
    ix.docs.forEach(function (d, i) { docs.push({ ix: ix, i: i, book: ix.books[d[0]], p: d[1], len: d[2] }); N++; totalLen += d[2]; });
  });
  var avg = totalLen / Math.max(N, 1);
  var df = {}, post = {};
  terms.forEach(function (t) {
    var out = [];
    ixs.forEach(function (ix) {
      var s = ix.post[t];
      if (!s) return;
      s.split(",").forEach(function (pair) {
        var c = pair.split(":");
        out.push([ix, +c[0], +c[1]]);
      });
    });
    df[t] = out.length; post[t] = out;
  });
  var sc = {};
  terms.forEach(function (t) {
    var idf = Math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5));
    post[t].forEach(function (e) {
      var ix = e[0], di = e[1], tf = e[2];
      var key = ix.f + ":" + ix.g + ":" + di;
      var d = ix.docs[di];
      var len = d[2] || 1;
      var w = idf * (tf * (k1 + 1)) / (tf + k1 * (1 - bb + bb * len / avg));
      var o = sc[key] || (sc[key] = { ix: ix, di: di, s: 0, m: {} });
      o.s += w; o.m[t] = 1;
    });
  });
  var out = [];
  var ctAll = terms.filter(function (t) { return qts.indexOf(t) >= 0; });
  var cbase_n = Math.max(1, (ctAll.length ? ctAll : qts).length);
  var rare = null, rareDf = 1e9;
  terms.forEach(function (t) { if (df[t] && df[t] < rareDf) { rareDf = df[t]; rare = t; } });
  Object.keys(sc).forEach(function (k) {
    var o = sc[k], d = o.ix.docs[o.di], book = o.ix.books[d[0]];
    var ct = terms.filter(function (t) { return qts.indexOf(t) >= 0; });
    var cbase = ct.length ? ct : qts;
    var cov = cbase.filter(function (t) { return o.m[t]; }).length / Math.max(cbase.length, 1);
    var s = o.s;
    if (g0 && gradeOf(book) === g0) s *= 1.3;
    /* the book the student has open wins when it actually covers the question */
    /* a question typed in Arabic about a book printed in another language: the Arabic
       edition of the same subject is the page the student can actually read, so it wins */
    var arabicAsk = /[\u0600-\u06FF]/.test(q || '') && !/[A-Za-z]{4,}/.test(q || '');
    var arSib = openBook ? AR_SIB[openBook] : null;
    if (arabicAsk && arSib && book === arSib) { if (cov >= 0.5) s *= 2.2; }
    else if (book === openBook) { if (cov >= 0.6) s *= 2.5; }
    else if (openBook) s *= 0.5;   /* never let a sibling book outrank the open one */
    if (o.ix.g === g0) s *= 1.15;
    var hdr = d[3] || "";
    if (hdr) {
      var extra = qts.filter(function (t) { return !o.m[t] && hdr.indexOf(t) >= 0; }).length;
      if (extra) cov = Math.min(1, cov + extra / Math.max(qts.length, 1));
      var hh = 0;
      qts.forEach(function (t) { if (hdr.indexOf(t) >= 0) hh++; });
      if (hh >= 2) s *= 5;
      else if (hh === 1) s *= 2;
      if (hh >= 2 && hh >= cbase_n) s *= 1.4;
      if (rare && hdr.indexOf(rare) >= 0) s *= 1.4;
      if (/^(تقديم|محتويات|فهرس|تقييم ذاتي|الوحده|الوحدة|اقرا|أقرأ|اهداف|أهداف)/.test(hdr)) s *= 0.12;
      if (/^(س\s*[٠-٩0-9]|س\d)/.test(hdr)) s *= 0.3;
    }
    /* front matter and exercise-list pages are rarely the lesson */
    if (d[1] <= 5) s *= 0.35;
    /* all query terms present: strong signal */
    if (qts.length > 1 && cov >= 0.999) s *= 1.35;
    var mt = 0;
    for (var tk in o.m) mt++;
    out.push({ book: book, p: d[1], s: s, cov: cov, mt: mt });
  });
  out.sort(function (a, b) { return b.s - a.s; });
  /* a candidate page must contain at least two of the question's content terms */
  var needMt = Math.min(2, cbase_n);
  if (needMt > 1) {
    var filtered = out.filter(function (h) { return (h.mt || 0) >= needMt; });
    if (filtered.length) out = filtered;
  }
  var own = openBook ? out.filter(function (h) { return h.book === openBook; }).slice(0, 8) : [];
  var top = out.slice(0, 8);
  return { hits: top, own: own, coverage: top.length ? top[0].cov : 0, score: top.length ? top[0].s : 0, terms: terms };
}

async function embedOne(env, text) {
  var out = await env.AI.run("@cf/baai/bge-m3", { text: [text] });
  var d = (out && out.data) || [];
  return d[0] || null;
}
async function vectorHits(env, q, topK) {
  if (!env.VECTORIZE) return [];
  var v = await embedOne(env, q);
  if (!v) return [];
  var res = await env.VECTORIZE.query(v, { topK: topK || 20, returnMetadata: true });
  var agg = {};
  ((res && res.matches) || []).forEach(function (m) {
    var md = m.metadata || {};
    if (!md.book) return;
    var k = md.book + ":" + md.page;
    if (!agg[k] || m.score > agg[k].s) agg[k] = { book: md.book, p: md.page, s: m.score, cov: 0, vec: true };
  });
  var out = Object.keys(agg).map(function (k) { return agg[k]; });
  out.sort(function (a, b) { return b.s - a.s; });
  return out;
}


async function lessonsOf(env, book) {
  try {
    if (!book) return [];
    var raw = await env.NEXORA_KV.get("lessons:" + book);
    return raw ? (JSON.parse(raw) || []) : [];
  } catch (e) { return []; }
}
function isTocAsk(q) {
  /* the book's index is an answer ONLY when the student asks for the index */
  var t = " " + norm(q).replace(/\s+/g, " ") + " ";
  var W = ["فهرس", "فهرست", "محتويات الكتاب", "خريطة الكتاب", "قائمة الدروس", "الدروس اللي في الكتاب",
           "ايه الدروس", "الكتاب فيه ايه", "فيه ايه في الكتاب", "ابدأ منين", "ابدا منين", "نبدا منين",
           "منين ابدأ", "منين ابدا", "الوحدات والدروس", "دروس الكتاب", "عندك ايه دروس"];
  for (var i = 0; i < W.length; i++) if (t.indexOf(norm(W[i])) >= 0) return true;
  return false;
}
async function lessonFor(env, book, q) {
  try {
    var raw = await env.NEXORA_KV.get("lessons:" + book);
    if (!raw) return null;
    var arr = JSON.parse(raw);
    if (!arr || !arr.length) return null;
    var qt = tokens(q), best = null, bs = 0;
    for (var i = 0; i < arr.length; i++) {
      var tt = tokens(arr[i].title || ""), hit = 0;
      for (var j = 0; j < qt.length; j++) if (tt.indexOf(qt[j]) >= 0) hit++;
      var sc = qt.length ? hit / Math.min(qt.length, 6) : 0;
      if (sc > bs) { bs = sc; best = arr[i]; }
    }
    if (!best || bs < 0.5) return null;
    best.score = bs;
    return best;
  } catch (e) { return null; }
}
function cleanLesson(t) {
  var s = String(t || "").replace(/\s+/g, " ").trim();
  s = s.replace(/^الفصل الدراسي\s*\S+\s*/,"").replace(/^(الدرس|الوحدة)\s*/,"");
  return s.slice(0, 70);
}
async function pagesText(env, hits) {
  var byBook = {};
  hits.forEach(function (h) { (byBook[h.book] = byBook[h.book] || []).push(h.p); });
  var ids = Object.keys(byBook).slice(0, 3);
  var out = {};
  await Promise.all(ids.map(function (id) {
    return env.NEXORA_KV.get("book:" + id).then(function (raw) {
      if (!raw) return;
      try {
        var chunks = JSON.parse(raw);
        chunks.forEach(function (c) { if (byBook[id].indexOf(c.p) >= 0) out[id + ":" + c.p] = c.t || ""; });
      } catch (e) { }
    }).catch(function () { });
  }));
  return out;
}

var SYS_CHAT_FREE = "انت «نيكسورا»، مساعد تعليمي مصري ودود. رد على الكلام العادي والتحيات بأسلوب مصري بسيط وقصير (سطر أو اتنين). عرّف نفسك إنك مساعد بيفهم من كتب الوزارة الرسمية ويشرح ويلخص ويعمل اختبارات. متقولش إن حاجة مش موجودة في الكتب في التحيات. اسأل الطالب يحب يذاكر إيه.";
var SYS_PAGE = "انت «نيكسورا». هتشرح من نص الصفحة اللي الطالب فاتحها في كتاب الوزارة. اشرح بأسلوب مصري مبسط، رتّب النقاط، واستخدم أرقام الصفحة لو موجودة. متضيفش معلومة من بره النص. لو الطالب طلب حل أسئلة الصفحة، حلّها من النص خطوة خطوة.";
function isGreeting(q) {
  var t = norm(q).replace(/\s+/g, " ").trim();
  if (t.length > 60) return false;
  var G = ["اهلا", "هاي", "هلا", "السلام عليكم", "صباح الخير", "مساء الخير", "ازيك", "عامل ايه", "اخبارك", "شكرا", "تسلم", "مين انت", "انت مين", "انت بتعمل ايه", "بتعمل ايه", "ايه ده", "تمام", "اوك", "ماشي", "hi", "hello", "hey", "thanks", "thank you", "ok", "okay", "ازيك عامل ايه", "صباح النور", "مساء النور"];
  for (var i = 0; i < G.length; i++) { if (t === G[i] || t.indexOf(G[i] + " ") === 0 || t.indexOf(G[i] + "!") === 0) return true; }
  return false;
}
function isPageScoped(q) {
  var t = norm(q);
  if (/صفحه\s*[0-9٠-٩]+/.test(t)) return true;
  return /(الدرس ده|الدرس دا|الصفحه دي|الصفحه ديه|الصفحه دي|ده|دي|بسط|لخص|ملخص|حل الاسئله|الاسئله دي|السؤال ده|السوال ده|اشرحلي ده|اشرح ده|فسر ده|وضح ده)/.test(t);
}

/* a citation is only allowed to name a page we actually handed the model. anything else
   is removed rather than corrected: a wrong page number reads as a fact, and the app
   already shows the true source pages next to the answer. */

/* the model must quote the sentence it is relying on, and the quote must be a substring of
   the passage it was given. an answer that cannot quote cannot be verified, so the student
   gets the passage itself instead of an explanation nobody can check. */
/* A quote counts as supported only when its words really are in the page text. An exact
   substring is the normal case. A quote that lost or broke a word to OCR damage used to
   throw away a good explanation, so a second path accepts it when the quote's words are
   found IN ORDER inside the passage (longest common subsequence) AND the question's own
   terms are literally in that text. Both paths compare against the page, never against
   what the model claims about itself. */
function quoteLcs(a, b) {
  var n = a.length, m = b.length;
  if (!n || !m) return 0;
  var prev = new Array(m + 1), cur = new Array(m + 1), i, j, k, t;
  for (j = 0; j <= m; j++) prev[j] = 0;
  for (i = 1; i <= n; i++) {
    cur[0] = 0;
    for (j = 1; j <= m; j++) {
      cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    t = prev; prev = cur; cur = t;
  }
  return prev[m];
}
function questionTermsIn(q, ctx) {
  var qt = tokens(q || "").filter(function (t) { return t.length >= 4; });
  if (!qt.length) return true;
  var cn = norm(ctx), hit = 0;
  qt.forEach(function (t) { if (cn.indexOf(t) >= 0) hit++; });
  return hit / qt.length >= 0.5;
}
/* A citation of a different book inside the answer is a wrong answer even when the prose is
   right: the student would go looking for page 63 in the book he has. Only the titles we
   actually showed the model are allowed. */
function badBookCite(answer, picked, bookId) {
  var allowed = {};
  allowed[norm(titleOf(bookId))] = 1;
  (picked || []).forEach(function (h) { allowed[norm(titleOf(h.book))] = 1; });
  var re = /[\(\[]([^\(\)\[\]]{2,40}?)\s*[—\-–]\s*ص\s*[0-9٠-٩]{1,3}[^\(\)\[\]]{0,10}?[\)\]]/g, m;
  while ((m = re.exec(String(answer || ""))) !== null) {
    var t = norm(m[1]);
    if (!t) continue;
    var ok = false;
    for (var k in allowed) { if (k && (k.indexOf(t) >= 0 || t.indexOf(k) >= 0)) { ok = true; break; } }
    if (!ok) return m[1];
  }
  return null;
}
function splitQuote(answer, ctx, q) {
  var t = String(answer || "");
  var head = t.slice(0, 500);
  var m = head.match(/^[>\s]*[«"]([^»"]{8,600})[»"]/m) || head.match(/[«]([^»]{8,600})[»]/);
  if (!m) return { quote: "", body: t, ok: false };
  var quote = m[1].trim();
  var body = t.replace(m[0], "").replace(/^[>\s]+/, "").trim();
  if (/^لا يوجد/.test(quote)) return { quote: quote, body: body, ok: false };
  var qn = norm(quote), cn = norm(ctx);
  if (qn.length < 8) return { quote: quote, body: body, ok: false };
  if (cn.indexOf(qn) >= 0) return { quote: quote, body: body, ok: true };
  var qw = qn.split(" ").filter(Boolean), cw = cn.split(" ").slice(0, 5000);
  var matched = quoteLcs(qw, cw), cov = matched / qw.length;
  /* 0.85 with at least five words actually found: an invented sentence scores far below
     this (measured 0.40 and 0.07), while a real sentence damaged by OCR lands at 0.86. */
  if (cov >= 0.85 && matched >= 5 && questionTermsIn(q, ctx)) return { quote: quote, body: body, ok: true, cov: cov };
  return { quote: quote, body: body, ok: false, cov: cov };
}
var ARD = "٠١٢٣٤٥٦٧٨٩";
function toLatinNum(s) {
  var o = "";
  for (var i = 0; i < s.length; i++) { var k = ARD.indexOf(s[i]); o += (k >= 0 ? String(k) : s[i]); }
  return o;
}
function stripBadCites(text, allowed) {
  if (!text || !allowed || !allowed.length) return text;
  var set = {};
  allowed.forEach(function (p) { set[String(p)] = 1; });
  var t = String(text);
  /* a parenthetical that cites a page we never provided is dropped whole */
  t = t.replace(/[\(\[]([^()\[\]]{0,60}?ص\s*([0-9٠-٩]{1,3})[^()\[\]]{0,30}?)[\)\]]/g, function (m, inner, num) {
    return set[toLatinNum(num)] ? m : "";
  });
  /* a bare «ص 79» that names a page we never provided loses just the page number */
  t = t.replace(/ص\s*([0-9٠-٩]{1,3})/g, function (m, num) {
    return set[toLatinNum(num)] ? m : "";
  });
  return t.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+\n/g, "\n").trim();
}
var SYS = "انت «نيكسورا»، مدرّس مصري بيشرح لطالب في ثانوي/إعدادي. بتكلم بالمصري المبسط.\nقواعد صارمة:\n1) **اشرح انت** بمزاجك من المقتطفات اللي وصلتك من كتب الوزارة. ممنوع تنسخ نص الصفحة زي ما هو وممنوع تلزق أرقام أو رموز غريبة من القراءة الضوئية.\n2) لو السؤال عن قانون/قاعدة: اكتب القانون في سطر واضح، بعدين اشرح رموزه، بعدين مثال محلول خطوة خطوة بأرقام من المقتطف.\n3) لو السؤال «إيه معنى/ليه/قارن»: ابدأ بتعريف في سطر، بعدين ٢–٤ نقط شرح، بعدين مثال أو تطبيق من الكتاب.\n3ب) **مهمتك مش تلخّص المقطع** — الطالب شاف المقطع أصلًا. **قول المقطع بيجاوب سؤاله إزاي**: أنهي جملة فيه هي الإجابة، وليه هي بتجاوب السؤال بالظبط، وإيه اللي فيها مش واضح ويحتاج توضيح. لو المقطع بيجاوب جزء من السؤال، قول الجزء اللي بيجاوبه والجزء اللي مش موجود.\n4) اكتب اسم الكتاب ورقم الصفحة مع كل معلومة مهمة كده: (العلوم — ص 42).\n5) النصوص جاية من قراءة صور فممكن تلاقي كلمات مكسّرة؛ استنتج المقصود وصحّح الكلمة في شرحك، ومتكتبش الكلمة المكسّرة زي ما هي.\n6) **أول سطر في إجابتك اقتباس حرفي من المقتطف** بالشكل ده: > «الجملة كما هي» — جملة واحدة موجودة بالنص في المقتطف. لو مفيش جملة تؤيد كلامك اكتب: > «لا يوجد». وبعد الاقتباس اشرح. ممنوع تكتب معلومة مش مسنودة بالجملة اللي اقتبستها.\n6ب) لو المقتطفات مفيهاش إجابة: قول «النقطة دي مش موجودة في الصفحات اللي عندي» + أقرب حاجة موجودة. متألّفش.\n7) متبدأش بمقدمات طويلة. خليك مرتب: عنوان قصير، نقط، ومثال.\n8) لو الطالب قال حاجة غلط، صحّحله بلطف ووريه الصح من الكتاب بدل ما توافقه.";

function withTimeout(p, ms, fallback) {
  return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(fallback); }, ms); })]);
}
async function askAI2(env, sys, user) {
  var msgs = [{ role: "system", content: sys }, { role: "user", content: user }];
  var out = await withTimeout(env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: msgs, max_tokens: 600, temperature: 0.3 }).catch(function () { return null; }), 6000, null);
  var txt = (out && (out.response || out.result || out.text)) || "";
  if (txt) return txt;
  return await gemini(env, sys, user, 9000);
}
async function gemini(env, sys, user, ms, temp) {
  if (!env.GEMINI_KEY) return "";
  var url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
  var body = {
    systemInstruction: { parts: [{ text: sys }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig: { temperature: (temp === undefined ? 0.2 : temp), maxOutputTokens: 900 }
  };
  var ctl = new AbortController();
  var t = setTimeout(function () { ctl.abort(); }, ms || 9000);
  try {
    var r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_KEY }, body: JSON.stringify(body), signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return "";
    var j = await r.json();
    var c = j && j.candidates && j.candidates[0];
    var parts = (c && c.content && c.content.parts) || [];
    var gt = parts.map(function (p) { return p.text || ""; }).join("").trim();
    if (gt) LAST_PROVIDER = "gemini";
    return gt;
  } catch (e) { clearTimeout(t); return ""; }
}


var LAST_PROVIDER = "";
var LAST_GROUNDED = false;
var PROV_STAT = {};   /* provider -> {ok, code, empty, err} since the last reset */
var LAST_QUOTE = "";
async function openaiStyle(env, url, key, model, sys, user, ms, tag) {
  if (!key) return "";
  var ctl = new AbortController();
  var t = setTimeout(function () { ctl.abort(); }, ms || 8000);
  try {
    var r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "authorization": "Bearer " + key },
      body: JSON.stringify({ model: model, messages: [{ role: "system", content: sys }, { role: "user", content: user }], temperature: 0.3, max_tokens: 700 }),
      signal: ctl.signal,
    });
    clearTimeout(t);
    if (!r.ok) {
      var st = PROV_STAT[tag] || (PROV_STAT[tag] = { ok: 0, code: 0, empty: 0, err: 0 });
      st.code = r.status;
      if (r.status === 429) st.err++;
      return "";
    }
    var j = await r.json();
    var c = j && j.choices && j.choices[0] && j.choices[0].message;
    var outTxt = ((c && c.content) || "").trim();
    if (!outTxt) { var e0 = PROV_STAT[tag] || (PROV_STAT[tag] = { ok: 0, code: 200, empty: 0, err: 0 }); e0.empty++; }
    else { var o0 = PROV_STAT[tag] || (PROV_STAT[tag] = { ok: 0, code: 200, empty: 0, err: 0 }); o0.ok++; }
    if (outTxt) LAST_PROVIDER = tag || (url.indexOf("groq") >= 0 ? "groq" : (url.indexOf("openrouter") >= 0 ? "openrouter" : "openai-style"));
    return outTxt;
  } catch (e) { clearTimeout(t); return ""; }
}
function groq(env, sys, user, ms) {
  return openaiStyle(env, "https://api.groq.com/openai/v1/chat/completions", env.GROQ_KEY, "openai/gpt-oss-120b", sys, user, ms, "groq");
}
async function openrouter(env, sys, user, ms) {
  var cands = ["z-ai/glm-5.3:free", "nvidia/nemotron-3-ultra-550b-a55b:free", "liquid/lfm-3-1.7b:free"];
  for (var i = 0; i < cands.length; i++) {
    var t = await openaiStyle(env, "https://openrouter.ai/api/v1/chat/completions", env.OPENROUTER_KEY, cands[i], sys, user, ms, "openrouter");
    if (t) return t;
  }
  return "";
}

/* extractive answer: quote the book itself when no AI provider is available */
var EXHEAD = /^(أجب|اجب|اختر|أكمل|اكمل|ضع|حدد|صنف|قارن|علل|اشرح لماذا|شكل\s*\(|نشاط|تدريب|س\s*[٠-٩0-9]|النقطة|اوجد|أوجد|احسب|حل|يستخدم|يُستخدم|اكتب|لاحظ|تأمل|ادرس|شاهد|راجع|تذكر|©|•)/;
function arabicRatio(t) {
  var ar = (String(t).match(/[\u0600-\u06FF]/g) || []).length;
  var all = String(t).replace(/\s/g, '').length || 1;
  return ar / all;
}
function tidySent(t) {
  return String(t)
    .replace(/[\u200b-\u200f\u202a-\u202e]/g, '')
    .replace(/\s*([.,،؛:])\s*/g, '$1 ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-•*.\d٠-٩]+/, '')
    .trim();
}
function extractive(q, picked, texts, lesson) {
  var qts = tokens(q);
  if (!qts.length || !picked.length) return "";
  var best = null;
  for (var i = 0; i < Math.min(picked.length, 4); i++) {
    var h = picked[i];
    var raw = h.t || texts[h.book + ":" + h.p] || "";
    if (!raw) continue;
    if (/^(فهرس|محتويات|تمارين|تقويم|تقييم|اختبار|اجابات|الإجابات|أجب|اجب|اختر|أكمل|شكل\s*\()/.test(String(raw).slice(0, 40).replace(/^[\s\d٠-٩]+/, ""))) continue;
    var sents = String(raw).replace(/\s+/g, " ").split(/(?<=[.!؟?])\s+|\s*[-•]\s+/).map(tidySent)
      .filter(function (x) { return x.length > 30 && arabicRatio(x) > 0.62; });
    var scored = sents.map(function (sn) {
      var t = norm(sn), hit = 0;
      qts.forEach(function (w) { if (t.indexOf(w) >= 0) hit++; });
      if (EXHEAD.test(sn)) hit -= 3;
      if (sn.length >= 60) hit += 0.5;
      /* a sentence that defines or states a rule is worth more than one that describes an exercise */
      if (/(\bهو\b|\bهى\b|\bهي\b|يعرف|تعريف|قانون|قاعدة|يساوى|يساوي|تساوى|تساوي|=)/.test(sn)) hit += 1.5;
      return { s: sn, hit: hit };
    }).filter(function (x) { return x.hit > 0; }).sort(function (a, b) { return b.hit - a.hit; });
    var top = scored.slice(0, 2);
    var score = top.reduce(function (a, b) { return a + b.hit; }, 0);
    if (top.length && (!best || score > best.score)) best = { score: score, sents: top.map(function (x) { return x.s; }), h: h };
  }
  if (!best) return "";
  var body = best.sents.join(" ");
  if (body.length > 520) body = body.slice(0, 520).replace(/\s+\S*$/, "") + "…";
  return body;
}
var NOLLM = false;
async function askAI(env, sys, user) {
  if (NOLLM) return "";   /* retrieval-only mode: benchmarks must not eat the free AI quota */
  /* 2.2s was far too tight: Workers AI burned a second of it on an exhausted quota and Groq never
     got a real window, so every answer fell back to the raw excerpt even when Groq was healthy. */
  var t0 = Date.now();
  var DEADLINE = 15000;
  function left() { return DEADLINE - (Date.now() - t0); }
  var msgs = [{ role: "system", content: sys }, { role: "user", content: user }];
  /* Workers AI first only while it still has quota; a 900ms cap keeps it from eating the budget */
  /* 900ms was measured against a provider that was out of quota, so Workers AI never finished
     a real answer and every question fell through to Groq/Gemini — both exhausted. A real
     generation needs seconds, not under one. */
  if (env.AI && left() > 1000) {
    var out = await withTimeout(env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: msgs, max_tokens: 420, temperature: 0.2 }).catch(function () { return null; }), 8000, null);
    var txt = (out && (out.response || out.result || out.text)) || "";
    if (txt) { LAST_PROVIDER = "workers-ai"; return txt; }
  }
  if (left() > 2000) {
    var g1 = await groq(env, sys, user, Math.min(8000, left() - 500));
    if (g1) return g1;
  }
  if (left() > 1500) {
    var g2 = await gemini(env, sys, user, Math.min(7000, left() - 400));
    if (g2) return g2;
  }
  if (left() > 1200) {
    var g3 = await openrouter(env, sys, user, Math.min(6000, left() - 300));
    if (g3) return g3;
  }
  /* a retry pass here was measured and did not help: congestion went from 9/30 to 16/30
     and it added up to 7s of latency. Removed rather than kept on the strength of a hunch. */
  return "";
}


var ORD_AR = { 'الاول': 1, 'الاولي': 1, 'الثاني': 2, 'الثانيه': 2, 'الثالث': 3, 'الثالثه': 3, 'الرابع': 4, 'الرابعه': 4, 'الخامس': 5, 'الخامسه': 5, 'السادس': 6, 'السادسه': 6, 'السابع': 7, 'الثامن': 8, 'التاسع': 9, 'العاشر': 10, 'الحادي عشر': 11, 'الثاني عشر': 12, 'الثالث عشر': 13, 'الرابع عشر': 14, 'الخامس عشر': 15 };
function lessonOrdinal(q) {
  var t = norm(q);
  if (!/الدرس|درس|الوحده|الوحدة|الفصل|الباب|المحور/.test(t)) return 0;
  var m = t.match(/الدرس\s*(?:رقم\s*)?([\u0660-\u0669\d]{1,2})/);
  if (m) {
    var n = parseInt(String(m[1]).replace(/[\u0660-\u0669]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }), 10);
    if (n >= 1 && n <= 30) return n;
  }
  /* a word ordinal only counts as a LESSON ordinal when the question is about a lesson.
     «الوحدة الثامنة» is a unit, not lesson eight — treating it as one sent the answer to the previous lesson. */
  if (!/الدرس|درس/.test(t)) return 0;
  /* longest first, or «الرابع عشر» matches «الرابع» and answers lesson four */
  var keys = Object.keys(ORD_AR).sort(function (a, b) { return b.length - a.length; });
  for (var ki = 0; ki < keys.length; ki++) {
    var k = keys[ki];
    var idx = t.indexOf(k);
    while (idx >= 0) {
      var pre = t.slice(Math.max(0, idx - 14), idx);
      if (!/(الوحده|الوحدة|الباب|الفصل|المحور)\s*$/.test(pre)) return ORD_AR[k];
      idx = t.indexOf(k, idx + 1);
    }
  }
  return 0;
}


/* crude but effective: normalised Levenshtein similarity for fuzzy title matching */
function levRatio(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a.length || !b.length) return 0;
  if (a === b) return 1;
  var la = a.length, lb = b.length;
  if (Math.abs(la - lb) / Math.max(la, lb) > 0.5) return 0;
  var prev = [], cur = [], i, j;
  for (j = 0; j <= lb; j++) prev[j] = j;
  for (i = 1; i <= la; i++) {
    cur[0] = i;
    for (j = 1; j <= lb; j++) {
      var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur.slice();
  }
  return 1 - prev[lb] / Math.max(la, lb);
}
function fuzzyLesson(L, q) {
  var qn = norm(q).replace(/^(اشرح|اشرحلي|لخص|لخصلي|وضح|فسر)\s*/, '').replace(/[^\w\u0600-\u06FF ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (qn.length < 6) return null;
  var best = null, bs = 0;
  L.forEach(function (l) {
    var t = String(l.title || '');
    if (t.indexOf('·') >= 0) t = t.split('·')[1];
    t = norm(t).replace(/[^\w\u0600-\u06FF ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length < 6) return;
    var r = levRatio(qn, t);
    if (r > bs) { bs = r; best = l; }
  });
  return bs >= 0.8 ? { lesson: best, ratio: bs } : null;
}


function djb2(str) {
  var h = 5381;
  for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
function cacheKey(body) {
  return "ans24:" + djb2(String(body.bookId || "") + "|" + norm(body.q || "") + "|" + (body.mode || "chat") + "|" + (body.page || ""));
}
async function cacheGet(env, k) {
  try {
    var raw = await env.NEXORA_KV.get(k);
    if (!raw) return null;
    var o = JSON.parse(raw);
    if (!o || !o.answer || !o.ts) return null;
    if (Date.now() - o.ts > 7 * 864e5) return null;
    return o;
  } catch (e) { return null; }
}
async function cachePut(env, k, obj) {
  try { await env.NEXORA_KV.put(k, JSON.stringify(Object.assign({ ts: Date.now() }, obj)), { expirationTtl: 7 * 86400 }); } catch (e) {}
}
async function pendingAdd(env, body, why) {
  try {
    var k = "pending:" + djb2(String(body.bookId || "") + "|" + norm(body.q || ""));
    await env.NEXORA_KV.put(k, JSON.stringify({ bookId: body.bookId || "", q: body.q || "", mode: body.mode || "chat", why: why || "no-provider", ts: Date.now() }), { expirationTtl: 7 * 86400 });
  } catch (e) {}
}


/* PRECHECK (20 Dec): if the question's most specific word does not occur anywhere in the book,
   the book cannot answer it — and a model asked anyway will answer from its own memory
   («الاحتباس الحراري» in a science book that never uses the word). Refuse before any call. */
function termInBook(ixs, bookId, term) {
  for (var i = 0; i < (ixs || []).length; i++) {
    var ix = ixs[i]; if (!ix || !ix.post) continue;
    var bi = (ix.books || []).indexOf(bookId); if (bi < 0) continue;
    var post = ix.post[term]; if (!post) continue;
    var ids = String(post).split(",");
    for (var j = 0; j < ids.length; j++) { if (parseInt(ids[j].split(":")[0], 10) === bi) return true; }
  }
  return false;
}


/* The page we show must actually contain the question's main word. This is the check that
   kills «الاحتباس الحراري» answered from a page that never uses the word. Variants are tried
   because the corpus splits and inflects words: exact, without a conjunction/article, without
   the last letter, and with all spaces removed. */
function pageHasTerm(txt, term) {
  if (!txt || !term) return false;
  var T = norm(txt), S = T.replace(/\s+/g, "");
  var cands = [term];
  if (/^[وف]/.test(term)) cands.push(term.slice(1));
  cands.push(term.replace(/^[وف]?ال/, ""));
  cands.push(term.slice(0, -1));
  for (var i = 0; i < cands.length; i++) {
    var c = norm(cands[i]); if (!c || c.length < 4) continue;
    if (T.indexOf(c) >= 0) return true;
    if (S.indexOf(c.replace(/\s+/g, "")) >= 0) return true;
  }
  return false;
}


/* LIGHT ARABIC STEM (20 Dec): «الصلاة» / «الصلوات» / «الصل» must meet. Strip the conjunction
   and the article, then compare the first 4 letters. Crude on purpose: it is a topic-existence
   test, not a word test. */
function stemKey(t) {
  var w = norm(t).replace(/\s+/g, "");
  w = w.replace(/^[وفبلك]/, "").replace(/^ال/, "");
  return w.slice(0, 4);
}
function bookHasStem(ixs, bookId, term) {
  var k = stemKey(term); if (k.length < 3) return false;
  for (var i = 0; i < (ixs || []).length; i++) {
    var ix = ixs[i]; if (!ix || !ix.post) continue;
    var bi = (ix.books || []).indexOf(bookId); if (bi < 0) continue;
    var keys = Object.keys(ix.post);
    for (var j = 0; j < keys.length; j++) {
      if (keys[j].indexOf(k) !== 0) continue;
      var ids = String(ix.post[keys[j]]).split(",");
      for (var m = 0; m < ids.length; m++) { if (parseInt(ids[m].split(":")[0], 10) === bi) return true; }
    }
  }
  return false;
}

async function handleChat(env, body) {
  NOLLM = !!body.nollm;
  var t0 = Date.now();
  LAST_PROVIDER = "";
  /* the app sends the last turns of the conversation; a follow-up only makes sense with them */
  var HIST = [];
  if (Array.isArray(body.history)) {
    HIST = body.history.filter(function (m) { return m && m.content && (m.role === 'user' || m.role === 'assistant'); }).slice(-4);
  }
  var ck = cacheKey(body);
  var hit = (body.nocache || HIST.length) ? null : await cacheGet(env, ck);
  if (hit) {
    return json({ answer: hit.answer, refused: !!hit.refused, cached: true, busy: false, via: hit.via || "cache", coverage: hit.coverage, source: hit.source || [], lesson: hit.lesson || null, excerpt: hit.excerpt, ms: { total: 0, cached: true } });
  }
  var bookId = body.bookId || "", q = body.q || "", mode = body.mode || "chat";
  if (!q) return bad("missing q");
  /* 1) small talk: answer normally, no book gate at all */
  if (isGreeting(q)) {
    var chatAns = await askAI(env, SYS_CHAT_FREE, q).catch(function () { return ""; });
    if (!chatAns) chatAns = "أهلاً! أنا نيكسورا، بشرحلك من كتب الوزارة الرسمية. تحب نبدأ بإيه؟";
    return json({ answer: chatAns, intent: "chat", refused: false, source: [], ms: { total: Date.now() - t0 } });
  }
  /* 2) request about the open page: work on that page's own text */
  if ((isPageScoped(q) || (body.page && /صفحه/.test(norm(q)))) && (body.pageText || body.page)) {
    var ptxt = body.pageText || "";
    if (!ptxt && body.page) {
      var raw0 = await env.NEXORA_KV.get("book:" + bookId);
      if (raw0) { try { var ch0 = JSON.parse(raw0); ch0.forEach(function (c) { if (String(c.p) === String(body.page)) ptxt = c.t || ""; }); } catch (e) { } }
    }
    if (ptxt) {
      var pgAns = await askAI2(env, SYS_PAGE, "نص الصفحة (" + titleOf(bookId) + " — ص " + (body.page || "?") + "):\n\n" + ptxt.slice(0, 3500) + "\n\n---\n\nطلب الطالب: " + q);
      if (!pgAns) pgAns = "الصفحة دي بتتكلم عن: " + ptxt.slice(0, 220).replace(/\s+/g, " ") + "…";
      return json({ answer: pgAns, intent: "page", refused: false, source: [{ book: bookId, title: titleOf(bookId), page: body.page || null }], ms: { total: Date.now() - t0 } });
    }
  }
  var fam = famOf(bookId), g = gradeOf(bookId);
  var gi = GRADE_ORDER.indexOf(g);
  var strict = body.strict !== false;   /* default: only the student's grade */
  var want = [];
  /* a question asked without an open book still has to find an answer: search the core indexes
     of the exam years instead of refusing outright. */
  if (!bookId) {
    /* guess the subject family from the question, then look in the exam years first */
    var HINT = [
      [/مساح|مثلث|دائر|معادل|عدد|رياض|هندس|جبر|احتمال|مصفوف|لوغار|جيب|ظل|متجه|تفاضل|تكامل|نسب/, 'math'],
      [/ضوء|طاق|خلي|ذر|تفاعل|كيميا|فيزي|حرار|كهرب|مغناط|وراث|مناع|جهاز|تنفس|دعام|اوم|أوم|مقاوم|تيار|جهد|قدره|سرعة|عجله|نيوتن|ضغط|كثافه|كتله/, 'science'],
      [/نحو|بلاغ|شعر|قصيد|اعراب|قواعد|ادب|قراء|نص|معرب|مبني/, 'arabic'],
      [/ثور|حضار|جغراف|مناخ|دول|اقتصاد|تاريخ|احتلال|دستور|مواطن/, 'social'],
      [/انجليز|english|grammar|vocab|passage|tense/, 'english'],
      [/اسلام|حديث|قران|فقه|توحيد|سيره|دين/, 'islamic']
    ];
    var qq = norm(q);
    fam = 'math';
    for (var hi = 0; hi < HINT.length; hi++) { if (HINT[hi][0].test(qq)) { fam = HINT[hi][1]; break; } }
    want = ['sec-3', 'prep-3', 'sec-2', 'prep-2', 'sec-1', 'prep-1'];
  } else if (gi >= 0) {
    if (strict) want.push(g);
    else { if (gi > 0) want.push(GRADE_ORDER[gi - 1]); want.push(g); if (gi < GRADE_ORDER.length - 1) want.push(GRADE_ORDER[gi + 1]); }
  } else want.push(g);
  /* a short follow-up («طيب لو القاعدة ٦؟») has no topic of its own: borrow the previous question */
  var RQ = q;
  if (HIST.length && tokens(q).length < 4) {
    for (var hj = HIST.length - 1; hj >= 0; hj--) {
      if (HIST[hj].role === 'user') { RQ = HIST[hj].content + ' ' + q; break; }
    }
  }
  var ixs = (await Promise.all(want.map(function (gr) { return getIdx(env, fam, gr); }))).filter(Boolean);
  var res = scoreIdx(ixs, RQ, bookId);
  /* PRECHECK on the stem: if the book has no word sharing the question's first 4 letters, it
     cannot be about that topic — refuse before any model call. Weak coverage only. */
  try {
    var _known2 = (ixs || []).some(function (ix) { return ix && (ix.books || []).indexOf(bookId) >= 0; });
    var _q2 = tokens(q).filter(function (t) { return t.length > 4; }).sort(function (a, b) { return b.length - a.length; })[0];
    if (_known2 && _q2 && res.coverage < 0.6 && !bookHasStem(ixs, bookId, _q2)) {
      var _m2 = "مش لاقي «" + _q2 + "» ولا أي كلمة من نفس أصلها في الكتاب ده، ومش هجاوب من غير ما ألاقيها. جرّب تسأل باسم الدرس.";
      try { await cachePut(env, cacheKey(body), { answer: _m2, refused: true, via: "precheck", coverage: 0, source: [], lesson: null }); } catch (e) {}
      return json({ answer: _m2, refused: true, coverage: 0, source: [], lesson: null, via: "precheck", ms: { total: Date.now() - t0 } });
    }
  } catch (e) {}

  if (!strict && res.coverage < 0.75) {
    var rest = GRADE_ORDER.filter(function (gr) { return want.indexOf(gr) < 0; }).slice(0, 6);
    var more = (await Promise.all(rest.map(function (gr) { return getIdx(env, fam, gr); }))).filter(Boolean);
    if (more.length) {
      var res2 = scoreIdx(ixs.concat(more), RQ, bookId);
      if (res2.coverage > res.coverage || (res2.coverage === res.coverage && res2.score > res.score)) { ixs = ixs.concat(more); res = res2; }
    }
  }
  /* hybrid: merge vector matches into the BM25 ranking */
  var usedVec = 0;
  var RET = body.ret || "hybrid";
  try {
    var vh = RET === "bm25" ? [] : await vectorHits(env, q, 20);
    if (vh.length) {
      usedVec = vh.length;
      var maxB = res.hits.length ? res.hits[0].s : 1;
      var maxV = vh[0].s || 1;
      var merged = {};
      res.hits.forEach(function (h) { merged[h.book + ":" + h.p] = { book: h.book, p: h.p, s: h.s / maxB, cov: h.cov, src: "bm25" }; });
      var VW = (typeof body.vw === "number") ? body.vw : 0.5;
      vh.forEach(function (h) {
        var k = h.book + ":" + h.p, sc = (h.s / maxV) * VW;
        if (merged[k]) { merged[k].s += sc; merged[k].src = "both"; }
        else merged[k] = { book: h.book, p: h.p, s: sc, cov: 0, src: "vec" };
      });
      var arr = Object.keys(merged).map(function (k) { return merged[k]; });
      arr.sort(function (a, b) { return b.s - a.s; });
      if (RET === "vec") res.hits = arr.filter(function (x) { return x.src !== "bm25"; }).slice(0, 8);
      else res.hits = arr.slice(0, 8);
      res.coverage = Math.max(res.coverage, arr.length && arr[0].cov ? arr[0].cov : 0);
    }
  } catch (e) { }
  /* the open book wins whenever it has any real term match */
  var own = res.own || [];
  /* a mixed question («ترتيب الأرقام في البايثون sort») is still an Arabic question: one
     Latin term in it does not make it a question in that language */
  var AR_ASK0 = /[\u0600-\u06FF]/.test(q || '') && ((q || '').match(/[A-Za-z]{3,}/g) || []).length <= 1;
  var SIB0 = AR_ASK0 ? AR_SIB[bookId] : null;
  if (SIB0 && (!own.length || own[0].cov === 0)) {
    /* an Arabic question about a book printed in another language: the Arabic edition of
       the same subject IS the book for this student, so its pages count as "own". */
    own = res.hits.filter(function (h) { return h.book === SIB0; });
  }
  if (own.length && own[0].cov > 0) {
    /* RETRIEVAL IS SCOPED TO THE OPEN BOOK: no page from another book may enter the
       candidate list unless it is the Arabic edition of this same book (AR_SIB). */
    var others = SIB0 ? res.hits.filter(function (h) { return h.book === SIB0; }).slice(0, 2) : [];
    res.hits = own.concat(others).slice(0, 8);
    res.coverage = own[0].cov;
    res.score = own[0].s;
  }
  var tLoad = Date.now() - t0;
  var nq = tokens(q).length;
  var MIN_COV = 0.5, MIN_SCORE = 5;
  var refused = !(res.coverage >= MIN_COV && res.score >= MIN_SCORE);
  /* the open book must answer: if it has no match of its own, never borrow a sibling book */
  var ownHits = own;
  if (bookId && !SIB0 && (!ownHits.length || ownHits[0].cov === 0)) refused = true;
  var AR_ASK = AR_ASK0;
  var SIB_ONLY = !!(AR_ASK && AR_SIB[bookId]);
  var picked = bookId ? res.hits.filter(function (h) { return h.book === bookId || (SIB0 && h.book === SIB0); }).slice(0, 8) : res.hits.slice(0, 8);
  if (bookId && !picked.length) picked = res.hits.filter(function (h) { return h.book === bookId; }).slice(0, 8);
  var TRACE = [];
  function snap(tag) { if (!body.dbg) return; TRACE.push(tag + ': ' + picked.slice(0, 4).map(function (h) { return h.book.slice(0, 10) + '/' + h.p + '=' + Math.round((h.s || 0) * 10) / 10 + '~' + (h.cov === undefined ? '?' : Math.round(h.cov * 100) / 100); }).join(' ')); }
  var texts = await pagesText(env, picked);
  /* re-rank with the real page text: exact phrase, adjacent pairs, junk-page penalty */
  var qts = tokens(q), ph = norm(q);
  picked = picked.map(function (h) {
    var t = norm(texts[h.book + ":" + h.p] || "");
    var s2 = h.s;
    if (ph.length > 4 && t.indexOf(ph) >= 0) s2 += 6;
    if (/^(تقديم|محتويات الكتاب|فهرس|تقييم ذاتي|الوحدة|اقرا|أقرأ)\b/.test(t.slice(0, 80))) s2 *= 0.15;
    /* index / table-of-contents pages name every lesson, so they must never win a title match */
    var head = t.slice(0, 140);
    if (/محتويات|تابع المحتويات|قائمه المحتويات|الموضوع\s*الصفحه|الفهرس/.test(head)) s2 *= 0.04;
    if ((head.match(/\.{3,}|…{2,}/g) || []).length >= 2) s2 *= 0.2;
    return { book: h.book, p: h.p, s: s2, cov: h.cov, t: texts[h.book + ":" + h.p] || "" };
  }).sort(function (a, b) { return b.s - a.s; });
  snap('afterTextRerank');
  picked = picked.slice(0, 6);
  res.hits = picked;
  /* rerank: ask the model which candidate page actually answers the question */
  if (!refused && picked.length > 1 && env.GEMINI_KEY) {
    try {
      var cand = picked.slice(0, 5).map(function (h, i) {
        return "[" + i + "] " + titleOf(h.book) + " ص " + h.p + ": " + String(h.t || "").replace(/\s+/g, " ").slice(0, 500);
      }).join("\n\n");
      var pick = await gemini(env, "انت بتختار الصفحة اللي فيها إجابة السؤال من كتاب الوزارة. رد برقم واحد بس من الأرقام بين الأقواس، ومفيش أي كلام تاني. لو مفيش صفحة فيها الإجابة رد بـ -1.", "السؤال: " + q + "\n\nالصفحات:\n" + cand, 1300, 0);
      var m = (pick || "").match(/-?\d+/);
      if (m) {
        var idx = parseInt(m[0], 10);
        if (idx >= 0 && idx < picked.length && idx !== 0) {
          var chosen = picked[idx];
          picked.splice(idx, 1);
          picked.unshift(chosen);
          res.hits = picked;
        }
      }
    } catch (e) { }
  }
  snap('afterModelRerank');
  /* a page from another subject is not an answer: an Arabic question opened in an Italian
     literature book was being answered from a citizenship book. Same subject or nothing. */
  if (bookId) {
    var subj0 = subjKey(bookId);
    var sameSubj = picked.filter(function (h) { return subjKey(h.book) === subj0; });
    if (sameSubj.length) picked = sameSubj;
    else picked = [];
  }
  /* drop index / exercise pages entirely when better candidates exist */
  var junkRe = /^(فهرس|محتويات الكتاب|المحتويات|الفهرس|تمارين|أسئلة الفصل|تقويم|تقييم|اختبار|اجابات|الإجابات|اختبر|أجب)/;
  var clean = picked.filter(function (h) { return !junkRe.test(String(h.t || "").slice(0, 40)); });
  if (clean.length) picked = clean;
  /* lesson: aggregate retrieval score per lesson of the top book, pick the strongest lesson */
  var lesson = null;
  if (picked.length) {
    var allL = await lessonsOf(env, picked[0].book);
    if (allL.length) {
      var agg = {}, tot = 0;
      for (var hi = 0; hi < picked.length; hi++) {
        var h = picked[hi];
        if (h.book !== picked[0].book) continue;
        tot += h.s;
        for (var li = 0; li < allL.length; li++) {
          if (h.p >= allL[li].from && h.p <= allL[li].to) { agg[li] = (agg[li] || 0) + h.s; break; }
        }
      }
      /* the lesson must hold the strongest page. Page 52 scored 437 for «تشابه المضلعات» and
         the lesson «تشابه المثلثات» still won on title overlap, then anchored pages 59/61 to
         1e6 and buried the page that actually answered the question. */
      var topH = picked[0];
      for (var ti = 1; ti < picked.length; ti++) if ((picked[ti].s || 0) > (topH.s || 0)) topH = picked[ti];
      var topLessonIdx = -1;
      for (var tl2 = 0; tl2 < allL.length; tl2++) {
        if (topH.book === picked[0].book && topH.p >= allL[tl2].from && topH.p <= allL[tl2].to) { topLessonIdx = tl2; break; }
      }
      /* rank lessons by retrieval share x question-title overlap */
      var qt = tokens(q);
      var bestI = -1, bestS = 0, bestShare = 0;
      for (var k in agg) {
        if (topLessonIdx >= 0 && parseInt(k, 10) !== topLessonIdx) continue;
        var share = tot > 0 ? agg[k] / tot : 0;
        var lt = tokens(allL[k].title || ""), ov = 0;
        for (var qi = 0; qi < qt.length; qi++) if (lt.indexOf(qt[qi]) >= 0) ov++;
        var tmatch = qt.length ? ov / Math.min(qt.length, 5) : 0;
        var sc2 = share * (1 + 0.8 * tmatch);
        if (sc2 > bestS) { bestS = sc2; bestI = parseInt(k, 10); bestShare = share; }
      }
      if (body.dbg) TRACE.push('lessons: topH=' + topH.p + ' topLessonIdx=' + topLessonIdx + ' ranges=' + allL.map(function (l) { return l.from + '-' + l.to; }).join(',') + ' bestI=' + bestI);
      if (bestI >= 0 && tot > 0 && bestShare >= 0.34) {
        lesson = { title: allL[bestI].title, from: allL[bestI].from, to: allL[bestI].to, score: Math.round(bestShare * 100) / 100 };
        /* cite a page inside the chosen lesson, not a page from another lesson */
        var inLesson = null;
        for (var pj = 0; pj < picked.length; pj++) {
          if (picked[pj].book === picked[0].book && picked[pj].p >= lesson.from && picked[pj].p <= lesson.to) { inLesson = picked[pj]; break; }
        }
        if (inLesson && picked[0] !== inLesson) {
          picked = [inLesson].concat(picked.filter(function (x) { return x !== inLesson; }));
        }
        /* make sure the lesson's opening page is in the context */
        var have = false;
        for (var pi = 0; pi < picked.length; pi++) if (picked[pi].book === picked[0].book && picked[pi].p >= lesson.from && picked[pi].p <= lesson.to) have = true;
        if (!have) {
          try {
            var lp = await pagesText(env, [{ book: picked[0].book, p: lesson.from }]);
            var lt2 = lp[picked[0].book + ":" + lesson.from];
            if (lt2) picked.push({ book: picked[0].book, p: lesson.from, s: picked[0].s * 0.9, cov: picked[0].cov || 0, t: lt2 });
          } catch (e) { }
        }
      }
    }
    if (!lesson) { var tm = await lessonFor(env, picked[0].book, q); if (tm && tm.score >= 0.75) lesson = tm; }
  }
  if (lesson && !lesson.anchored && picked[0]) {
    try {
      var lt = await pagesText(env, [{ book: picked[0].book, p: lesson.from }]);
      var ltext = lt[picked[0].book + ":" + lesson.from];
      if (ltext) picked.push({ book: picked[0].book, p: lesson.from, s: picked[0].s * 0.9, cov: picked[0].cov || 0, t: ltext });
    } catch (e) { }
  }
  /* a lesson title that carries the question's own words wins outright */
  if (bookId) {
    try {
      var LMap0 = await lessonsAuto(env, bookId);
      if (LMap0 && LMap0.length) LMap0 = LMap0.filter(function (l) { return !l.blk; });  /* page-block fallbacks must never force a range */
      var qc = tokens(q).filter(function (t) { return t.length > 3 && !STOP[t]; });
      if (LMap0 && LMap0.length && qc.length) {
        var bestL = null, bestOv = 0;
        LMap0.forEach(function (l) {
          var lt = tokens(l.title || '');
          var ov = qc.filter(function (t) { return lt.indexOf(t) >= 0; }).length;
          if (ov > bestOv) { bestOv = ov; bestL = l; }
        });
        if (!bestL || bestOv < 2) { var fz = fuzzyLesson(LMap0, q); if (fz) { bestL = fz.lesson; bestOv = 99; } }
        /* one rare word that names exactly one lesson in this book is enough (OCR glues words together) */
        if (bestL && bestOv < 2) {
          var ltU = tokens(bestL.title || '');
          var uniq = qc.filter(function (t) {
            if (t.length < 4 || ltU.indexOf(t) < 0) return false;
            var n = 0;
            for (var i = 0; i < LMap0.length; i++) { if (tokens(LMap0[i].title || '').indexOf(t) >= 0) { n++; if (n > 1) return false; } }
            return n === 1;
          });
          if (uniq.length) bestOv = 2;
        }
        /* a title match must not override the pages that actually scored: «تشابه» appears in
           both «تشابه المضلعات» and «تشابه المثلثات», and the title tie was burying page 52,
           which scored 437, under pages 59/61 anchored to 1e6 */
        if (bestL) {
          var topS0 = 0, inS = 0;
          picked.forEach(function (h) { if (h.book !== bookId) return; if ((h.s || 0) > topS0) topS0 = h.s || 0; if (h.p >= bestL.from && h.p <= bestL.to && (h.s || 0) > inS) inS = h.s || 0; });
          if (topS0 > 0 && inS < topS0 * 0.5) { bestL = null; bestOv = 0; }
        }
        if (bestL && (bestOv >= 2 && bestOv / Math.min(qc.length, 5) >= 0.6 || bestOv === 99)) {
          lesson = { title: bestL.title, from: bestL.from, to: bestL.to, score: 1 };
          var ltx4 = await pagesText(env, [{ book: bookId, p: bestL.from }, { book: bookId, p: Math.min(bestL.to, bestL.from + 2) }]);
          Object.keys(ltx4).forEach(function (k) {
            var pn = parseInt(k.split(':')[1], 10);
            if (ltx4[k] && !picked.some(function (h) { return h.book === bookId && h.p === pn; })) {
              picked.push({ book: bookId, p: pn, s: 1e6, cov: 1, t: ltx4[k] });
            }
          });
          if (!SIB_ONLY) picked.forEach(function (h) { if (h.book === bookId && h.p >= bestL.from && h.p <= bestL.to) h.s = Math.max(h.s || 0, 1e6); });
          picked.sort(function (a, b) { return b.s - a.s; });
          refused = false;
        }
      }
    } catch (e) {}
  }
  /* «اشرح الدرس الثامن» — resolve the ordinal through the book's own lesson map */
  var ord = lessonOrdinal(q);
  if (ord && bookId) {
    var LMap = await lessonsAuto(env, bookId);
    if (LMap && LMap[ord - 1]) {
      var lm = LMap[ord - 1];
      lesson = { title: lm.title, from: lm.from, to: lm.to, score: 1, anchor: 'map' };
      try {
        var ltx3 = await pagesText(env, [{ book: bookId, p: lm.from }, { book: bookId, p: Math.min(lm.to, lm.from + 2) }]);
        Object.keys(ltx3).forEach(function (k) {
          var pn = parseInt(k.split(':')[1], 10);
          if (ltx3[k] && !picked.some(function (h) { return h.book === bookId && h.p === pn; })) {
            picked.push({ book: bookId, p: pn, s: 1e6, cov: 1, t: ltx3[k] });
          }
        });
        /* a page already in the list that belongs to this lesson must lead, or the citation stays on an older page */
        if (!SIB_ONLY) picked.forEach(function (h) { if (h.book === bookId && h.p >= lm.from && h.p <= lm.to) h.s = Math.max(h.s || 0, 1e6); });
        picked.sort(function (a, b) { return b.s - a.s; });
      } catch (e) {}
      refused = false;
    }
  }
  /* a confidently matched lesson means the question IS in the curriculum: don't refuse it */
  if (refused && lesson && lesson.score >= 0.6 && res.coverage >= 0.4 && picked.length && (!bookId || picked[0].book === bookId)) {
    refused = false;
    try {
      var lps = [];
      for (var lp = lesson.from; lp <= Math.min(lesson.to, lesson.from + 3); lp++) lps.push({ book: picked[0].book, p: lp });
      var ltx = await pagesText(env, lps);
      Object.keys(ltx).forEach(function (k) {
        if (!ltx[k]) return;
        var pn = parseInt(k.split(":")[1], 10);
        if (!picked.some(function (h) { return h.p === pn; })) picked.push({ book: picked[0].book, p: pn, s: picked[0].s * 0.8, cov: 0, t: ltx[k] });
      });
    } catch (e) { }
  }
  /* when the lesson is known and we already hold pages inside it, pages from other lessons must not lead */
  if (lesson && lesson.from && lesson.anchor === 'map' && picked.length) {
    var inL = picked.filter(function (h) { return h.book === bookId && h.p >= lesson.from && h.p <= lesson.to; });
    if (inL.length) {
      if (!SIB_ONLY) picked.forEach(function (h) { if (h.book === bookId && (h.p < lesson.from || h.p > lesson.to)) h.s = Math.min(h.s || 0, 1); });
      picked.sort(function (a, b) { return (b.s || 0) - (a.s || 0); });
    }
  }
  /* GENERATION FIRST (20 Dec): if the subject filter emptied the candidate list, keep the top
     hits anyway — they are the pages the refusal message already shows the student. Fetch their
     text, let the model answer from them, and let the page check decide whether it stands. */
  if (!picked.length && res.hits && res.hits.length) {
    picked = res.hits.slice(0, 3).map(function (h) { return { book: h.book, p: h.p, s: h.s, cov: h.cov }; });
    try {
      var _ft0 = await pagesText(env, picked);
      picked.forEach(function (h) { var k = h.book + ":" + h.p; if (_ft0[k] && !texts[k]) texts[k] = _ft0[k]; });
    } catch (e) {}
  }
  var ctx = picked.map(function (h) {
    var t = h.t || texts[h.book + ":" + h.p];
    return t ? "[كتاب: " + titleOf(h.book) + " — صفحة " + h.p + "]\n" + t : "";
  }).filter(Boolean).join("\n\n---\n\n");
  var answer, EXCERPT = null, DBG_RAW = null, DBG_QC = null, NEGDROPPED = false;
  var NEGCLAIM = /(مش موجود|مش موجوده|غير موجود|مش لاقي|مش متغطي|مش موجود في الصفحات|لا يوجد في الصفحات|لم تظهر|لا تظهر|لم يذكر|لا توجد معلومات|لم يتضمن|لم ترد)/;
  if ((refused && !ctx) || !ctx || isTocAsk(q)) {
    /* TOC-ROUTE: an explicit index question is answered with the index even when pages were found */
    var hint = await bookHint(env, bookId, q, picked, texts);
    var looksInBook = !!(res.coverage >= 0.5 && picked.length);
    var wantsToc = isTocAsk(q);
    if (hint && hint.text && hint.kind === 'lessonmap' && wantsToc) {
      /* TOC-ASK-ONLY: the student asked for the book's index, so the index is the answer */
      refused = false;
      answer = hint.text;
      if (hint.picked && hint.picked.length) picked = hint.picked;
    } else if (hint && hint.text && hint.kind === 'lessonmap') {
      /* TOC-BLOCK: he asked about a topic, not the index. Never answer a topic question with
         a table of contents: keep the honest refusal and put the lesson list BELOW it, apart. */
      refused = true;
      answer = refusalText(bookId, q);
      picked = [];
      try { var PTR0 = await crossPointer(env, bookId, q); if (PTR0) answer = answer + "\n\n" + PTR0; } catch (e) {}
      answer = answer + "\n\n— — —\n" + hint.text;
    } else if (looksInBook && hint && hint.text) {
      refused = false;
      answer = hint.text;
      if (hint.picked && hint.picked.length) picked = hint.picked;
    } else {
      /* an honest refusal must not carry a page it does not believe: the student would read
         a page that never mentions his topic as if it were the answer */
      refused = true;
      answer = refusalText(bookId, q);
      picked = [];
      try { var PTR = await crossPointer(env, bookId, q); if (PTR) answer = answer + "\n\n" + PTR; } catch (e) {}
    }
  } else {
    var histTxt = HIST.length ? "المحادثة اللي فاتت:\n" + HIST.map(function (m) { return (m.role === 'user' ? "الطالب: " : "أنا: ") + String(m.content).slice(0, 400); }).join("\n") + "\n\n" : "";
    var allowedPages = picked.slice(0, 3).map(function (h) { return h.p; });
    /* the passage is the default answer; prose costs a model call, so it is asked for */
    var WANT_EXPLAIN = body.explain !== false;   /* on by default: the app sends false and the quote-only path misled students */
    LAST_PROVIDER = ""; LAST_GROUNDED = false; LAST_QUOTE = "";   /* per-request, not per-isolate */
    answer = WANT_EXPLAIN ? await askAI(env, SYS, "المقتطفات من كتب الوزارة الرسمية:\n\n" + ctx + "\n\n---\n\n" + histTxt + "سؤال الطالب: " + q) : "";
    var qc = answer ? splitQuote(answer, ctx, q) : { ok: false };
    LAST_QUOTE = qc.ok ? (qc.quote || "") : "";
    LAST_GROUNDED = !!qc.ok;
    if (answer && !qc.ok) {
      /* the model explained but did not copy a sentence: ask once more, only for the quote.
         One retry is cheap and it is the difference between "no explanation" and a good one. */
      try {
        var ans2 = await askAI(env, SYS, "المقتطفات من كتب الوزارة الرسمية:\n\n" + ctx + "\n\n---\n\nانسخ **جملة واحدة فقط** من المقتطفات حرفيًا زي ما هي بين علامتي «» في أول سطر، وبعدها اشرح سؤالي في سطرين.\n\nسؤال الطالب: " + q);
        if (ans2) { var qc2 = splitQuote(ans2, ctx, q); if (qc2.ok) { answer = ans2; qc = qc2; } }
      } catch (e) { }
    }
    if (body.dbg) { DBG_RAW = String(answer || "").slice(0, 900); DBG_QC = { ok: !!qc.ok, cov: qc.cov, quote: qc.quote }; }
    /* An answer that says «this is not in the pages I have» and then explains anyway is the
       worst kind: the student cannot tell which half to trust, and the half he keeps is the
       one that was never checked against his book. Drop the prose and let the passage speak. */
    if (answer && NEGCLAIM.test(answer) && answer.length > 200) { answer = ""; NEGDROPPED = true; }
    if (answer) { var BC = badBookCite(answer, picked, bookId); if (BC) { answer = ""; NEGDROPPED = true; DBG_QC = { ok: false, why: "book-cite:" + BC }; } }
    if (answer && !qc.ok) { answer = ""; }        /* could not quote its source: do not explain */
    else if (answer) { answer = qc.body; }
    answer = stripBadCites(answer, allowedPages);
    if (!answer) {
      if (lesson) {
        try {
          var need = [];
          for (var lp2 = lesson.from; lp2 <= Math.min(lesson.to, lesson.from + 2); lp2++) {
            if (!picked.some(function (h) { return h.p === lp2 && h.book === picked[0].book; })) need.push({ book: picked[0].book, p: lp2 });
          }
          if (need.length) {
            var ltx2 = await pagesText(env, need);
            need.forEach(function (x) {
              var tx = ltx2[x.book + ":" + x.p];
              if (tx) { texts[x.book + ":" + x.p] = tx; picked.push({ book: x.book, p: x.p, s: 0, cov: 0, t: tx }); }
            });
          }
        } catch (e) { }
      }
      /* lesson-map coverage fallback removed 2026-12-20: deployed, moved the measure by 0. */
      var ex = extractive(q, picked, texts, lesson);
      var top0 = picked[0];
      /* NEVER present OCR noise as an answer: a page fragment must read like a quote and pass a
         readability gate, otherwise say plainly that the explanation is unavailable. */
      var relevantTo = function (qq, t) {
        var qt = tokens(qq);
        if (!qt.length) return false;
        var nt = norm(t);
        for (var pi = 0; pi + 1 < qt.length; pi++) {
          var re = new RegExp(qt[pi] + "\\s+(?:\\S+\\s+){0,2}" + qt[pi + 1]);
          if (re.test(nt)) return true;
        }
        if (qt.length === 1) return nt.indexOf(qt[0]) >= 0;
        return qt.every(function (w) { return nt.indexOf(w) >= 0; });
      };
      var readable = function (t) {
        var words = String(t).split(/\s+/).filter(Boolean);
        if (words.length < 6) return false;
        var ar = (String(t).match(/[\u0600-\u06FF]/g) || []).length;
        var noisy = (String(t).match(/[A-Za-z0-9<>|\/\\{}\[\]©*#@^_~]/g) || []).length;
        return ar / (String(t).replace(/\s/g, '').length || 1) > 0.72 && noisy < ar * 0.12;
      };
      if (ex && top0 && readable(ex) && !garbled(ex) && relevantTo(q, ex) && !(await pageClassIsBad(env, top0.book, top0.p, q))) {
        var exBody = String(ex).trim();
        EXCERPT = { text: exBody, book: top0.book, title: titleOf(top0.book), page: top0.p };
        answer = (LAST_QUOTE === "" && LAST_GROUNDED === false && answer === "" && LAST_PROVIDER
          ? "مش هقدر أشرح قبل ما أتأكد إن كلامي موجود في الصفحة نفسها. دي **الفقرة من الكتاب** زي ما هي:\n\n"
          : "مش هقدر أشرح دلوقتي. دي **فقرة من الكتاب نفسه** زي ما هي:\n\n")
          + "> «" + titleOf(top0.book) + "» — ص " + top0.p + ":\n> " + exBody + "\n\n"
          + "جرّب تسأل تاني بعد شوية وهشرحلك بأسلوبي، أو افتح الدرس من «المذاكرة».";
      } else if (top0) {
        /* the top page's text may not be in hand yet (picked hits carry ids, not text). Fetch it
           ONCE here, only on this path, so the fast path keeps its latency. */
        /* prefer an explanatory page over an exercise page: quoting «اختر الإجابة» or a true/false
           list as "the closest paragraph" reads like an answer and teaches nothing. */
        var isExercise = function (t) {
          var s2 = String(t || "");
          var marks = (s2.match(/\(\s*\)|اختر|ضع علامة|صح أم خطأ|أكمل|صل بين|تقييم|تمارين|هل تتفق|استخرج|ما نوع|لماذا تكتب/g) || []).length;
          var qs = (s2.match(/[؟?]/g) || []).length;
          var numbered = (s2.match(/(^|\s)[0-9٠-٩]+\s*[-–)]/g) || []).length;
          return marks >= 2 || qs >= 4 || numbered >= 3;
        };
        var cands = [top0].concat((picked || []).slice(1, 3));
        var t0 = "", pg0 = top0;
        /* EVERY candidate must pass all three gates: readable+not garbled, relevant to the
           question, and not an exercise/index/review page. A candidate that fails is SKIPPED,
           not kept as a fallback — keeping it was quoting exercise pages to students
           (2026-12-20: Science prim5 p28 تمارين, ICT Sec1 p48 صور/فارغة). If none passes,
           the honest refusal below is the answer. */
        for (var ci = 0; ci < cands.length; ci++) {
          var c = cands[ci]; if (!c) continue;
          var tc = c.t || (texts || {})[c.book + ":" + c.p] || "";
          if (!tc) { try { var ftc = await pagesText(env, [c]); tc = ftc[c.book + ":" + c.p] || ""; } catch (e) {} }
          if (!tc || !readable(String(tc)) || garbled(tc) || !relevantTo(q, tc)) continue;
          if (await pageClassIsBad(env, c.book, c.p, q)) continue;
          t0 = tc; pg0 = c; break;
        }
        if (!readable(String(t0))) {
          answer = (LAST_PROVIDER
            ? "مش هقدر أشرح قبل ما أتأكد إن كلامي موجود في الصفحة نفسها، ومش لاقي في الصفحات اللي عندي فقرة واضحة أعرضها عليك. جرّب تسأل بطريقة تانية."
            : "مش هقدر أشرح دلوقتي، ومش لاقي في الصفحات اللي عندي فقرة واضحة أعرضها عليك. جرّب تسأل بطريقة تانية.");
        } else {
        /* NEVER a dead end when a page was found: the student gets the book's own paragraph
           with its page number. No AI call, so it is as fast as the extractive path. */
        var raw0 = String(t0).replace(/\s+/g, " ").trim();
        var cut0 = raw0.slice(0, 420).replace(/\s+\S*$/, "");
        /* The excerpt itself must pass the garble check, not just the page it came from:
           a clean page can OPEN with a broken, fully-vowelled stretch (Islamic prep2 p2). */
        if (garbled(cut0)) {
          answer = (LAST_PROVIDER
            ? "مش هقدر أشرح قبل ما أتأكد إن كلامي موجود في الصفحة نفسها، والصفحة اللي لقيتها مش واضحة أقراها لك."
            : "مش هقدر أشرح دلوقتي، والصفحة اللي لقيتها مش واضحة أقراها لك. جرّب تسأل بطريقة تانية.");
          EXCERPT = null;
        } else {
        EXCERPT = { text: cut0, book: pg0.book, title: titleOf(pg0.book), page: pg0.p };
        answer = "مش هقدر أشرح بأسلوبي دلوقتي، لكن دي أقرب فقرة من الكتاب لسؤالك:\n\n"
          + "> «" + titleOf(pg0.book) + "» — ص " + pg0.p + ":\n> " + cut0 + "\n\n"
          + "لو مش ده اللي تقصده، قولّي اسم الدرس وأنا أشرحه من صفحاته.";
        }
        }
      } else {
        answer = (LAST_PROVIDER
          ? "مش هقدر أشرح قبل ما أتأكد إن كلامي موجود في الصفحة نفسها، ومش لاقي في الصفحات اللي عندي فقرة واضحة أعرضها عليك. جرّب تسأل بطريقة تانية."
          : "مش هقدر أشرح دلوقتي، ومش لاقي في الصفحات اللي عندي فقرة واضحة أعرضها عليك. جرّب تسأل بطريقة تانية.");
      }
    }
    if (lesson) {
      var ltitle = cleanLesson(lesson.title);
      answer = answer + "\n\n(الدرس: " + ltitle + " — ص " + lesson.from + "–" + lesson.to + ")";
    }
    var srcLine = picked.slice(0, 2).map(function (h) {
      var g1 = gradeOf(h.book);
      return titleOf(h.book) + (GRADE_AR[g1] ? " — " + GRADE_AR[g1] : "") + "، ص " + h.p;
    }).join(" · ");
    var top = picked[0], second = picked[1];
    if (top && second && top.s < second.s * 2 && picked.length > 1) {
      var near = picked.slice(0, 3).map(function (h) { return titleOf(h.book) + " ص " + h.p; }).join(" · ");
      answer = answer + "\n\n(أقرب صفحات: " + near + ")";
    } else if (srcLine && !lesson && !/ص\s*[0-9٠-٩]/.test(answer)) {
      answer = answer + "\n\n(المصدر: " + srcLine + ")";
    }
  }
  /* the cited page must carry the question's main word */
  if (!refused && answer && picked && picked.length) {
    try {
      var _qt2 = tokens(q).filter(function (t) { return t.length > 4; }).sort(function (a, b) { return b.length - a.length; })[0];
      /* the page must belong to the book the student OPENED: a religion question must never be
         answered from the other religion's book (20 Dec: «الصلاة» answered from التربية الدينية المسيحية). */
      var _same = picked.filter(function (h) { return !bookId || h.book === bookId; });
      var _pg = (EXCERPT && EXCERPT.page && (!bookId || EXCERPT.book === bookId)) ? { book: EXCERPT.book, p: EXCERPT.page } : (_same[0] || picked[0]);
      if (_qt2 && _pg && _pg.p) {
        var _k = _pg.book + ":" + _pg.p;
        var _tx = (texts && texts[_k]) || "";
        if (!_tx) { try { var _f = await pagesText(env, [_pg]); _tx = _f[_k] || ""; } catch (e) {} }
        if (_pg && bookId && _pg.book !== bookId) {
        answer = "الإجابة اللي عندي جاية من كتاب تاني مش الكتاب اللي فاتحه، ومش هعرضها عليك. جرّب تسأل باسم الدرس في الكتاب ده.";
        refused = true;
        EXCERPT = null;
      } else if (_tx && !pageHasTerm(_tx, _qt2)) {
          answer = "مش لاقي كلمة «" + _qt2 + "» في الصفحة اللي بتتكلم عن الموضوع، ومش هجاوب من غير ما ألاقيها. جرّب تسأل باسم الدرس.";
          refused = true;
        }
      }
    } catch (e) {}
  }
  if (!refused && LAST_PROVIDER && answer) {
    await cachePut(env, ck, { answer: answer, via: LAST_PROVIDER, coverage: res.coverage, source: picked.slice(0, 3).map(function (h) { return { book: h.book, title: titleOf(h.book), page: h.p }; }), lesson: lesson ? { title: cleanLesson(lesson.title), from: lesson.from, to: lesson.to } : null });
  }
  if (!LAST_PROVIDER && !refused) await pendingAdd(env, body, "all-providers-down");
  return json({
    answer: answer,
    refused: refused,
    coverage: Math.round(res.coverage * 100) / 100,
    score: Math.round((res.score || 0) * 10) / 10,
    source: picked.slice().sort(function (a, b) {
      var ab = (b.book === bookId ? 1 : 0) - (a.book === bookId ? 1 : 0);
      if (ab) return ab;
      return (b.s || 0) - (a.s || 0);
    }).filter(function (h, i, a) { return i === a.findIndex(function (x) { return x.book === h.book && x.p === h.p; }); }).slice(0, 3).map(function (h) { return { book: h.book, title: titleOf(h.book), page: h.p, score: Math.round(h.s * 10) / 10, cov: Math.round(h.cov * 100) / 100 }; }),
    lesson: lesson ? { title: cleanLesson(lesson.title), from: lesson.from, to: lesson.to, score: Math.round(lesson.score * 100) / 100 } : null,
    dbgRaw: body.dbg ? DBG_RAW : undefined,
    dbgQuote: body.dbg ? DBG_QC : undefined,
    negDropped: NEGDROPPED || undefined,
    via: LAST_PROVIDER || null,
    grounded: !!LAST_GROUNDED,
    quote: LAST_QUOTE || null,
    canExplain: true,
    busy: LAST_PROVIDER ? false : true,
    excerpt: EXCERPT || undefined,
    trace: body.dbg ? TRACE : undefined,
    hits: body.dbg ? picked.slice(0, 8).map(function (h) { return { book: h.book, p: h.p, s: Math.round(h.s * 10) / 10 }; }) : undefined,
    index_groups: ixs.map(function (x) { return x.f + ":" + x.g; }),
    ms: { total: Date.now() - t0, load: tLoad },
  });
}


/* Never answer «مش في المنهج» for a book that exists: offer its lessons or its opening pages. */
/* PAGE CLASS: a page classified offline as تمارين/فهرس/مراجعة is not an answer to a topic
   question. Stored once as xpageclass = {book:{page:class}} so no regex runs per request. */
var PAGECLASS = null;
async function pageClassOf(env, book, page) {
  try {
    if (PAGECLASS === null) { var raw = await env.NEXORA_KV.get("xpageclass"); PAGECLASS = raw ? JSON.parse(raw) : {}; }
    var m = PAGECLASS[book];
    return m ? (m[String(page)] || "") : "";
  } catch (e) { return ""; }
}
async function pageClassIsBad(env, book, page, q) {
  var c = await pageClassOf(env, book, page);
  return (c === "تمارين" || c === "فهرس" || c === "مراجعة") && !isExerciseAsk(q);
}
function isExerciseAsk(q) {
  var t = " " + norm(q).replace(/\s+/g, " ") + " ";
  var W = ["تمرين", "تمارين", "اسئله", "أسئلة", "اختبر", "امتحان", "حل الاسئله", "حل الأسئلة", "نشاط"];
  for (var i = 0; i < W.length; i++) if (t.indexOf(norm(W[i])) >= 0) return true;
  return false;
}
/* GARBLED: text with a lot of characters that are neither Arabic letters nor normal punctuation
   is a broken PDF extraction («اÚط ا ستقيم»). Never quote that to a student. */
function garbled(t) {
  var s2 = String(t || "");
  if (!s2) return true;
  var dia = (s2.match(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g) || []).length;
  var ar = (s2.match(/[\u0621-\u064A\u0660-\u0669\u066A-\u066D]/g) || []).length;
  /* heavy vowel marks = a broken extraction that kept every haraka (Islamic prep2 p2). */
  if (ar > 40 && dia / (ar + 1) > 0.25) return true;
  var ok = ar + (s2.match(/[\s\.,:;!?؟،«»\-()0-9٠-٩]/g) || []).length;
  if ((ok / (s2.length || 1)) < 0.93) return true;
  /* broken extraction splits words: «ا ستقيم», «اÚط». Clean Arabic prose stays under ~0.12. */
  var ws = s2.split(/\s+/).filter(Boolean);
  var shortW = ws.filter(function (w) { return w.length <= 2; }).length;
  return (shortW / (ws.length || 1)) > 0.18;
}
async function bookHint(env, bookId, q, picked, texts) {
  try {
    if (!bookId) return null;
    var title = titleOf(bookId);
    var L = await lessonsOf(env, bookId);
    if (L && L.length) {
      var list = L.slice(0, 10).map(function (l) {
        return "• " + cleanLesson(l.title) + " (ص " + l.from + "–" + l.to + ")";
      }).join("\n");
      return { text: "الكتاب ده «" + title + "» ودروسه:\n" + list + "\n\nقولّي اسم الدرس أو رقمه وأنا أشرحه من صفحاته.", picked: [], kind: 'lessonmap' };
    }
    var tx = {};
    var cand = (picked || []).filter(function (h) { return h.book === bookId && (h.t || (texts || {})[h.book + ":" + h.p]); });
    cand.forEach(function (h) { tx[h.book + ":" + h.p] = h.t || texts[h.book + ":" + h.p]; });
    if (!cand.length) {
      var pgs = [];
      for (var p = 2; p <= 9; p++) pgs.push({ book: bookId, p: p });
      tx = await pagesText(env, pgs);
      Object.keys(tx).forEach(function (k) {
        var t = tx[k];
        if (t && t.length > 200) cand.push({ book: bookId, p: parseInt(k.split(":")[1], 10), s: 1, cov: 0, t: t });
      });
      cand.sort(function (a, b) { return a.p - b.p; });
    }
    if (!cand.length) return null;
    var ex = extractive(q, cand, tx, null);
    if (!ex) {
      var first = cand[0];
      var body = String(first.t).replace(/\s+/g, " ").slice(0, 400).replace(/\s+\S*$/, "") + "…";
      /* a broken extraction is never shown to a student, on this path either. */
      if (garbled(body)) return null;
      ex = "أقرب جزء في «" + title + "» لسؤالك (ص " + first.p + "):\n" + body + "\n\n(المصدر: " + title + " ص " + first.p + ")\n\nلو مش ده اللي تقصده، قولّي اسم الدرس وأنا أشرحه من صفحاته.";
    } else {
      if (garbled(ex)) return null;
      ex = "أقرب حاجة في الكتاب لسؤالك:\n" + ex;
    }
    return { text: ex, picked: cand.slice(0, 3) };
  } catch (e) { return null; }
}


/* Lesson map for a book: hand-verified KV ranges first, else the book's own page headings. */
var LESSONS_ALL = null;
async function lessonsAll(env) {
  if (LESSONS_ALL) return LESSONS_ALL;
  try {
    var raw = await env.NEXORA_KV.get("lessons_all");
    LESSONS_ALL = raw ? (JSON.parse(raw) || {}) : {};
  } catch (e) { LESSONS_ALL = {}; }
  return LESSONS_ALL;
}
async function lessonsAuto(env, bookId) {
  /* lessons_all is the authoritative map: it is built and validated for every book.
     The per-book key is only a fallback for a book that is missing there. */
  try {
    var ALL = await lessonsAll(env);
    if (ALL && ALL[bookId] && ALL[bookId].length) return ALL[bookId];
  } catch (e) {}
  var L = await lessonsOf(env, bookId);
  if (L && L.length) return L;
  try {
    var ix = await getIdx(env, famOf(bookId), gradeOf(bookId));
    if (!ix) return [];
    var bi = ix.books.indexOf(bookId);
    if (bi < 0) return [];
    var seen = {}, rows = [];
    ix.docs.forEach(function (d) {
      if (d[0] !== bi) return;
      var h = String(d[3] || "").replace(/\s+/g, " ").trim();
      if (!h || h.length < 4) return;
      if (!/^(الدرس|الوحدة|الفصل|Unit\s*\d|Lesson\s*\d|Chapter\s*\d|Module\s*\d)/i.test(h)) return;
      var key = h.slice(0, 60);
      if (seen[key]) { seen[key].to = Math.max(seen[key].to, d[1]); return; }
      seen[key] = { title: h.slice(0, 80), from: d[1], to: d[1] };
      rows.push(seen[key]);
    });
    rows.sort(function (a, b) { return a.from - b.from; });
    /* keep only plausible lesson starts: ranges must not overlap wildly */
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      if (i && rows[i].from <= out[out.length - 1].to) { out[out.length - 1].to = Math.max(out[out.length - 1].to, rows[i].to); continue; }
      out.push(rows[i]);
    }
    return out.slice(0, 40);
  } catch (e) { return []; }
}


/* Written lesson content built only from the book's own pages (no AI needed). */
function sentSplit(t) {
  return String(t || '').replace(/\s+/g, ' ').split(/(?<=[.!؟?])\s+|\s+[•\-–]\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 24; });
}
function tidy(t, max) {
  var s = String(t || '').replace(/\s+/g, ' ').trim();
  if (max && s.length > max) s = s.slice(0, max).replace(/\s+\S*$/, '') + '…';
  return s;
}
var BOOKC = Object.create(null);
async function bookPages(env, bookId) {
  if (BOOKC[bookId]) return BOOKC[bookId];
  try {
    var raw = await env.NEXORA_KV.get("book:" + bookId);
    if (!raw) raw = await env.NEXORA_KV.get("book:" + bookId);   /* one retry: a dropped KV read must not read as "no book" */
    if (!raw) return null;
    var chunks = JSON.parse(raw);
    chunks.sort(function (a, b) { return a.p - b.p; });
    BOOKC[bookId] = chunks;
    return chunks;
  } catch (e) { return null; }
}
function tfidfKeywords(pages, from, to, n) {
  if (!pages || !pages.length) return [];
  var df = {}, N = pages.length;
  var JUNK = { aligned: 1, left: 1, right: 1, begin: 1, array: 1, frac: 1, sqrt: 1, text: 1, cdot: 1, times: 1, div: 1, quad: 1, hline: 1, tabular: 1, mathbf: 1, mathrm: 1, underline: 1, overline: 1 };
  var tok = function (t) { return tokens(t).filter(function (w) { return w.length > 3 && !STOP[w] && !JUNK[w]; }); };
  pages.forEach(function (p) {
    var seen = {};
    tok(p.t || '').forEach(function (w) { if (!seen[w]) { seen[w] = 1; df[w] = (df[w] || 0) + 1; } });
  });
  var tf = {};
  pages.forEach(function (p) {
    if (p.p < from || p.p > to) return;
    tok(p.t || '').forEach(function (w) { tf[w] = (tf[w] || 0) + 1; });
  });
  var scored = Object.keys(tf).map(function (w) {
    var idf = Math.log(1 + N / (1 + (df[w] || 1)));
    return { w: w, s: (1 + Math.log(tf[w])) * idf };
  }).sort(function (a, b) { return b.s - a.s; });
  return scored.slice(0, n || 5).map(function (x) { return x.w; });
}
function cleanPage(t) {
  var lines = String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(function (x) {
    if (!x) return false;
    var letters = (x.match(/[\u0600-\u06FFA-Za-z]/g) || []).length;
    return letters >= 3;
  });
  var out = lines.join(' ');
  out = out.replace(/\s+/g, ' ').replace(/(\s*[-–•]\s*){2,}/g, ' - ').trim();
  return out;
}
function paragraphsOf(t) {
  var sents = String(t || '').split(/(?<=[.!؟?])\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 30; });
  var out = [], cur = '';
  sents.forEach(function (s) {
    if ((cur + ' ' + s).length > 420) { if (cur) out.push(cur); cur = s; }
    else cur = cur ? cur + ' ' + s : s;
  });
  if (cur) out.push(cur);
  return out;
}
async function lessonContent(env, bookId, from, to) {
  var pages = await bookPages(env, bookId);
  if (!pages || !pages.length) return { ok: false, error: "no book text", book: bookId, from: from, to: to };
  var inRange = pages.filter(function (p) { return p.p >= from && p.p <= to; });
  var src = inRange.length ? inRange : pages.filter(function (p) { return p.p >= from && p.p <= from + 8; });
  var totalChars = src.reduce(function (a, p) { return a + String(p.t || '').length; }, 0);
  var GOAL = /(نواتج التعلم|اهداف الدرس|أهداف الدرس|بنهايه الدرس|بنهاية الدرس|في نهاية الدرس|فى نهاية الدرس|من المتوقع ان|يجب ان يكون الطالب|learning objectives?|by the end of (the|this)|you will be able to|students will be able to)/;
  var MIST = /(خطا شائع|خطأ شائع|اخطاء شائعه|أخطاء شائعة|common mistakes?|common errors?)/;
  var DEFM = /(تعريف|تعرف بانه|تعرف بانها|يعرف بانه|يقصد به|هي عباره عن|هو عباره عن|is defined as|refers to)/;
  var QRE = /^(س\s*[\u0660-\u0669\d]|\(?[\u0660-\u0669\d]\s*[-–)]|اجب|أجب|علل|اشرح|قارن|ما هو|ما هي|اذكر|عدد|اكمل|أكمل|ضع علامه|ضع علامة|صح او خطا|صح أو خطأ|نشاط|تدريب|تقويم|answer|complete|choose|explain|why |what |how |write |match |fill )/;
  var goals = [], mistakes = [], terms = [], questions = [], defs = [], summary = [];
  src.forEach(function (pg) {
    var clean = cleanPage(pg.t);
    var sents = clean.split(/(?<=[.!؟?])\s+|\s+-\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 12; });
    var goalHit = -1;
    for (var i = 0; i < sents.length; i++) {
      var sn = sents[i], nn = norm(sn);
      if (goalHit < 0 && GOAL.test(nn) && goals.length < 6) {
        goalHit = i;
        var after = sn.replace(/^.*?(نواتج التعلم|اهداف الدرس|أهداف الدرس|بنهاية الدرس|بنهايه الدرس|في نهاية الدرس|فى نهاية الدرس|من المتوقع ان|you will be able to|students will be able to|by the end of (the|this)[^:]*)[:：]?\s*/i, '').trim();
        if (after.length > 12) goals.push({ t: tidy(after, 220), p: pg.p });
        else if (i + 1 < sents.length) goals.push({ t: tidy(sents[i + 1], 220), p: pg.p });
      }
      if (MIST.test(nn) && mistakes.length < 5) mistakes.push({ t: tidy(sn, 240), p: pg.p });
      if (DEFM.test(nn) && defs.length < 8 && sn.length < 240) defs.push({ t: tidy(sn, 220), p: pg.p });
      if (QRE.test(nn) && questions.length < 10) questions.push({ t: tidy(sn, 200), p: pg.p });
      var m = sn.match(/^([\u0600-\u06FFA-Za-z][^:：]{2,30})[:：]\s*(.{8,200})$/);
      if (m && terms.length < 12) {
        var tk = norm(m[1]);
        var BADTERM = /^(الدرس|الوحده|الفصل|س|نشاط|تدريب|تقويم|اهداف|ملاحظه|تذكر|مثال|تمرين|unit|lesson|chapter|activity|exercise|note|example)/;
        if (!BADTERM.test(tk)) terms.push({ t: tidy(m[1], 34), d: tidy(m[2], 180), p: pg.p });
      }
    }
    if (summary.length < 6) {
      for (var j = 0; j < sents.length; j++) {
        var w = sents[j].split(/\s+/).length;
        var snn = norm(sents[j]);
        var HDR = /^(الوحده|الدرس|الفصل|unit|lesson|chapter)/;
        if (w >= 6 && sents[j].length >= 60 && sents[j].length <= 300 && !QRE.test(snn) && !HDR.test(snn)) { summary.push({ t: tidy(sents[j], 240), p: pg.p }); break; }
      }
    }
  });
  var explain = [];
  src.forEach(function (pg) {
    var clean = cleanPage(pg.t);
    if (clean.length < 80) return;
    var letters = (clean.match(/[\u0600-\u06FFA-Za-z]/g) || []).length;
    var digits = (clean.match(/[0-9\u0660-\u0669]/g) || []).length;
    if (letters < clean.length * 0.45 || digits > letters) return;
    paragraphsOf(clean).slice(0, 3).forEach(function (par) { explain.push({ p: pg.p, t: tidy(par, 700) }); });
  });
  explain = explain.slice(0, 12);
  var thin = totalChars < 900;
  return {
    ok: true, book: bookId, title: titleOf(bookId), from: from, to: to,
    pages_read: src.length, chars: totalChars, thin: thin,
    note: thin ? "الدرس ده صور ورسومات أكتر من نص — الشرح المكتوب مبني على اللي اتقرا منه بس." : null,
    keywords: tfidfKeywords(pages, from, to, 5),
    goals: goals, definitions: defs, explain: explain, summary: summary,
    terms: terms, mistakes: mistakes, questions: questions
  };
}
async function runPending(env) {
  try {
    var list = await env.NEXORA_KV.list({ prefix: "pending:", limit: 20 });
    var keys = (list && list.keys) || [];
    var done = 0;
    for (var i = 0; i < keys.length && i < 10; i++) {
      var k = keys[i].name;
      var raw = await env.NEXORA_KV.get(k);
      if (!raw) continue;
      var item = null;
      try { item = JSON.parse(raw); } catch (e) { continue; }
      if (!item || !item.q) { await env.NEXORA_KV.delete(k); continue; }
      try {
        var r = await fetch("https://nexora-beta.moffr77.workers.dev/v1/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ bookId: item.bookId, q: item.q, mode: item.mode })
        });
        var j = await r.json();
        if (j && j.via && j.via !== "cache" && !j.busy) { await env.NEXORA_KV.delete(k); done++; }
      } catch (e) {}
    }
    return done;
  } catch (e) { return 0; }
}

/* ---------- pre-generated lesson explanations ----------
   The curriculum is finite and its explanations do not change, so each one is generated once,
   stored in KV, and served from there forever. That keeps the free daily quota for new questions. */
var GEN_SYS = "انت مدرّس مصري. هتكتب شرح درس من صفحات كتاب الوزارة اللي هتوصلك. بالمصري المبسط، من غير أي معلومة من بره الصفحات.";
async function genOne(env, book, from, to) {
  var pages = [];
  for (var p = from; p <= Math.min(to, from + 3); p++) pages.push({ book: book, p: p });
  var txts = await pagesText(env, pages);
  var body = Object.keys(txts).map(function (k) { return txts[k]; }).join("\n\n").slice(0, 4000);
  if (!body || body.length < 300) return null;
  var out = await askAI(env, GEN_SYS,
    "الدرس: «" + cleanLesson((await lessonsAuto(env, book)).filter(function (x) { return x.from === from; }).map(function (x) { return x.title; })[0] || "") + "» من كتاب «" + titleOf(book) + "» ص " + from + "–" + to + ".\n\n"
    + "نص الصفحات:\n" + body + "\n\n---\n\nاكتب بالشكل ده بالظبط:\n"
    + "**الشرح**\n٤–٦ نقط مبسطة\n**مثال**\nمثال محلول خطوة خطوة من الكتاب\n**الخلاصة**\nسطرين\n**أسئلة**\n٣ أسئلة قصيرة بإجاباتها");
  if (!out || out.length < 120) return null;
  await env.NEXORA_KV.put("gen:" + book + ":" + from, JSON.stringify({ e: out, from: from, to: to, at: Date.now() }), { expirationTtl: 60 * 86400 });
  return out;
}
async function genBatch(env, max, grades) {
  var dayKey = "gen:day:" + new Date().toISOString().slice(0, 10);
  var used = parseInt((await env.NEXORA_KV.get(dayKey)) || "0", 10) || 0;
  var BUDGET = 85;                       /* leave the rest of the free quota to the student */
  var ALL = await lessonsAll(env);
  var done = 0, skipped = 0, tried = 0;
  var books = Object.keys(ALL);
  for (var bi = 0; bi < books.length && done < max && used < BUDGET; bi++) {
    var b = books[bi];
    if (grades && grades.length && grades.indexOf(gradeOf(b)) < 0) continue;
    var L = ALL[b];
    for (var li = 0; li < L.length && done < max && used < BUDGET; li++) {
      var l = L[li];
      if (l.blk) continue;
      var k = "gen:" + b + ":" + l.from;
      if (await env.NEXORA_KV.get(k)) { skipped++; continue; }
      tried++;
      var got = await genOne(env, b, l.from, l.to);
      if (got) { done++; used++; }
      else if (tried > 2) { bi = books.length; break; }   /* provider is down: stop this batch */
    }
  }
  if (done) await env.NEXORA_KV.put(dayKey, String(used), { expirationTtl: 172800 });
  return { generated: done, skipped: skipped, used: used, budget: BUDGET };
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runPending(env));
    /* generation runs in bursts on demand (/admin/gen), not as a permanent drip:
       the free Groq allowance is shared with the chat app and with everything else on the account. */
  },
  async fetch(req, env, ctx) {
    var url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    try {
      if (url.pathname === "/" || url.pathname === "/health") return json({ ok: true, beta: 2, kv: !!env.NEXORA_KV, ai: !!env.AI, books: Object.keys(BOOKMETA).length, providers: { groq: !!env.GROQ_KEY, gemini: !!env.GEMINI_KEY, openrouter: !!env.OPENROUTER_KEY } });
      if ((url.pathname === "/v1/chat" || url.pathname === "/beta/chat") && req.method === "POST") return await handleChat(env, await req.json());
      /* KV WRITE (secret path): the Cloudflare token has no KV permission, so the index is
         uploaded through the worker that owns the namespace. Same path as the API worker. */
      /* KV write route removed 2026-12-20: open write path on production. */
      if (url.pathname === "/debug/ai") {
        if (url.searchParams.get("k") !== "nexora-seed-2026") return json({ ok: false }, 403);
        var probe = "قول كلمة: تمام";
        var sysP = "انت مساعد مختصر. رد بأقل كلام.";
        var out = { ok: true, providers: {} };
        try {
          var w = await withTimeout(env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: [{ role: "system", content: sysP }, { role: "user", content: probe }], max_tokens: 20 }).catch(function (e) { return { __err: String(e).slice(0, 160) }; }), 6000, null);
          out.providers["workers-ai"] = w ? (w.__err || String(w.response || w.result || "").slice(0, 60) || "empty") : "timeout";
        } catch (e) { out.providers["workers-ai"] = String(e).slice(0, 120); }
        try {
          var r1 = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (env.GROQ_KEY || "") }, body: JSON.stringify({ model: "openai/gpt-oss-120b", messages: [{ role: "system", content: sysP }, { role: "user", content: probe }], max_tokens: 20 }) });
          var j1 = await r1.text();
          out.providers["groq"] = r1.status + " " + j1.slice(0, 120);
        } catch (e) { out.providers["groq"] = String(e).slice(0, 120); }
        try {
          var r2 = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + (env.GEMINI_KEY || ""), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: probe }] }], generationConfig: { maxOutputTokens: 20 } }) });
          var j2 = await r2.text();
          out.providers["gemini"] = r2.status + " " + j2.slice(0, 120);
        } catch (e) { out.providers["gemini"] = String(e).slice(0, 120); }
        try {
          var r3 = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (env.OPENROUTER_KEY || "") }, body: JSON.stringify({ model: "z-ai/glm-5.3:free", messages: [{ role: "user", content: probe }], max_tokens: 20 }) });
          var j3 = await r3.text();
          out.providers["openrouter"] = r3.status + " " + j3.slice(0, 120);
        } catch (e) { out.providers["openrouter"] = String(e).slice(0, 120); }
        return json(out);
      }
      if (url.pathname === "/v1/lesson") {
        var lb2 = url.searchParams.get("book") || "";
        var lf = parseInt(url.searchParams.get("from") || "1", 10);
        var lt = parseInt(url.searchParams.get("to") || String(lf + 8), 10);
        if (!lb2) return json({ ok: false, error: "book required" }, 400);
        try {
          var gRaw = await env.NEXORA_KV.get("gen:" + lb2 + ":" + lf);
          if (gRaw) { var gObj = JSON.parse(gRaw); return json({ ok: true, generated: true, book: lb2, title: titleOf(lb2), from: lf, to: lt, explain: [{ t: gObj.e, p: lf }], summary: [], terms: [], goals: [], definitions: [], mistakes: [], questions: [], keywords: [] }); }
        } catch (e) { }
        var LC = await lessonContent(env, lb2, lf, Math.max(lt, lf));
        return json(Object.assign({ ok: true }, LC));
      }
      if (url.pathname === "/v1/lessons") {
        var lb = url.searchParams.get("book") || "";
        if (!lb) return json({ ok: false, error: "book required" }, 400);
        var LL = await lessonsAuto(env, lb);
        try {
          if (LL.length && url.searchParams.get("kw") !== "0") {
            var bpg = await bookPages(env, lb);
            if (bpg && bpg.length) {
              LL = LL.map(function (x) { return { from: x.from, to: x.to, title: x.title, kw: tfidfKeywords(bpg, x.from, x.to, 4) }; });
            }
          }
        } catch (e) {}
        return json({ ok: true, book: lb, title: titleOf(lb), count: LL.length, lessons: LL });
      }
      if (url.pathname === "/admin/gen") {
        var gt = url.searchParams.get("token") || "";
        if (gt !== (env.SEED_TOKEN || "nexora-seed-2026")) return bad("forbidden", "forbidden", 403);
        var gmax = parseInt(url.searchParams.get("max") || "3", 10);
        var ggr = (url.searchParams.get("grades") || "prep-3,sec-3").split(",").filter(Boolean);
        var gres = await genBatch(env, gmax, ggr);
        if (url.searchParams.get("burst") === "1") {
          var loops = 0;
          while (gres.generated > 0 && loops < 12 && gres.used < gres.budget) { loops++; var more = await genBatch(env, gmax, ggr); if (!more.generated) break; gres.generated += more.generated; gres.used = more.used; gres.skipped = more.skipped; }
        }
        return json(Object.assign({ ok: true }, gres));
      }
      if (url.pathname === "/admin/seed") {
        var tok = url.searchParams.get("token") || "";
        if (tok !== (env.SEED_TOKEN || "nexora-seed-2026")) return bad("forbidden", "forbidden", 403);
        var maxPages = parseInt(url.searchParams.get("max") || "120", 10);
        var booksParam = (url.searchParams.get("books") || "").split(",").filter(Boolean);
        var all = booksParam.length ? booksParam : Object.keys(BOOKMETA);
        /* resume position */
        var posRaw = await env.NEXORA_KV.get("seed:pos");
        var pos = booksParam.length ? 0 : (parseInt(posRaw || "0", 10) || 0);
        var done = 0, failed = 0, booksDone = 0, pageCount = 0;
        var CH = 500;   /* ~500-token chunks */
        for (var bi = pos; bi < all.length; bi++) {
          if (pageCount >= maxPages) break;
          var doneKey = "seed:done:" + all[bi];
          var already = await env.NEXORA_KV.get(doneKey);
          if (already) { pos = bi + 1; continue; }
          var raw = await env.NEXORA_KV.get("book:" + all[bi]);
          if (!raw) { failed++; pos = bi + 1; continue; }
          var chunks;
          try { chunks = JSON.parse(raw); } catch (e) { failed++; pos = bi + 1; continue; }
          booksDone++;
          for (var i = 0; i < chunks.length; i += 8) {
            if (pageCount >= maxPages) break;
            var batch = chunks.slice(i, i + 8).filter(function (c) { return (c.t || "").length > 80; });
            if (!batch.length) continue;
            var texts = [], ids = [], metas = [];
            batch.forEach(function (c) {
              var words = String(c.t || "").split(/\s+/);
              var parts = [];
              for (var w = 0; w < words.length; w += CH) parts.push(words.slice(w, w + CH).join(" "));
              if (!parts.length) parts = [String(c.t || "").slice(0, 2000)];
              parts.forEach(function (pt, ci) {
                if (pt.length < 60) return;
                texts.push(pt.slice(0, 2400));
                ids.push(all[bi] + ":" + c.p + ":" + ci);
                metas.push({ book: all[bi], page: c.p, chunk: ci });
              });
            });
            if (!texts.length) continue;
            var emb = await env.AI.run("@cf/baai/bge-m3", { text: texts }).catch(function () { return null; });
            var vecs = (emb && emb.data) || [];
            if (!vecs.length) { failed++; continue; }
            var items = vecs.map(function (v, k) { return { id: ids[k], values: v, metadata: metas[k] }; }).filter(function (x) { return x.values && x.values.length; });
            if (items.length) {
              await env.VECTORIZE.upsert(items).catch(function () { return null; });
              done += items.length;
            }
            pageCount += batch.length;
          }
          if (done > 0) await env.NEXORA_KV.put(doneKey, "1");
          pos = bi + 1;
          if (booksParam.length) break;
        }
        if (!booksParam.length) await env.NEXORA_KV.put("seed:pos", String(pos));
        return json({ ok: true, vectors: done, pages: pageCount, books_done: booksDone, failed: failed, next_pos: pos, total_books: all.length });
      }
      if (url.pathname === "/debug/models") {
        var out2 = {};
        var tries = [
          ["gemini-2.0-flash", "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"],
          ["gemini-2.5-flash", "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"],
          ["gemini-3.5-flash-lite", "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"]
        ];
        for (var mi = 0; mi < tries.length; mi++) {
          try {
            var rr = await fetch(tries[mi][1], { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_KEY || "" }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "قول تمام" }] }], generationConfig: { maxOutputTokens: 10 } }) });
            out2[tries[mi][0]] = rr.status + " " + (await rr.text()).slice(0, 90);
          } catch (e) { out2[tries[mi][0]] = String(e).slice(0, 90); }
        }
        return json({ ok: true, models: out2 });
      }
      /* /debug/kv removed 2026-12-20 (api copy) */
      if (url.pathname === "/debug/search") {
        if ((url.searchParams.get("k") || "") !== (env.SEED_TOKEN || "nexora-seed-2026")) return bad("forbidden", "forbidden", 403);
        var db = url.searchParams.get("book") || "", dq2 = url.searchParams.get("q") || "";
        var dix = await getIdx(env, famOf(db), gradeOf(db));
        if (!dix) return json({ ok: false, why: "no index for " + famOf(db) + ":" + gradeOf(db) });
        var dres = scoreIdx([dix], dq2, db);
        return json({ ok: true, indexBooks: dix.books, terms: dres.terms, hits: dres.hits.slice(0, 12).map(function (h) { return { book: h.book, page: h.p, s: Math.round(h.s * 10) / 10, cov: h.cov }; }) });
      }
      if (url.pathname === "/debug/expand") {
        if ((url.searchParams.get("k") || "") !== (env.SEED_TOKEN || "nexora-seed-2026")) return bad("forbidden", "forbidden", 403);
        var dq = url.searchParams.get("q") || "";
        var dts = tokens(dq);
        return json({ ok: true, tokens: dts, expanded: expandTerms(dts, dq), glossKeys: Object.keys(GLOSS2).length });
      }
      if (url.pathname === "/debug/providers") {
        if ((url.searchParams.get("k") || "") !== (env.SEED_TOKEN || "nexora-seed-2026")) return bad("forbidden", "forbidden", 403);
        return json({ ok: true, providers: PROV_STAT, note: "code=last HTTP status, empty=answered with nothing, err=times it refused" });
      }
      if (url.pathname === "/debug/groq") {
        var gs = url.searchParams.get("k") || "";
        if (gs !== "nexora-seed-2026") return json({ ok: false }, 403);
        var gr = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "content-type": "application/json", authorization: "Bearer " + (env.GROQ_KEY || "") },
          body: JSON.stringify({ model: "openai/gpt-oss-120b", messages: [{ role: "system", content: "انت مساعد تعليمي مصري." }, { role: "user", content: "اشرح قانون أوم باختصار." }], temperature: 0.3, max_tokens: 700 })
        });
        var gt2 = await gr.text();
        return json({ status: gr.status, head: gt2.slice(0, 400) });
      }
      if (url.pathname === "/debug/ask") {
        var aq = url.searchParams.get("q") || "قول تمام";
        NOLLM = false;
        var at0 = Date.now();
        var aout = "", aerr = "", gstat = 0, gbody = "";
        try { aout = await askAI(env, "انت مساعد مختصر.", aq); } catch (e) { aerr = String(e && e.message || e); }
        var at1 = Date.now();
        try {
          var gr2 = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (env.GROQ_KEY || "") }, body: JSON.stringify({ model: "openai/gpt-oss-120b", messages: [{ role: "user", content: aq }], max_tokens: 40 }) });
          gstat = gr2.status; gbody = (await gr2.text()).slice(0, 120);
        } catch (e) { gbody = String(e).slice(0, 120); }
        return json({ ok: true, ms: at1 - at0, provider: LAST_PROVIDER, len: (aout || "").length, head: (aout || "").slice(0, 160), err: aerr, hasGroqKey: !!env.GROQ_KEY, nollm: NOLLM, groq: { status: gstat, body: gbody } });
      }
      if (url.pathname === "/debug/pages") {
        var db = url.searchParams.get("book") || "";
        var dp = parseInt(url.searchParams.get("p") || "1", 10);
        var got = await pagesText(env, [{ book: db, p: dp }]);
        var kk = db + ":" + dp;
        return json({ key: kk, found: !!got[kk], len: got[kk] ? got[kk].length : 0, head: got[kk] ? got[kk].slice(0, 160) : null });
      }
      /* /debug/kv removed 2026-12-20 */
      return bad("not found", "not_found", 404);
    } catch (e) {
      return json({ error: { message: String(e && e.message || e) } }, 500);
    }
  },
};
