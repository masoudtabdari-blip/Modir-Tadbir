const fs = require('fs');
const vm = require('vm');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/www/index.html'), 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(x => x[1]);
if (!scripts.length) throw new Error('No application script found');
new vm.Script(scripts.join('\n'), { filename: 'index-inline.js' });
function extract(name) {
  const start = scripts[0].indexOf(`function ${name}`);
  if (start < 0) throw new Error(`Missing ${name}`);
  const next = scripts[0].indexOf('\nfunction ', start + 1);
  return scripts[0].slice(start, next < 0 ? undefined : next);
}
const db = { settings: { month: 'فروردین ۱۴۰۵' }, attendance: [
  { emp: 'e1', day: 1, period: 'فروردین ۱۴۰۵', present: 1, hours: 2 },
  { emp: 'e1', day: 2, period: 'فروردین ۱۴۰۵', present: .5, hours: 1 },
  { emp: 'e1', day: 1, period: 'اردیبهشت ۱۴۰۵', present: 1, hours: 5 }
]};
const periodSource = extract('normalizePeriod') + '\n' + extract('activePeriod');
const calcSource = extract('calc');
const context = { db, e: { id:'e1', daily:1000, hourly:200, bonus:100, advance:50, penalty:25 } };
vm.runInNewContext(`${periodSource}\n${calcSource}\nresult=calc(e);`, context);
let c = context.result;
if (c.days !== 1.5 || c.hours !== 3 || c.wages !== 1500 || c.ot !== 600 || c.total !== 2125) throw new Error(`Payroll calculation failed: ${JSON.stringify(c)}`);
context.db.settings.month = 'اردیبهشت ۱۴۰۵';
context.e = { id:'e1', daily:1000, hourly:200, bonus:0, advance:0, penalty:0 };
vm.runInNewContext(`${periodSource}\n${calcSource}\nresult=calc(e);`, context);
c = context.result;
if (c.days !== 1 || c.hours !== 5 || c.total !== 2000) throw new Error(`Period isolation failed: ${JSON.stringify(c)}`);
const normalizeContext = {};
vm.runInNewContext(`${extract('normalizePeriod')}\nresult=normalizePeriod('  فروردین ١٤٠٥  ');`, normalizeContext);
if (normalizeContext.result !== 'فروردین ۱۴۰۵') throw new Error(`Period normalization failed: ${normalizeContext.result}`);
if (!html.includes("const KEY='yar_hoghoogh_v1'")) throw new Error('Legacy storage key changed; upgrade compatibility at risk');
if (!html.includes("db.settings.activeTemplate=db.settings.activeTemplate||'classic'")) throw new Error('Template profile migration missing');
if (!html.includes('db.settings.templateProfiles[name]')) throw new Error('Independent template profiles missing');
if (!html.includes("if(['یارِ حقوق','یار حقوق'].includes(db.settings.appearance.title))db.settings.appearance.title='مدیر تدبیر'")) throw new Error('Legacy saved-title migration missing');
if (!html.includes('مدیر تدبیر')) throw new Error('Persian brand missing');
const profileContext = {
  db: { settings: { activeTemplate:'classic', appearance:{ title:'مدیر تدبیر', header:'#123456' }, slipDesign:{ title:'قالب سفارشی' }, slipBlocks:[{id:'details',label:'ریز محاسبات',on:false}] } },
  defaultAppearance:{ title:'مدیر تدبیر', header:'#142B46' }, defaultSlip:{ title:'فیش حقوقی' },
  defaultSlipBlocks:[{id:'details',label:'ریز محاسبات',on:true}],
  designTemplates:{ classic:{appearance:{header:'#142B46'},slip:{title:'کلاسیک'}}, modern:{appearance:{header:'#164E63'},slip:{title:'مدرن'}} },
  fillDesignControls(){}, applyAppearance(){}, persist(){}, renderSlipBlockEditor(){},
  document:{querySelectorAll(){return []}}, toast(){}
};
const profileSource = extract('saveActiveTemplateProfile') + '\n' + extract('applyTemplate');
vm.runInNewContext(`${profileSource}\nsaveActiveTemplateProfile(); applyTemplate('modern'); db.settings.appearance.header='#ABCDEF'; applyTemplate('classic');`, profileContext);
if (profileContext.db.settings.appearance.header !== '#123456' || profileContext.db.settings.slipDesign.title !== 'قالب سفارشی' || profileContext.db.settings.slipBlocks[0].on !== false) throw new Error('Template profiles are not independent');
console.log('PASS: JavaScript syntax');
console.log('PASS: payroll arithmetic');
console.log('PASS: monthly attendance isolation');
console.log('PASS: Persian/Arabic digit normalization');
console.log('PASS: legacy storage key and title migration');
console.log('PASS: independent template profile persistence');
console.log('PASS: Persian brand replacement');
