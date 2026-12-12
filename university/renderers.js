// University Pathfinder - Rendering Functions
// All render* and format* functions for the university pathfinder

// ===== MODULE-LEVEL VARIABLES =====
// Header carousel state variables (hdrIdx, hdrTimer, hdrPaused, hdrPoolKey) are now in framework.js
const BAD_IMG_CACHE = new Set();
// Note: UNIVERSITIES, UNIVERSITIES_LOADED, INSIGHTS, INSIGHTS_LOADED are declared in helpers.js

function formatMoneyRange(min, max) {
  if (min === null || max === null) return '—';
  const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(0) + 'k' : n.toString());
  return '$' + fmt(min) + '–$' + fmt(max);
}

function formatEducationSummary(eduObj) {
  if (!eduObj || !eduObj.degrees) return '—';
  const degreesByNorm = {};
  for (const deg of eduObj.degrees) {
    const norm = deg.norm || 'required';
    if (!degreesByNorm[norm]) degreesByNorm[norm] = [];
    degreesByNorm[norm].push(deg.names[0]);
  }
  const parts = [];
  for (const norm of ['required', 'typical', 'optional']) {
    if (degreesByNorm[norm]) {
      const degrees = degreesByNorm[norm];
      // Join multiple degrees with commas, using "and" before the last item
      let degreeStr;
      if (degrees.length === 1) {
        degreeStr = degrees[0];
      } else if (degrees.length === 2) {
        degreeStr = degrees.join(' and ');
      } else {
        degreeStr = degrees.slice(0, -1).join(', ') + ' and ' + degrees[degrees.length - 1];
      }
      parts.push(degreeStr + ' ' + norm);
    }
  }
  return parts.length > 0 ? parts.join(', ') : '—';
}

function formatGrowth(growthObj) {
  if (!growthObj || growthObj.pct === null) return '—';
  const magnitude = (growthObj.magnitude || 'moderate').replace(/_/g, ' ');
  const mag = magnitude.charAt(0).toUpperCase() + magnitude.slice(1);
  return mag + ' (' + (growthObj.pct > 0 ? '+' : '') + growthObj.pct + '%)';
}

function formatPortability(portObj) {
  if (!portObj) return '—';
  const level = portObj.level ? portObj.level.charAt(0).toUpperCase() + portObj.level.slice(1).toLowerCase() : '—';
  if (portObj.qualifier) return level + ' (' + portObj.qualifier + ')';
  return level;
}

function formatLicensing(licObj) {
  if (!licObj) return '—';
  const statusMap = { 'required': 'Required', 'optional': 'Optional', 'not_available': 'Not required' };
  const status = licObj.status ? statusMap[licObj.status] || licObj.status.charAt(0).toUpperCase() + licObj.status.slice(1) : '—';
  const parts = [status];
  if (licObj.type && licObj.type.length > 0) {
    parts.push('(' + (Array.isArray(licObj.type) ? licObj.type.join(', ') : licObj.type) + ')');
  }
  return parts.join(' ');
}

function formatDemand(demandObj) {
  if (!demandObj || demandObj.pct === null) return '—';
  return (demandObj.pct > 0 ? '+' : '') + demandObj.pct + '%';
}

function getCareersSchemaTemplate() {
  return {
    name: 'Career Name',
    education: 'Education requirement',
    costUS: 0,
    costEU: 0,
    salaryUS: 'Salary range',
    salaryEU: 'Salary range',
    growth: 'Job growth rate',
    portability: 'Portability level',
    licensing: 'Licensing info',
    typicalPostGraduateYears: 0,
    postGraduateFunded: false,
    resources: [{ title: 'Resource Title', url: 'https://example.com' }]
  };
}

function validateCareersJSON(jsonContent) {
  try {
    const data = JSON.parse(jsonContent);
    if (typeof data !== 'object' || Array.isArray(data)) {
      return { valid: false, error: 'careers.json must be an object with career fields' };
    }
    return { valid: true, total: Object.keys(data).length };
  } catch (e) {
    return { valid: false, error: `JSON parse error: ${e.message}` };
  }
}

function debugCareer(name) {
  const career = getCareerByName(name);
  if (!career) {
    // console.log(`Career not found: ${name}`);
    return null;
  }
  // console.group(`Career: ${name}`);
  // console.log(`Category: ${career.category}`);
  // console.log(`Education: ${formatEducationSummary(career.data.education)}`);
  // console.log(`Cost (US): ${formatMoneyRange(career.data.costUS_min, career.data.costUS_max)}`);
  // console.log(`Cost (EU): ${formatMoneyRange(career.data.costEU_min, career.data.costEU_max)}`);
  // console.log(`Salary (US): ${formatMoneyRange(career.data.salaryUS_min, career.data.salaryUS_max)}`);
  // console.log(`Salary (EU): ${formatMoneyRange(career.data.salaryEU_min, career.data.salaryEU_max)}`);
  // console.log(`Growth: ${formatGrowth(career.data.growth)}`);
  // console.log(`Portability: ${formatPortability(career.data.portability)}`);
  // console.log(`Licensing: ${formatLicensing(career.data.licensing)}`);
  // console.groupEnd();
  return career.data;
}

// ===== UNIVERSITIES HELPERS =====
// loadUniversitiesData is defined in helpers.js

function getUniversity(name) {
  if (!name) return null;
  return UNIVERSITIES.find(u => u.name === name) || null;
}

function getUniversitiesByCountry(countryCode) {
  if (!countryCode) return [];
  return UNIVERSITIES.filter(u => u.country === countryCode);
}

// How many schools on our list in a country offer the program that matches a career (data-based, not a judgement)
function countSchoolsForCareer(countryKey, career) {
  const program = (window.CAREER_TO_QS_SUBJECT || {})[career];
  if(!program) return null;
  const codes = {us:'us', uk:'uk', sweden:'se', germany:'de', netherlands:'nl', france:'fr', italy:'it', spain:'es', denmark:'dk', ireland:'ie', canada:'ca'};
  const code = codes[countryKey] || countryKey;
  return UNIVERSITIES.filter(u => u.country === code && u.programs && u.programs.includes(program)).length;
}

function getUniversitiesByProgram(program) {
  if (!program) return [];
  return UNIVERSITIES.filter(u => u.programs && u.programs.includes(program));
}

function getUniversitiesBySelectivity(level) {
  if (!level) return [];
  return UNIVERSITIES.filter(u => u.selectivity === level);
}

function validateUniversitySchema(uni) {
  const required = ['name', 'country', 'city', 'type', 'qs_rank', 'acceptance_rate', 'student_pop', 'tuition', 'language', 'strengths', 'selectivity', 'programs'];
  const errors = [];
  for (const field of required) {
    if (!(field in uni)) errors.push(`Missing field: ${field}`);
  }
  return errors.length === 0 ? true : errors;
}

function validateAllUniversities() {
  const invalid = [];
  UNIVERSITIES.forEach((uni, idx) => {
    const result = validateUniversitySchema(uni);
    if (result !== true) invalid.push({ index: idx, name: uni.name, errors: result });
  });
  return { total: UNIVERSITIES.length, valid: UNIVERSITIES.length - invalid.length, invalid: invalid.length, details: invalid.length > 0 ? invalid : null };
}

function debugUniversity(name) {
  const uni = getUniversity(name);
  if (!uni) {
    // console.log(`University not found: ${name}`);
    return null;
  }
  // console.group(`University: ${name}`);
  // console.log(`Country: ${uni.country}`);
  // console.log(`City: ${uni.city}`);
  // console.log(`Type: ${uni.type}`);
  // console.log(`QS Rank: ${uni.qs_rank}`);
  // console.log(`Acceptance Rate: ${uni.acceptance_rate}%`);
  // console.log(`Student Population: ${uni.student_pop}`);
  // console.log(`Annual Tuition: $${uni.tuition}`);
  // console.log(`Language: ${uni.language}`);
  // console.log(`Selectivity: ${uni.selectivity}`);
  // console.log(`Strengths:`, uni.strengths);
  // console.log(`Programs:`, uni.programs);
  // console.groupEnd();
  return uni;
}

function debugAllUniversities() {
  const validation = validateAllUniversities();
  // console.group('All Universities Validation Summary');
  // console.log(`Total: ${validation.total}`);
  // console.log(`Valid: ${validation.valid}`);
  // console.log(`Invalid: ${validation.invalid}`);
  if (validation.details) {/* console.log('Invalid details:', validation.details); */}
  // console.log('Sample universities:', UNIVERSITIES.slice(0, 3).map(u => u.name));
  // console.groupEnd();
  return validation;
}

// ===== Header image carousel (dynamic by selected country) =====
// --- Image URL health check (filters 404/broken images) ---
function imgOk(url){
  return new Promise((resolve)=>{
    if(!url) return resolve(false);
    const raw = String(url).trim();
    if(!raw) return resolve(false);
    if(raw.startsWith('data:')) return resolve(true);
    if(BAD_IMG_CACHE.has(raw)) return resolve(false);
    const im = new Image();
    const done = (ok)=>{
      im.onload = im.onerror = null;
      if(!ok) BAD_IMG_CACHE.add(raw);
      resolve(ok);
    };
    im.onload = ()=>done(true);
    im.onerror = ()=>done(false);
    // use wideImg so we test the exact URL that will be rendered
    im.src = wideImg(raw);
  });
}
async function filterBroken(pool){
  const out=[];
  for(const p of (pool||[])){
    const raw = p && p.src ? String(p.src).split('?')[0].trim() : '';
    if(!raw) continue;
    if(BAD_IMG_CACHE.has(raw)) continue;
    // eslint-disable-next-line no-await-in-loop
    const ok = await imgOk(raw);
    if(ok) out.push({src: raw, cap: p.cap || ''});
  }
  return out;
}

function headerImagePool(){
 // Priority: Deep Dive selection (S.expl) -> single selected country in Countries tab -> all selected -> all countries
 const active = S.expl || ((Array.isArray(S.cc) && S.cc.length===1) ? S.cc[0] : null);
 const keys = active ? [active] : ((Array.isArray(S.cc) && S.cc.length) ? [...S.cc] : Object.keys(COUNTRIES));
 const pool=[];
 keys.forEach(k=>{
   const photos = getCountryPhotos(k) || [];
   photos.forEach(p=>{
     const raw = (p && p.src) ? String(p.src).split('?')[0] : '';
     if(!raw) return;
     pool.push({ src: raw, cap: (p.cap||'') });
   });
 });
 return pool.length ? pool : HEADER_PHOTOS;
}

// University-specific header carousel (uses country-based photos)
function startHdrCarousel(){
  if(hdrTimer) clearInterval(hdrTimer);
  bindHdrHoverPause();
  const pool = headerImagePool();
  // Filter broken/404 images before rendering
  Promise.resolve(filterBroken(pool)).then((goodPool)=>{
    const finalPool = (goodPool && goodPool.length) ? goodPool : HEADER_PHOTOS;
    const key = poolKeyFor(finalPool);
    let imgs;
    if(key !== hdrPoolKey){
      hdrPoolKey = key;
      imgs = renderHdrImages(finalPool);
    } else {
      const bg=document.getElementById('hdr-bg');
      imgs = bg ? [...bg.querySelectorAll('img')] : [];
    }
    if(!imgs || !imgs.length) return;
    imgs.forEach((im,i)=>im.classList.toggle('active', i===0));
    hdrIdx=0;
    hdrTimer=setInterval(()=>{
      if(hdrPaused) return;
      imgs[hdrIdx].classList.remove('active');
      hdrIdx=(hdrIdx+1)%imgs.length;
      imgs[hdrIdx].classList.add('active');
    }, 10000);
  }).catch(()=>{
    const bg=document.getElementById('hdr-bg');
    const imgs = bg ? [...bg.querySelectorAll('img')] : [];
    if(!imgs || !imgs.length) return;
    imgs.forEach((im,i)=>im.classList.toggle('active', i===0));
    hdrIdx=0;
    hdrTimer=setInterval(()=>{
      if(hdrPaused) return;
      imgs[hdrIdx].classList.remove('active');
      hdrIdx=(hdrIdx+1)%imgs.length;
      imgs[hdrIdx].classList.add('active');
    }, 10000);
  });
}
function updateHdrCarousel(){startHdrCarousel();}
// go() function now in framework.js; this handles university-specific tab renders
function renderPathfinderTab(id) {
  if (id === 'discover') {
    renderDiscoverySelectorOptions();
    renderDiscoveryPills();
  } else if (id === 'careers') {
    renderCareerView();
    renderSubPills();
    renderFilterAnalysis();
    renderFilterResult();
  } else if (id === 'countries') {
    renderCCChips();
    updateHdrCarousel();
  } else if (id === 'scholarships') {
    renderScholar();
  } else if (id === 'universities') {
    renderUniversities();
  } else if (id === 'costs') {
    S.costCC = [...S.cc];
    renderCostChips();
  } else if (id === 'transition') {
    renderTransition();
  } else if (id === 'insights') {
    renderInsights();
  } else if (id === 'deepDive') {
    if (!S.expl && S.cc && S.cc.length) S.expl = S.cc[0];
    renderExChips();
    renderPath(S.expl);
  } else if (id === 'resources') {
    if (window.initRes) window.initRes();
  }
}
function startOver(){S.cats=[];S.motivations=[];S.subCareers=[];S.prac=[];S.cc=[];S.costCC=[];S.expl=null;S.playlist=null;S.flex=null;S.cost=null;S.vision=null;S.lang=null;S.postGrad=null;S.citizen=[];S.debtYrs=null;S.languages=[];S.stateOfResidency=null;S.inStateTuitionPref=null;S.uniSelectivity=null;S.usUniversityType=null;S.inStateToggle=false;S.scholarshipAmount=null;S.collegeSavings=null;S.partTimeWork=null;S.familySupport=null;S.loanRate=null;S.loanRepaymentYears=null;document.getElementById('sl-schol').value=0;document.getElementById('sl-savings').value=0;document.getElementById('sl-work').value=0;document.getElementById('sl-parent').value=0;document.getElementById('sl-rate').value=5.5;document.getElementById('sl-yrs').value=10;localStorage.removeItem('univPathfinderState');document.querySelectorAll('.pill').forEach(o=>o.classList.remove('on'));document.querySelectorAll('.pill').forEach(p=>p.classList.remove('on'));document.getElementById('playlist-pills').classList.remove('show');document.getElementById('spotify-wrap').classList.remove('show');document.getElementById('transition-content').innerHTML='';go('discover')}
function renderDiscoverySelectorOptions() {
  const opts = window.SELECTOR_OPTIONS || {};

  // Define which selectors use pickN (multi-select) vs pick1 (single-select)
  const multiSelect = ['motivations', 'citizen', 'languages', 'flex'];

  Object.entries(opts).forEach(([qKey, options]) => {
    const container = document.querySelector(`[data-q="${qKey}"]`);
    if (!container) return;

    const isMulti = multiSelect.includes(qKey);
    const pickFunc = isMulti ? 'pickN' : 'pick1';

    let html = '';
    options.forEach(value => {
      let onclick = `${pickFunc}('${qKey}',this)`;
      // Special case: state selector should also trigger university filter
      if (qKey === 'stateOfResidency') {
        onclick += `;if(document.getElementById('uni-content'))renderUniversities()`;
      }
      html += `<div class="pill" onclick="${onclick}">${value}</div>`;
    });

    container.innerHTML = html;
  });
}
function renderDiscoveryPills() {
  // Sync multi-select pill states
  document.querySelectorAll('[data-q="motivations"] .pill').forEach(p => {
    if (S.motivations && S.motivations.includes(p.textContent))
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  document.querySelectorAll('[data-q="flex"] .pill').forEach(p => {
    if (S.flex && S.flex.includes(p.textContent))
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  document.querySelectorAll('[data-q="citizen"] .pill').forEach(p => {
    if (S.citizen && S.citizen.includes(p.textContent))
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  document.querySelectorAll('[data-q="languages"] .pill').forEach(p => {
    if (S.languages && S.languages.includes(p.textContent))
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  // Sync single-select pill states
  document.querySelectorAll('[data-q="stateOfResidency"] .pill').forEach(p => {
    if (p.textContent === S.stateOfResidency)
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  document.querySelectorAll('[data-q="cost"] .pill').forEach(p => {
    if (p.textContent === S.cost)
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  document.querySelectorAll('[data-q="vision"] .pill').forEach(p => {
    if (p.textContent === S.vision)
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  document.querySelectorAll('[data-q="lang"] .pill').forEach(p => {
    if (p.textContent === S.lang)
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  document.querySelectorAll('[data-q="postGrad"] .pill').forEach(p => {
    if (p.textContent === S.postGrad)
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  document.querySelectorAll('[data-q="debtYrs"] .pill').forEach(p => {
    if (p.textContent === S.debtYrs)
      p.classList.add('on');
    else
      p.classList.remove('on');
  });

  // Update slider display values
  document.getElementById('sl-schol').value = S.scholarshipAmount || 0;
  document.getElementById('sl-schol-v').textContent = '$' + parseInt(S.scholarshipAmount || 0).toLocaleString();
  document.getElementById('sl-savings').value = S.collegeSavings || 0;
  document.getElementById('sl-savings-v').textContent = '$' + parseInt(S.collegeSavings || 0).toLocaleString();
  document.getElementById('sl-work').value = S.partTimeWork || 0;
  document.getElementById('sl-work-v').textContent = '$' + parseInt(S.partTimeWork || 0).toLocaleString() + '/yr';
  document.getElementById('sl-parent').value = S.familySupport || 0;
  document.getElementById('sl-parent-v').textContent = '$' + parseInt(S.familySupport || 0).toLocaleString() + '/yr';
  if (S.loanRate) {
    document.getElementById('sl-rate').value = S.loanRate;
    document.getElementById('sl-rate-v').textContent = S.loanRate + '%';
  }
  if (S.loanRepaymentYears) {
    document.getElementById('sl-yrs').value = S.loanRepaymentYears;
    document.getElementById('sl-yrs-v').textContent = S.loanRepaymentYears + ' yrs';
  }

  renderSubPills();
}
function renderCareerView(){const fc=document.getElementById('fcat-chips');if(!CAREERS_LOADED){fc.innerHTML='<p>Loading careers...</p>';setTimeout(renderCareerView,100);return}let h='';const careers=window.CAREERS||{};Object.entries(careers).forEach(([k,v])=>{h+=`<div class="pill${S.cats.includes(k)?' on':''}" onclick="togCat('${k}')">${v.name}</div>`});fc.innerHTML=h;renderCatTable();renderSubPills();renderCareerTable()}
function togCat(k){if(S.cats.includes(k)){S.cats=S.cats.filter(c=>c!==k);S.subCareers=S.subCareers.filter(f=>!Object.keys(getCategorySubjects(k)).includes(f))}else S.cats.push(k);saveState();renderCareerView();renderInsights()}

// buildCarouselHTML and initCarousel are now in framework.js (shared functions)

// buildTableHTML moved to framework.js (generic, reusable for all pathfinders)

function parseSalary(salaryStr) {
  if(!salaryStr) return null;
  if(typeof salaryStr === 'number') return salaryStr;
  // Parse '$40k–$70k' format to get average: extract numbers and average them
  const matches = salaryStr.match(/\$?([\d.]+)k/g);
  if(!matches || matches.length === 0) return null;
  const nums = matches.map(m => parseInt(m.replace(/\D/g, '')) * 1000);
  return Math.round(nums.reduce((a,b) => a + b) / nums.length);
}

function getAvgSalary(min, max) {
  if(min === null || max === null) return null;
  return Math.round((min + max) / 2);
}

// ===== TABLE RENDERING =====
function renderCatTable(){
  const sel=S.cats;
  const el=document.getElementById('cat-table');
  if(sel.length<1){
    el.innerHTML='';
    return;
  }
  function derive(cat){
    const subs=(window.CAREERS)[cat]?.subjects||{};
    const vals=[];
    Object.keys(subs).forEach(f=>{const d=getDemandForCareer(f); if(d&&typeof d.pct==='number') vals.push(d.pct)});
    if(!vals.length) return null;
    const avg=vals.reduce((a,b)=>a+b,0)/vals.length;
    return {pct:Math.round(avg)};
  }
  const attrs=[['Education','education'],['Market Demand','demand'],['Cost (US)','costUS_min'],['Cost (EU)','costEU_min'],['Salary (US)','salaryUS_min'],['Salary (EU)','salaryEU_min'],['Growth','growth'],['Portability','portability'],['Licensing','licensing']];
  const rows=attrs.map(([l,a])=>[l,(k)=>{let v='—';if(a==='demand'){let d=getDemandForCat(k);if(!d)d=derive(k);v=demandCell(d);}else{const agg=aggregateCategoryData(k, a);v=agg&&agg.display?agg.display:agg??'—';}if(a==='portability'&&typeof v==='string'&&v.toUpperCase().startsWith('HIGH')){return {content:v,className:'win'}}return v;}]);
  const t=buildTableHTML(rows,sel,(k)=>getCategoryName(k),'cat-table');
  const carouselRows=attrs.map(([l,a])=>[l,(k)=>{let v='—';if(a==='demand'){let d=getDemandForCat(k);if(!d)d=derive(k);v=demandCell(d);}else{const agg=aggregateCategoryData(k, a);v=agg&&agg.display?agg.display:agg??'—';}const cls=a==='portability'&&typeof v==='string'&&v.toUpperCase().startsWith('HIGH')?' style="background:rgba(22,163,74,.08);font-weight:600"':'';return `<div${cls}>${v}</div>`;}]);
  const carousel=buildCarouselHTML(carouselRows,sel,(k)=>getCategoryName(k),'cat-carousel');
  el.innerHTML=t+carousel;
  setTimeout(()=>initCarousel('cat-carousel'),50);
}

function renderSubPills(){const el=document.getElementById('sub-pills');if(!S.cats.length){el.innerHTML='';return}let h='';S.cats.forEach(ck=>{Object.keys(getCategorySubjects(ck)).forEach(fn=>{h+=`<div class="pill${S.subCareers.includes(fn)?' on':''}" onclick="togSub('${fn}',this)">${fn}</div>`})});el.innerHTML=h}
function togSub(fn,el){
 if(S.subCareers.includes(fn)) S.subCareers=S.subCareers.filter(f=>f!==fn);
 else S.subCareers.push(fn);
 if(el) el.classList.toggle('on');
 saveState();renderInsights();
 renderCareerTable();
 renderFilterAnalysis();
 renderFilterResult();
 renderUniversities();
 
}
function getSub(fn){const careers=window.CAREERS||{};for(const[,c]of Object.entries(careers)){if(c.subjects[fn])return c.subjects[fn]}return null}
function renderCareerTable(){
  const sel=S.subCareers;
  const el=document.getElementById('career-table');
  if(sel.length<1){el.innerHTML=guidanceMsg('Select a career to view details');return}
  const attrs=[['Education','education'],['Years of study (US)','yearsUS'],['Years of study (Europe)','yearsEU'],['Market Demand','dem'],['Total tuition, whole path (US)','costUS'],['Total tuition, whole path (Europe)','costEU'],['Salary (US)','salaryUS'],['Salary (EU)','salaryEU'],['Growth','growth'],['Portability','portability'],['Licensing','licensing'],['Resources',null]];
  const rows=attrs.map(([l,a])=>[l,(f)=>{
    if(a===null){const d=getSub(f);return (d?.resources?.map(r=>`<a href="${r.url}" target="_blank">${r.title}</a>`).join(', ')||'—');}
    let v='—';
    if(a==='dem'){v=demandCell(getDemandForCareer(f));}
    else if(a==='education'){v=formatEducationSummary(getCareerEducation(f));}
    else if(a==='yearsUS'){v=formatStudyYears(getCareerStudyYears(f,'us'));}
    else if(a==='yearsEU'){v=formatStudyYears(getCareerStudyYears(f,'eu'));}
    else if(a==='costUS'){const range=getCareerCostUS(f);v=range?'$'+(Math.round((range.min+range.max)/2)/1000).toFixed(0)+'k Average':'—';}
    else if(a==='costEU'){const range=getCareerCostEU(f);v=range?'$'+(Math.round((range.min+range.max)/2)/1000).toFixed(0)+'k Average':'—';}
    else if(a==='salaryUS'){const d=getSub(f);if(d?.salaryNote){v=d.salaryNote;}else{const range=getCareerSalaryUS(f);v=range?'$'+(Math.round((range.min+range.max)/2)/1000).toFixed(0)+'k Average':'—';}}
    else if(a==='salaryEU'){const d=getSub(f);if(d?.salaryNote){v=d.salaryNote;}else{const range=getCareerSalaryEU(f);v=range?'$'+(Math.round((range.min+range.max)/2)/1000).toFixed(0)+'k Average':'—';}}
    else if(a==='growth'){v=formatGrowth(getCareerGrowth(f));}
    else if(a==='portability'){v=formatPortability(getCareerPortability(f));if(typeof v==='string'&&v.toUpperCase().startsWith('HIGH')){return {content:v,className:'win'}}}
    else if(a==='licensing'){v=formatLicensing(getCareerLicensing(f));}
    if(v===null)v='N/A';
    return v;
  }]);
  const t=buildTableHTML(rows,sel,(f)=>`${f} <span class="xr" onclick="togSub('${f}',null);renderCareerView()">✕</span>`,'career-table');
  const carouselRows=attrs.map(([l,a])=>[l,(f)=>{
    if(a===null){const d=getSub(f);return `<div>${(d?.resources?.map(r=>`<a href="${r.url}" target="_blank">${r.title}</a>`).join(', ')||'—')}</div>`}
    let v='—';
    if(a==='dem'){v=demandCell(getDemandForCareer(f));}
    else if(a==='education'){v=formatEducationSummary(getCareerEducation(f));}
    else if(a==='yearsUS'){v=formatStudyYears(getCareerStudyYears(f,'us'));}
    else if(a==='yearsEU'){v=formatStudyYears(getCareerStudyYears(f,'eu'));}
    else if(a==='costUS'){const range=getCareerCostUS(f);v=range?'$'+(Math.round((range.min+range.max)/2)/1000).toFixed(0)+'k Average':'—';}
    else if(a==='costEU'){const range=getCareerCostEU(f);v=range?'$'+(Math.round((range.min+range.max)/2)/1000).toFixed(0)+'k Average':'—';}
    else if(a==='salaryUS'){const d=getSub(f);if(d?.salaryNote){v=d.salaryNote;}else{const range=getCareerSalaryUS(f);v=range?'$'+(Math.round((range.min+range.max)/2)/1000).toFixed(0)+'k Average':'—';}}
    else if(a==='salaryEU'){const d=getSub(f);if(d?.salaryNote){v=d.salaryNote;}else{const range=getCareerSalaryEU(f);v=range?'$'+(Math.round((range.min+range.max)/2)/1000).toFixed(0)+'k Average':'—';}}
    else if(a==='growth'){v=formatGrowth(getCareerGrowth(f));}
    else if(a==='portability'){v=formatPortability(getCareerPortability(f));}
    else if(a==='licensing'){v=formatLicensing(getCareerLicensing(f));}
    if(v===null)v='N/A';
    const cls=a==='portability'&&typeof v==='string'&&v.toUpperCase().startsWith('HIGH')?' style="background:rgba(22,163,74,.08);font-weight:600"':'';
    return `<div${cls}>${v}</div>`;
  }]);
  const carousel=buildCarouselHTML(carouselRows,sel,(f)=>f,'career-carousel');
  const costNote='<div style="font-size:12px;color:var(--tx2);margin-top:8px;line-height:1.5">Total tuition covers every degree on the path, from cheaper public to private schools (shown as the average). Science PhDs are usually funded (no tuition, plus a small salary), and medical residencies are paid training, so they add years but not tuition.</div>';
  el.innerHTML=t+carousel+costNote;
  setTimeout(()=>initCarousel('career-carousel'),50);
}
function renderFilterSubPills(){const el=document.getElementById('filter-sub-pills');if(!S.cats.length){el.innerHTML='';return}let h='';S.cats.forEach(ck=>{Object.keys(getCategorySubjects(ck)).forEach(fn=>{h+=`<div class="pill${S.subCareers.includes(fn)?' on':''}\" onclick=\"togSub('${fn}',null);renderFilterSubPills();renderFilterAnalysis()\">${fn}</div>`})});el.innerHTML=h}
function togPrac(v){
  if(S.prac[0]===v){S.prac=[]}else{S.prac=[v]}
  renderPracPills();
  renderFilterAnalysis();
  renderFilterResult();
  
}
function renderPracPills(){const el=document.querySelector('.pills[data-q="practice"]');let h='';const labels={us:'United States',eu:'Europe',oth:'Other',idk:'Not sure yet'};['us','eu','oth','idk'].forEach(v=>{h+=`<div class="pill${S.prac[0]===v?' on':''}" onclick="togPrac('${v}')">${labels[v]}</div>`});el.innerHTML=h}
function renderFilterAnalysis(){
const el=document.getElementById('filter-analysis');
if(!S.cats.length){el.innerHTML='';return}
let careers=S.subCareers.length?[...S.subCareers]:[];
if(!careers.length){el.innerHTML='';return}
let h='';
const seen=new Set();
careers.forEach(f=>{
 if(seen.has(f))return;
 seen.add(f);
 const port=getCareerPortability(f);
 if(!port)return;
 let level=port.level || 'HIGH';
 h+=`<div class="rc"><h4>${f}: ${level==='LOW'?'LOW ⚠️':level==='MEDIUM'?'MEDIUM ⚖️':'HIGH ✓'}</h4><p>${level==='LOW'?'Country-specific licensing. Study where you plan to practice.':level==='MEDIUM'?'Partially transferable. Some certifications or adjustments may be needed.':'Skills transfer globally. Study wherever fits.'}</p></div>`;
});
el.innerHTML=h
}
function renderFilterResult(){
const el=document.getElementById('filter-result');
let careers=S.subCareers.length?[...S.subCareers]:[];
if(!careers.length){el.innerHTML=guidanceMsg('Select careers above to see portability findings');return}

let hasLow=false;
let hasMedium=false;
let lowCareers=[];

careers.forEach(f=>{
 const port=getCareerPortability(f);
 if(!port) return;
 if(port.level === 'LOW'){ hasLow=true; lowCareers.push(f); }
 else if(port.level === 'MEDIUM') hasMedium=true;
});

let msg='';
if(hasLow){
 msg='<div class="rc"><div class="badge">⚠️ Lock-In</div><p>Some careers are tied to education or certification geography. Prioritize either geography or career before selecting a university.</p><p style="margin-top:6px"><b>Careers triggering this:</b> '+lowCareers.join(', ')+'</p></div>';
}
else if(hasMedium){
 msg='<div class="rc"><div class="badge">⚖️ Partial Flexibility</div><p>Some of your careers are more portable than others. You may need additional certifications, exams, or adjustments depending on where you work.</p></div>';
}
else{
 msg='<div class="rc"><div class="badge">✅ Fully Portable</div><p>All of your careers are portable. Choose a country to study in based on cost, culture, language, and fit.</p></div>';
}
el.innerHTML=msg;
}
function renderCCChips() {
  const el = document.getElementById('cc-chips');
  if (!COUNTRIES_LOADED) {
    el.innerHTML = '<p>Loading countries...</p>';
    setTimeout(renderCCChips, 100);
    return;
  }
  let h = '';
  Object.entries(COUNTRIES).forEach(([k, v]) => {
    h += `<div class="pill${S.cc.includes(k) ? ' on' : ''}" onclick="togCC('${k}')"><img src="${v.flag}" style="height:0.9em;vertical-align:middle"> ${v.name}</div>`;
  });
  el.innerHTML = h;
  renderCCTable();
}

function togCC(k) {
  if (S.cc.includes(k))
    S.cc = S.cc.filter(x => x !== k);
  else
    S.cc.push(k);
  saveState();
  renderCCChips();
  updateHdrCarousel();
  renderUniversities();
  renderInsights();
}
function renderCCTable() {
  const sel = S.cc;
  const el = document.getElementById('cc-table');
  if (sel.length < 1) {
    el.innerHTML = guidanceMsg('Select a country to view details');
    return;
  }

  // Define table attributes
  const attrs = [
    ['Tuition', (k) => {
      const val = getCountryTuition(k) || '—';
      const note = getCountryTuitionNote(k);
      return `${val}${note ? '<div class="note">' + note + '</div>' : ''}`;
    }, null],
    ['Degree Length', (k) => (getCountryDuration(k) || '—') + ' years'],
    ['Language', (k) => getCountryLanguage(k) || '—'],
    ['Change Majors?', (k) => getCountryChangePolicy(k) || '—'],
    ['After Graduation', (k) => getCountryPostGradOpportunities(k) || '—'],
    ['Financial Aid', (k) => getCountryFinancialAid(k) || '—'],
    ['Admissions', (k) => getCountryAdmissions(k) || '—'],
    ['Culture', (k) => getCountryCulture(k) || '—'],
    ['Apply At', (k) => getCountryPortal(k) || '—'],
    ['Resources', (k) => {
      const resources = getCountryResources(k) || [];
      return resources.map(r => `<a href="${r.u}" target="_blank">${r.t}</a>`).join(', ') || '—';
    }]
  ];

  const columnLabel = (k) => `${getCountryFlag(k)} ${getCountryName(k)} <span class="xr" onclick="togCC('${k}')">✕</span>`;
  const t = buildTableHTML(attrs, sel, columnLabel, 'cc-table');
  el.innerHTML = t;

  // Build insights
  let insights = [];
  const seenMsgs = new Set();

  // Vision alignment insights
  if (S.vision) {
    const eu = ['sweden', 'uk', 'germany', 'netherlands', 'france', 'italy', 'spain', 'denmark', 'ireland', 'no', 'ch'];
    const hasUS = sel.some(k => k === 'us' || k === 'canada');
    const hasEU = sel.some(k => eu.includes(k));
    let visionMsg = '';
    const workNote = (S.citizen && S.citizen.includes('EU')) ? ' As an EU citizen you can work across the EU after graduating.' : ' Without EU citizenship you\'ll need a work permit to stay and work after graduating.';

    if (hasUS && hasEU) {
      if (S.vision === 'In the US') {
        visionMsg = 'You prefer staying in the US long-term, but you\'ve selected European countries. Check that US employers in your field recognise a European degree.';
      } else if (S.vision === 'In Europe') {
        visionMsg = 'Your plan to work in Europe fits your European choices.' + workNote;
      } else if (S.vision === 'Anywhere globally') {
        visionMsg = 'Your flexible plan works with both US and European options. Pick based on other factors.';
      }
    } else if (hasEU && !hasUS) {
      if (S.vision === 'In the US') {
        visionMsg = 'You prefer staying in the US, but selected only European countries. Reconsider your country choices.';
      } else if (S.vision === 'In Europe' || S.vision === 'Anywhere globally') {
        visionMsg = 'Studying in Europe helps you build contacts there.' + workNote;
      }
    } else if (hasUS && !hasEU) {
      if (S.vision === 'In the US' || S.vision === 'Anywhere globally') {
        visionMsg = 'US study aligns with your 5-year vision.';
      } else if (S.vision === 'In Europe') {
        visionMsg = 'You want to work abroad, but studying in the US may make it harder to build international connections.';
      }
    }

    if (visionMsg && !seenMsgs.has(visionMsg)) {
      insights.push({ align: !visionMsg.includes('Reconsider'), msg: visionMsg });
      seenMsgs.add(visionMsg);
    }
  }

  // Cost alignment insights
  if (S.cost) {
    const costs = sel.map(k => getCountryCostTuition(k) || 0);
    const hasExpensive = costs.some(c => c > 30000);
    const hasAffordable = costs.some(c => c <= 30000);
    let costMsg = '';
    let isAlign = true;

    if (hasExpensive && hasAffordable) {
      costMsg = 'You\'ve selected both expensive and affordable countries. Consider which best matches your ' + S.cost.toLowerCase() + ' priority.';
      isAlign = false;
    } else {
      const insight = getCostInsight(sel, S.cost);
      if (insight) {
        costMsg = insight.msg;
        isAlign = insight.align;
      }
    }

    if (costMsg && !seenMsgs.has(costMsg)) {
      insights.push({ align: isAlign, msg: costMsg });
      seenMsgs.add(costMsg);
    }
  }

  // Language insights
  if (S.lang && S.cc.length > 0) {
    const langInsight = getLanguageInsight(S.cc[0], S.lang);
    if (langInsight && !seenMsgs.has(langInsight.msg)) {
      insights.push(langInsight);
      seenMsgs.add(langInsight.msg);
    }
  }

  // Citizenship insights
  if (S.citizen && S.citizen.length > 0) {
    const citizenInsights = [];
    S.citizen.forEach(cit => {
      const insight = getCitizenshipInsight(S.cc[0], cit);
      if (insight) citizenInsights.push(insight);
    });
    if (citizenInsights.length > 0) {
      const sample = citizenInsights[0];
      if (!seenMsgs.has(sample.msg)) {
        insights.push(sample);
        seenMsgs.add(sample.msg);
      }
    }
  }

  // Build carousel for mobile
  const carouselRows = attrs.map(([l, a]) => [l, (k) => {
    const cellData = a(k);
    let content = cellData;
    if (typeof cellData === 'object' && cellData.content !== undefined) {
      content = cellData.content;
    }
    return `<div>${content}</div>`;
  }]);

  const carousel = buildCarouselHTML(carouselRows, sel, (k) => `${getCountryFlag(k)} ${getCountryName(k)}`, 'cc-carousel');
  el.innerHTML = t + carousel;
  setTimeout(() => initCarousel('cc-carousel'), 50);
}

// DEMAND_MAP merged into careers.json — access via getSub(career)?.demand
function demandCell(d){
 if(!d) return '—';
 const v=Math.round(d.pct);
 if(v>0) return `+${v}%`;
 return `${v}%`;
}
function getDemandForCareer(name){
  const career = getSub(name);
  return career?.demand || null;
}
const HAS_US=true;
const HAS_EU=true;

function getDemandForCat(key){
  // Derive category demand from subcareers' demand percentages
  const subs = getCategorySubjects(key);
  if (!subs || Object.keys(subs).length === 0) return null;

  const demands = Object.values(subs)
    .map(subcareer => subcareer?.demand)
    .filter(d => d && typeof d.pct === 'number');

  if (demands.length === 0) return null;

  const avgPct = demands.reduce((sum, d) => sum + d.pct, 0) / demands.length;
  const labels = demands.map(d => d.label);

  // Determine overall label based on average percentage
  // Same scale as magnitude() in data/bls/refresh_bls.py
  let label;
  if (avgPct <= -1) label = 'Declining';
  else if (Math.abs(avgPct) < 1) label = 'Flat';
  else if (avgPct < 4) label = 'Low';
  else if (avgPct < 8) label = 'Moderate';
  else if (avgPct < 15) label = 'High';
  else label = 'Very high';

  return {
    label: label,
    pct: Math.round(avgPct * 10) / 10,
    period: '2025-35',
    src: null
  };
}

function fmt(n){return'$'+Math.round(n).toLocaleString()}

function info(k){
    const funding = getCountryFunding(k);
    return funding || {
      need:{what:'Varies',apply:'Check official sources',notes:''},
      merit:{what:'Varies',apply:'Check official sources',notes:''},
      external:{what:'Varies',apply:'Check official sources',notes:''},
      free:{what:'Varies',apply:'Check official sources',notes:''},
      timeline:'Varies',
      links:[]
    };
  }

function keyLinks(k){
 const d=info(k);
 const links=[];
    (Array.isArray(d.links)?d.links:[]).forEach(x=>links.push(x));
    const res=getCountryResources(k);
    res.slice(0,3).forEach(r=>links.push({t:r.t,u:r.u}));
    const seen=new Set();
    const uniq=[];
    links.forEach(l=>{ if(!l.u || seen.has(l.u)) return; seen.add(l.u); uniq.push(l); });
    const html = uniq.slice(0,6).map(l=>'<a href="'+l.u+'" target="_blank">'+l.t+'</a>').join(', ');
    return html || 'Check university website for funding opportunities';
  }


// Map internal selectivity values to display names
// ===== CAROUSEL BUILDER FOR UNIVERSITIES BY COUNTRY =====
// Long lists (e.g. all US private schools) are cut to the most selective UNI_DISPLAY_LIMIT
const UNI_DISPLAY_LIMIT = 100;
function uniLimitNote(total, country) {
  const us = country === 'us';
  const p = t => `<p style="color:var(--tx2);font-size:12px;margin:8px 0 0">${t}</p>`;
  let h = total > UNI_DISPLAY_LIMIT
    ? p(us ? `Showing the ${UNI_DISPLAY_LIMIT} most selective of ${total.toLocaleString()}. Choose selectivity levels, careers, or in-state schools above to narrow the list.`
           : `Showing ${UNI_DISPLAY_LIMIT} of ${total.toLocaleString()}: those with the best research rank first, then the largest. Choose careers above to narrow the list.`)
    : '';
  h += p('Research rank: from the Leiden Ranking (CWTS, Leiden University; CC0 data), based on how often a university\'s research is cited by other researchers, worldwide. It doesn\'t measure teaching.');
  if (!us && country !== 'canada') h += p('Programs here are estimated from how many students each university has in each broad field of study, so check the university\'s own course list.');
  return h;
}

function buildUniversitiesCarouselByCountry(data) {
  const { country, countryCode, careerUniMap } = data;
  const total = data.universities.length;
  const universities = data.universities.slice(0, UNI_DISPLAY_LIMIT);
  
  let carouselHTML = `<div class="uni-country-carousel-section">
    <div class="uni-country-title"><img src="${COUNTRIES[country].flag}" style="height:0.9em;vertical-align:middle"> ${COUNTRIES[country].name} (${total})</div>${uniLimitNote(total, country)}
    <div class="uni-country-carousel-wrap">
      <div class="uni-country-carousel">`;
  
  universities.forEach(u => {
    const locationStr = u.country === 'us'
      ? (u.city ? (u.city.includes(',') ? u.city : `${u.city}, ${u.state}`) : u.state)
      : (u.province ? `${u.city}, ${u.province}` : u.city);

    // Determine tuition to display
    let tuitionDisplay = formatTuition(u.tuition);
    let tuitionNote = '';

    if(countryCode === 'us') {
      // For US universities, show tuition based on preference
      if(parseInt(u.tuition) === 0) tuitionNote = ' (for military service)';
      if(S.inStateTuitionPref === 'in-state-public' && u.tuition_instate) {
        tuitionDisplay = formatTuition(u.tuition_instate);
      } else if(S.inStateTuitionPref === 'out-of-state-public' && u.tuition_outofstate) {
        tuitionDisplay = formatTuition(u.tuition_outofstate);
      } else if(S.inStateTuitionPref === 'private') {
        tuitionDisplay = formatTuition(u.tuition);
      } else {
        tuitionDisplay = formatTuition(u.tuition);
      }
    } else if(u.country !== 'us' && S.citizen && S.citizen.length > 0) {
      // Prioritize EU citizenship if present
      const hasEU = S.citizen.includes('EU');
      const hasUS = S.citizen.includes('US');

      if(hasEU && u.tuition_eu !== undefined) {
        // Use EU rate from universities.json
        const euRate = parseInt(u.tuition_eu);
        if(euRate === 0) {
          tuitionDisplay = 'FREE';
        } else {
          tuitionDisplay = `$${euRate.toLocaleString()}`;
        }
        tuitionNote = ` ${u.tuition_eu_note || '(EU rate)'}`;
      } else if(hasUS) {
        tuitionNote = ' (intl)';
      }
    }

    // Find which selected careers this university offers
    const offeredCareers = [];
    S.subCareers.forEach(career => {
      const careerUnis = careerUniMap[career] || [];
      if(careerUnis.some(cu => cu.name === u.name)){
        offeredCareers.push(career);
      }
    });

    const programsStr = offeredCareers.length > 0 ? offeredCareers.join(', ') : '—';
    const selectivityColor = u.selectivity === 'Very selective' ? '#c83232' : u.selectivity === 'Selective' ? '#9664c8' : '#6496c8';
    const selectivityBg = u.selectivity === 'Very selective' ? 'rgba(200,50,50,.2)' : u.selectivity === 'Selective' ? 'rgba(150,100,200,.2)' : 'rgba(100,150,200,.2)';
    const uniType = u.country === 'us' ? (u.type === 'Public' ? 'Public' : 'Private') : null;

    carouselHTML += `<div class="uni-card">
      <div class="uni-card-header">${u.name}</div>
      <div class="uni-card-body">
        <div class="uni-card-row"><span class="uni-label">Location</span> <span class="uni-value">${locationStr}</span></div>`;
    if(countryCode === 'us'){
      carouselHTML += `<div class="uni-card-row"><span class="uni-label">Type</span> <span class="uni-value">${uniType}</span></div>`;
    }
    carouselHTML += `<div class="uni-card-row"><span class="uni-label">Admission</span> <span class="uni-value">${formatAdmission(u)}</span></div>
        <div class="uni-card-row"><span class="uni-label">Students</span> <span class="uni-value">${u.student_pop ? parseInt(u.student_pop).toLocaleString() : '—'}</span></div>
        <div class="uni-card-row"><span class="uni-label">Tuition</span> <span class="uni-value"><strong>${tuitionDisplay}</strong><span style="font-size:11px">${tuitionNote}</span></span></div>
        <div class="uni-card-row"><span class="uni-label">Programs</span> <span class="uni-value">${programsStr}</span></div>
        <div class="uni-card-row"><span class="uni-label">Selectivity</span> <span class="uni-value">${u.selectivity ? `<span style="padding:2px 6px;border-radius:3px;font-size:11px;font-weight:600;background:${selectivityBg};color:${selectivityColor}">${SELECTIVITY_DISPLAY[u.selectivity] || u.selectivity}</span>` : (u.country === 'us' ? '—' : 'Grades-based')}</span></div>
        <div class="uni-card-row"><span class="uni-label">Research rank</span> <span class="uni-value">${formatResearchRank(u)}</span></div>
      </div>
    </div>`;
  });
  
  carouselHTML += `</div>
      <div class="uni-country-indicator">University 1 of ${universities.length}</div>
    </div>
  </div>`;
  
  return carouselHTML;
}

function renderUniversities(){
  const host = document.getElementById('uni-content');
  if(!host) return;
  if(!COUNTRIES_LOADED || !UNIVERSITIES_LOADED){host.innerHTML='<p>Loading universities...</p>';setTimeout(renderUniversities,100);return}
  // Render country pills
  const ccPills = document.getElementById('uni-country-pills');
  if(ccPills){
    let h = '';
    Object.entries(COUNTRIES).forEach(([k,v])=>{
      h += `<div class="pill${S.cc.includes(k)?' on':''}" onclick="togCC('${k}');renderUniversities()"><img src="${v.flag}" style="height:0.9em;vertical-align:middle"> ${v.name}</div>`;
    });
    ccPills.innerHTML = h;
  }
  
  // Mapping from country name keys to database codes
  const countryCodeMap = {
    'us': 'us',
    'uk': 'uk',
    'sweden': 'se',
    'germany': 'de',
    'netherlands': 'nl',
    'france': 'fr',
    'italy': 'it',
    'spain': 'es',
    'denmark': 'dk',
    'ireland': 'ie',
    'canada': 'ca'
  };
  
  // Render NC preference pills and show/hide selector based on state selection
  const selectorContainer = document.getElementById('uni-instate-selector');
  const ncPills = document.getElementById('uni-instate-pills');
  if(selectorContainer && ncPills){
    selectorContainer.style.display = 'block';
    if(!S.stateOfResidency){
      // Show disabled state if no state selected
      ncPills.innerHTML = '<div style="color:var(--tx2);font-size:13px;padding:8px;text-align:center">Select a state of residency on the Discovery tab to see options</div>';
      ncPills.style.pointerEvents = 'none';
      ncPills.style.opacity = '0.5';
    } else {
      // Show enabled selector if state selected
      ncPills.style.pointerEvents = 'auto';
      ncPills.style.opacity = '1';
      const stateAbbrev = S.stateOfResidency;
      let h = '<div class="pills" data-q="inStateTuitionPref">';
      h += `<div class="pill${S.inStateTuitionPref === 'in-state-public' ? ' on' : ''}\" onclick="setInStatePref('in-state-public')">In-state Public (${stateAbbrev})</div>`;
      h += `<div class="pill${S.inStateTuitionPref === 'out-of-state-public' ? ' on' : ''}\" onclick="setInStatePref('out-of-state-public')">Out-of-state Public</div>`;
      h += `<div class="pill${S.inStateTuitionPref === 'private' ? ' on' : ''}\" onclick="setInStatePref('private')">Private</div>`;
      h += '</div>';
      ncPills.innerHTML = h;
    }
  }
  
  // Render selectivity pills (in container with data-q to match Discovery page structure)
  const selPills = document.getElementById('uni-selectivity-pills');
  if(selPills){
    const selOptions = ['Very selective', 'Selective', 'Less selective'];
    let h = '<div class="pills" data-q="uniSelectivity">';
    selOptions.forEach(option => {
      const isSelected = S.uniSelectivity && S.uniSelectivity.includes(option);
      h += `<div class="pill${isSelected ? ' on' : ''}" onclick="pickN('uniSelectivity',this)">${option}</div>`;
    });
    h += '</div>';
    selPills.innerHTML = h;
  }

  if(!S.subCareers.length||!S.cc.length){
    host.innerHTML=guidanceMsg('Select careers and countries to see university recommendations');
    return;
  }
  
  // Build mapping of career -> universities for each subject
  const careerUniMap = {};
  S.subCareers.forEach(career => {
    const qsSubject = CAREER_TO_QS_SUBJECT[career];
    if(qsSubject){
      careerUniMap[career] = getUniversitiesByProgram(qsSubject);
    }
  });
  
  Object.entries(careerUniMap).forEach(([career, unis]) => {
    const nonUS = unis.filter(u => u.country !== 'us').length;
  });
  
  // Build tables for each country
  let html = '';
  
  S.cc.forEach(country => {
    // Convert country name key to database code
    const countryCode = countryCodeMap[country] || country;
    
    // Collect all universities for this country across all careers
    const allCountryUnis = new Map(); // name -> uni object

    // If no careers selected, show ALL universities for this country
    // Otherwise, only show universities offering selected careers
    let uniArrays = S.subCareers.length === 0 ? [getUniversitiesByCountry(countryCode)] : Object.values(careerUniMap);

    uniArrays.forEach(unis => {
      unis.filter(u => u.country === countryCode).forEach(u => {
        if(!allCountryUnis.has(u.name)) {
          allCountryUnis.set(u.name, u);
        }
      });
    });
    
    // Apply global filters (selectivity, NC preference)
    let filteredUnis = Array.from(allCountryUnis.values());
    
    // Apply program filter
    const selectedSubjects = new Set();
    S.subCareers.forEach(career => {
      const qsSubject = CAREER_TO_QS_SUBJECT[career];
      if(qsSubject) selectedSubjects.add(qsSubject);
    });

    // If careers are selected, filter universities to only those with matching programs
    if(selectedSubjects.size > 0) {
      filteredUnis = filteredUnis.filter(u => {
        if (!u.programs) return false;  // Exclude universities without program data when filtering by programs
        const hasProgram = u.programs.some(p => selectedSubjects.has(p));
        return hasProgram;
      });
    }
    // If no careers selected, show all universities (no program filtering)
    
    // Apply selectivity filter (multi-select)
    if(S.uniSelectivity && S.uniSelectivity.length > 0){
      filteredUnis = filteredUnis.filter(u => u.country !== 'us' || S.uniSelectivity.includes(u.selectivity));  // US only: other countries have no comparable admit-rate tiers
    }
    
    // Apply state filter and university type filter based on preference (US only)
    if(countryCode === 'us' && S.inStateTuitionPref){
      if(S.inStateTuitionPref === 'in-state-public' && S.stateOfResidency){
        // Show only public universities in the selected state
        filteredUnis = filteredUnis.filter(u => u.state === S.stateOfResidency && u.type === 'Public');
      } else if(S.inStateTuitionPref === 'out-of-state-public' && S.stateOfResidency){
        // Show only public universities NOT in the selected state
        filteredUnis = filteredUnis.filter(u => u.state !== S.stateOfResidency && u.type === 'Public');
      } else if(S.inStateTuitionPref === 'private'){
        // Show only private universities (both not-for-profit and for-profit)
        filteredUnis = filteredUnis.filter(u => u.type !== 'Public');
      }
    }
    
    // Sort universities by selectivity (acceptance rate)
    filteredUnis.sort((a,b) => admissionSortKey(a) - admissionSortKey(b));
    const totalUnis = filteredUnis.length;
    filteredUnis = filteredUnis.slice(0, UNI_DISPLAY_LIMIT);
    
    // Build country section
    html += `<div style="margin:20px 0;padding:12px;background:rgba(100,150,200,.08);border:1px solid rgba(100,150,200,.2);border-radius:6px">
      <h3 style="margin:0 0 12px 0;font-size:18px"><img src="${COUNTRIES[country].flag}" style="height:0.9em;vertical-align:middle"> ${COUNTRIES[country].name} (${totalUnis})</h3>${uniLimitNote(totalUnis, country)}`;
    
    if(filteredUnis.length === 0){
      html += '<p style="color:var(--tx2);margin:0">No universities match your preferences</p>';
    } else {
      // Build table: universities with their matching careers
      let tuitionLabel = 'Tuition/yr';
      if(countryCode === 'us' && S.inStateTuitionPref){
        if(S.inStateTuitionPref === 'in-state-public') tuitionLabel = 'Tuition/yr (In-state)';
        else if(S.inStateTuitionPref === 'out-of-state-public') tuitionLabel = 'Tuition/yr (Out-of-state)';
        else if(S.inStateTuitionPref === 'private') tuitionLabel = 'Tuition/yr (Private)';
      }
      html += '<table style="width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed">';
      html += '<colgroup>';
      html += '<col style="width:15%">';  // University
      html += '<col style="width:12%">';  // Location
      if(countryCode === 'us'){
        html += '<col style="width:7%">';   // Public/Private (US only)
      }
      html += '<col style="width:8%">';   // Admission
      html += '<col style="width:10%">';  // Tuition/yr
      html += '<col style="width:8%">';   // Students
      html += '<col style="width:20%">';  // Programs
      html += '<col style="width:10%">';  // Selectivity
      html += '<col style="width:9%">';   // Research rank
      html += '</colgroup>';
      html += '<thead><tr style="background:rgba(100,150,200,.1);border-bottom:2px solid rgba(100,150,200,.3)">';
      html += '<th style="padding:8px;text-align:left;font-weight:700;overflow:hidden;text-overflow:ellipsis">University</th>';
      html += '<th style="padding:8px;text-align:left;font-weight:700;overflow:hidden;text-overflow:ellipsis">Location</th>';
      if(countryCode === 'us'){
        html += '<th style="padding:8px;text-align:left;font-weight:700;overflow:hidden;text-overflow:ellipsis">Type</th>';
      }
      html += '<th style="padding:8px;text-align:center;font-weight:700;overflow:hidden;text-overflow:ellipsis">Admission</th>';
      html += '<th style="padding:8px;text-align:right;font-weight:700;overflow:hidden;text-overflow:ellipsis">' + tuitionLabel + '</th>';
      html += '<th style="padding:8px;text-align:right;font-weight:700;overflow:hidden;text-overflow:ellipsis">Students</th>';
      html += '<th style="padding:8px;text-align:left;font-weight:700;overflow:hidden;text-overflow:ellipsis">Programs</th>';
      html += '<th style="padding:8px;text-align:center;font-weight:700;overflow:hidden;text-overflow:ellipsis;word-wrap:break-word">Selectivity</th>';
      html += '<th style="padding:8px;text-align:center;font-weight:700;overflow:hidden;text-overflow:ellipsis;word-wrap:break-word">Research rank</th>';
      html += '</tr></thead>';
      html += '<tbody>';
      
      filteredUnis.forEach(u => {
        const locationStr = u.country === 'us'
          ? (u.city ? (u.city.includes(',') ? u.city : `${u.city}, ${u.state}`) : u.state)
          : (u.province ? `${u.city}, ${u.province}` : u.city);

        // Determine tuition to display
        let tuitionDisplay = formatTuition(u.tuition);
        let tuitionNote = '';

        if(countryCode === 'us') {
          // For US universities, show tuition based on preference
          if(parseInt(u.tuition) === 0) tuitionNote = ' (for military service)';
          if(S.inStateTuitionPref === 'in-state-public' && u.tuition_instate) {
            tuitionDisplay = formatTuition(u.tuition_instate);
          } else if(S.inStateTuitionPref === 'out-of-state-public' && u.tuition_outofstate) {
            tuitionDisplay = formatTuition(u.tuition_outofstate);
          } else if(S.inStateTuitionPref === 'private') {
            // For private universities, use the main tuition field
            tuitionDisplay = formatTuition(u.tuition);
          } else {
            tuitionDisplay = formatTuition(u.tuition);
          }
        } else if(u.country !== 'us' && S.citizen && S.citizen.length > 0) {
          // Prioritize EU citizenship if present
          const hasEU = S.citizen.includes('EU');
          const hasUS = S.citizen.includes('US');

          if(hasEU && u.tuition_eu !== undefined) {
            // Use EU rate from universities.json
            const euRate = parseInt(u.tuition_eu);
            if(euRate === 0) {
              tuitionDisplay = 'FREE';
            } else {
              tuitionDisplay = `$${euRate.toLocaleString()}`;
            }
            tuitionNote = ` ${u.tuition_eu_note || '(EU rate)'}`;
          } else if(hasUS) {
            // US citizens pay international rates everywhere
            tuitionNote = ' (intl)';
          }
        }

        // Find which selected careers this university offers
        const offeredCareers = [];
        S.subCareers.forEach(career => {
          const careerUnis = careerUniMap[career] || [];
          if(careerUnis.some(cu => cu.name === u.name)){
            offeredCareers.push(career);
          }
        });

        const programsStr = offeredCareers.length > 0 ? offeredCareers.join(', ') : '—';
        const selectivityColor = u.selectivity === 'Very selective' ? '#c83232' : u.selectivity === 'Selective' ? '#9664c8' : '#6496c8';
        const selectivityBg = u.selectivity === 'Very selective' ? 'rgba(200,50,50,.2)' : u.selectivity === 'Selective' ? 'rgba(150,100,200,.2)' : 'rgba(100,150,200,.2)';

        const studentPop = u.student_pop ? parseInt(u.student_pop).toLocaleString() : '—';
        const uniType = u.country === 'us' ? (u.type === 'Public' ? 'Public' : 'Private') : null;

        html += `<tr style="border-bottom:1px solid rgba(100,150,200,.15);background:#fff" onmouseover="this.style.background='rgba(100,150,200,.08)'" onmouseout="this.style.background='#fff'">
          <td style="padding:8px;background:rgba(241,245,249,.5)"><strong>${u.name}</strong></td>
          <td style="padding:8px;background:#fff">${locationStr}</td>`;
        if(countryCode === 'us'){
          html += `<td style="padding:8px;background:#fff">${uniType}</td>`;
        }
        html += `<td style="padding:8px;text-align:center;background:#fff">${formatAdmission(u)}</td>
          <td style="padding:8px;text-align:right;color:var(--tx2);font-size:13px;background:#fff">${tuitionDisplay}<span style="font-size:13px;color:var(--tx2)">${tuitionNote}</span></td>
          <td style="padding:8px;text-align:right;color:var(--tx2);background:#fff">${studentPop}</td>
          <td style="padding:8px;font-size:13px;color:var(--tx1);background:#fff">${programsStr}</td>
          <td style="padding:8px;text-align:center;background:#fff">${u.selectivity ? `<span style="padding:2px 6px;border-radius:3px;font-size:13px;font-weight:600;background:${selectivityBg};color:${selectivityColor}">${SELECTIVITY_DISPLAY[u.selectivity] || u.selectivity}</span>` : (u.country === 'us' ? '—' : 'Grades-based')}</td>
          <td style="padding:8px;text-align:center;background:#fff">${formatResearchRank(u)}</td>
        </tr>`;
      });
      
      html += '</tbody></table>';
    }
    html += '</div>';
  });
  
  // Build stacked carousel sections for mobile (one section per country)
  let carouselHTML = '<div class="uni-carousel-wrap" id="uni-carousel">';
  
  S.cc.forEach(country => {
    const countryCode = countryCodeMap[country] || country;
    
    // Collect all universities for this country across all careers
    const allCountryUnis = new Map();
    
    Object.values(careerUniMap).forEach(unis => {
      unis.filter(u => u.country === countryCode).forEach(u => {
        if(!allCountryUnis.has(u.name)) {
          allCountryUnis.set(u.name, u);
        }
      });
    });
    
    // Apply filters (same as table)
    let filteredUnis = Array.from(allCountryUnis.values());
    
    const selectedSubjects = new Set();
    S.subCareers.forEach(career => {
      const qsSubject = CAREER_TO_QS_SUBJECT[career];
      if(qsSubject) selectedSubjects.add(qsSubject);
    });
    
    filteredUnis = filteredUnis.filter(u => {
      if (!u.programs) return true;
      const hasProgram = u.programs.some(p => selectedSubjects.has(p));
      return hasProgram;
    });
    
    // Apply selectivity filter (multi-select)
    if(S.uniSelectivity && S.uniSelectivity.length > 0){
      filteredUnis = filteredUnis.filter(u => u.country !== 'us' || S.uniSelectivity.includes(u.selectivity));  // US only: other countries have no comparable admit-rate tiers
    }

    if(countryCode === 'us' && S.inStateTuitionPref){
      if(S.inStateTuitionPref === 'in-state-public' && S.stateOfResidency){
        // Show only public universities in the selected state
        filteredUnis = filteredUnis.filter(u => u.state === S.stateOfResidency && u.type === 'Public');
      } else if(S.inStateTuitionPref === 'out-of-state-public' && S.stateOfResidency){
        // Show only public universities NOT in the selected state
        filteredUnis = filteredUnis.filter(u => u.state !== S.stateOfResidency && u.type === 'Public');
      } else if(S.inStateTuitionPref === 'private'){
        // Show only private universities
        filteredUnis = filteredUnis.filter(u => u.type !== 'Public');
      }
    }
    
    filteredUnis.sort((a,b) => admissionSortKey(a) - admissionSortKey(b));
    
    // Build carousel slide for this country
    carouselHTML += buildUniversitiesCarouselByCountry({ country, countryCode, universities: filteredUnis, careerUniMap });
  });
  
  carouselHTML += '</div>';
  
  // Wrap table in container div
  const tableContainerHTML = `<div class="uni-table-container">${html}</div>`;
  
  host.innerHTML = tableContainerHTML + carouselHTML;
  
  // Initialize carousels for each country section
  setTimeout(() => {
    const countryWrappers = document.querySelectorAll('.uni-country-carousel-wrap');
    countryWrappers.forEach((wrapper, idx) => {
      const id = `uni-country-${idx}`;
      wrapper.id = id;
      initCarousel(id, '.uni-country-carousel');
    });
  }, 50);
}


function renderScholar(){
  const host=document.getElementById('scholar-table');
  if(!host) return;
  if(!CAREERS_LOADED){host.innerHTML='<p>Loading careers...</p>';setTimeout(renderScholar,100);return}

  // Render country pills
  const pillsHost = document.getElementById('scholar-cc-pills');
  if(pillsHost) {
    let h = '';
    Object.entries(COUNTRIES).forEach(([k,v]) => {
      h += `<div class="pill${S.cc.includes(k) ? ' on' : ''}" onclick="togCC('${k}'); renderScholar()"><img src="${v.flag}" style="height:0.9em;vertical-align:middle"> ${v.name}</div>`;
    });
    pillsHost.innerHTML = h;
  }

  // Assumption: user has BOTH US and EU citizenship.
  const sel = (Array.isArray(S.cc) && S.cc.length) ? S.cc.filter(k => COUNTRIES[k]) : [];
  if(!sel.length){
    host.innerHTML=guidanceMsg('Select a country to view details');
    return;
  }

  // This tab is intentionally about free contributions only.
  // If an item is primarily a LOAN or repayable support, we mark it N/A here.
  // We separate the main scholarship categories and embed "how to apply" in each.


  function info(k){
    // Default mapping for countries not yet fully modeled.
    return getCountryFunding(k) || {
      need:{what:'Varies',apply:'Check official sources',notes:''},
      merit:{what:'Varies',apply:'Check official sources',notes:''},
      external:{what:'Varies',apply:'Check official sources',notes:''},
      free:{what:'Varies',apply:'Check official sources',notes:''},
      timeline:'Varies',
      links:[]
    };
  }

  function keyLinks(k){
 const d=info(k);
 const links=[];
    (Array.isArray(d.links)?d.links:[]).forEach(x=>links.push(x));
    const res=getCountryResources(k) || [];
    res.slice(0,3).forEach(r=>links.push({t:r.t,u:r.u}));
    const seen=new Set();
    const uniq=[];
    links.forEach(l=>{ if(!l.u || seen.has(l.u)) return; seen.add(l.u); uniq.push(l); });
    const html = uniq.slice(0,6).map(l=>'<a href="'+l.u+'" target="_blank">'+l.t+'</a>').join(', ');
    return html || 'Check university website for funding opportunities';
  }

  // Row helpers: embed how-to in each category.
  function catCell(k, cat){
    const d=info(k);
    const c=d[cat] || {};
    const what=c.what || 'N/A';
    const apply=c.apply || '';
    const notes=c.notes || '';
    let out='<b>What:</b> '+what;
    if(apply) out+='<br><b>How:</b> '+apply;
    if(notes) out+='<br><span class="note"><b>Note:</b> '+notes+'</span>';
    return out;
  }

  const rows=[
    ['Need based aid', k => catCell(k,'need')],
    ['Merit based aid', k => catCell(k,'merit')],
    ['External aid', k => catCell(k,'external')],
    ['Other aid', k => catCell(k,'free')],
    ['Typical timeline', k => (info(k).timeline || 'Varies')],
    ['Key links', k => (keyLinks(k) || '')]
  ];

  const t = buildTableHTML(rows, sel, (k) => `<img src="${COUNTRIES[k].flag}" style="height:0.9em;vertical-align:middle"> ${COUNTRIES[k].name}`, 'scholar-table');
  let insights=[];
  // Insights are now only on Insights tab
  
  // Mobile carousel
  const carouselRows = rows.map(([label, fn]) => [
    label,
    (k) => {
      const cellHtml = fn(k);
      return `<div style="font-size:13px;line-height:1.4">${cellHtml}</div>`;
    }
  ]);
  
  const carousel = buildCarouselHTML(carouselRows, sel, (k) => `<img src="${COUNTRIES[k].flag}" style="height:0.9em;vertical-align:middle"> ${COUNTRIES[k].name}`, 'scholar-carousel');
  host.innerHTML = t + carousel;
  
  // Initialize carousel
  setTimeout(()=>initCarousel('scholar-carousel'), 50);
}
function renderCostChips(){const el=document.getElementById('cost-chips');if(!COUNTRIES_LOADED){el.innerHTML='Loading...';setTimeout(renderCostChips,100);return;}let h='';Object.entries(COUNTRIES).forEach(([k,v])=>{h+=`<div class="pill${S.costCC.includes(k)?' on':''}" onclick="togCost('${k}')"><img src="${v.flag}" style="height:0.9em;vertical-align:middle"> ${v.name}</div>`});el.innerHTML=h;const pubprivToggle=document.getElementById('pubpriv-toggle');const instateToggle=document.getElementById('instate-toggle');if(S.costCC.includes('us')){pubprivToggle.style.display='block';updatePubPrivToggleUI();if(!S.usUniversityType)S.usUniversityType='public';if(S.usUniversityType==='public'){instateToggle.style.display='block';if(S.stateOfResidency){instateToggle.style.pointerEvents='auto';instateToggle.style.opacity='1';const title=document.getElementById('instate-title');const stateInstate=TUITION_AVERAGES.instate[S.stateOfResidency]||8000;title.textContent='Tuition for '+S.stateOfResidency+' resident';document.getElementById('instate-out').textContent='Out-of-state (~$'+Math.round(TUITION_AVERAGES.outofstate/1000)+'k/yr)';document.getElementById('instate-in').textContent='In-state (~$'+Math.round(stateInstate/1000)+'k/yr)';if(S.inStateToggle===false){S.inStateToggle=true;toggleInStateTuition(true)}else{updateInStateToggleUI()}}else{instateToggle.style.pointerEvents='none';instateToggle.style.opacity='0.5';const title=document.getElementById('instate-title');title.textContent='Select a state of residency on the Discovery tab';}}else{instateToggle.style.display='none';S.inStateToggle=false}}else{pubprivToggle.style.display='none';instateToggle.style.display='none';S.usUniversityType=null;S.inStateToggle=false}renderCostTable()}
function toggleInStateTuition(isInstate){S.inStateToggle=isInstate;saveState();const instateIn=document.getElementById('instate-in');const instateOut=document.getElementById('instate-out');if(isInstate){instateIn.classList.add('on');instateOut.classList.remove('on')}else{instateOut.classList.add('on');instateIn.classList.remove('on')}}
function setUSUniversityType(type){S.usUniversityType=type;saveState();updatePubPrivToggleUI();renderCostChips()}
function updatePubPrivToggleUI(){const publicBtn=document.getElementById('pubpriv-public');const privateBtn=document.getElementById('pubpriv-private');if(S.usUniversityType==='private'){privateBtn.classList.add('on');publicBtn.classList.remove('on')}else{publicBtn.classList.add('on');privateBtn.classList.remove('on')}}
function updateInStateToggleUI(){const instateIn=document.getElementById('instate-in');const instateOut=document.getElementById('instate-out');if(S.inStateToggle){instateIn.classList.add('on');instateOut.classList.remove('on')}else{instateOut.classList.add('on');instateIn.classList.remove('on')}}
// Tuition used by every cost calculation: for the US it follows the public/private and in-state
// choices (IPEDS averages); other countries use countries.json by citizenship.
function getCostTuition(k){return k==='us'?getUSBaseTuition():getCountryCostTuition(k)}
function getUSBaseTuition(){const type=S.usUniversityType||'public';if(type==='private'){return TUITION_AVERAGES.private}if(S.inStateToggle){const state=S.stateOfResidency;if(state&&TUITION_AVERAGES.instate[state]){return TUITION_AVERAGES.instate[state]}return 8000}return TUITION_AVERAGES.outofstate}
function togCost(k){if(S.costCC.includes(k))S.costCC=S.costCC.filter(x=>x!==k);else S.costCC.push(k);saveState();renderCostChips()}
// ===== COST CALCULATION HELPER =====
function calculateCostData(countryCode, scholarship, savingsTotal, workContrib, parentContrib, interestRate, loanYears) {
  const rate = interestRate / 100 / 12;
  const months = loanYears * 12;

  // Get base tuition (handles NC in-state filter for US)
  const baseTuition = getCostTuition(countryCode);

  const c = getCountryCostBreakdown(countryCode) || {room: 0, books: 0, personal: 0, travel: 0};
  const y = parseFloat(getCountryDuration(countryCode));
  const adjTui = Math.max(0, Math.round(baseTuition - (+scholarship || 0) / y));  // scholarship slider = total for the whole degree
  const yearTotal = adjTui + (c.room || 0) + (c.books || 0) + (c.personal || 0) + (c.travel || 0);
  const annualSavings = savingsTotal / y;
  const totalSupport = workContrib + parentContrib + annualSavings;
  const afterSupport = Math.max(0, yearTotal - totalSupport);

  const totalCost = afterSupport * y;
  const grossCost = (Math.round(baseTuition) + (c.room || 0) + (c.books || 0) + (c.personal || 0) + (c.travel || 0)) * y;

  let monthlyPayment = 0;
  let totalRepaid = 0;
  if (totalCost > 0 && rate > 0) {
    monthlyPayment = totalCost * (rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1);
    totalRepaid = monthlyPayment * months;
  } else if (totalCost > 0) {
    totalRepaid = totalCost;
  }

  const interest = totalRepaid - totalCost;

  let tuitionDetails = getCountryTuitionNote(countryCode);
  if(countryCode === 'us'){
    const type = S.usUniversityType || 'public';
    if(type === 'private'){
      tuitionDetails = 'Private university average: $' + TUITION_AVERAGES.private.toLocaleString() + '/yr';
    } else if(S.inStateToggle && S.stateOfResidency){
      const stateAvg = TUITION_AVERAGES.instate[S.stateOfResidency] || 8000;
      tuitionDetails = S.stateOfResidency + ' public in-state average: $' + stateAvg.toLocaleString() + '/yr';
    } else {
      tuitionDetails = 'National public out-of-state average: $' + TUITION_AVERAGES.outofstate.toLocaleString() + '/yr';
    }
  }

  return {
    grossCost: grossCost,
    tuition: adjTui,
    housing: c.room,
    books: c.books,
    personal: c.personal,
    travel: c.travel,
    tuitionDetails: tuitionDetails,
    years: y,
    totalCost,
    monthlyPayment: Math.round(monthlyPayment),
    totalRepaid: Math.round(totalRepaid),
    interest: Math.round(interest)
  };
}

function renderCostTable(){
  const sel=S.costCC;
  const el=document.getElementById('cost-table');
  const sr=document.getElementById('cost-sliders');
  const pgDiscl=document.getElementById('postgrad-disclaimer');
  
  if(!sel.length){
    el.innerHTML=guidanceMsg('Select a country to view details');
    sr.style.display='none';
    pgDiscl.style.display='none';
    return;
  }
  
  sr.style.display='block';
  
  // Post-grad disclaimer - always display
  pgDiscl.style.display='block';
  let msg='The costs shown below are for undergraduate/bachelor\'s degree programs only. If you pursue graduate or postgraduate studies, plan for additional years of tuition and living costs. PhD programs are often paid for via assistantships, but this varies by field and by school.';
  document.getElementById('postgrad-message').innerHTML=msg;
  
  // Get slider values
  const scholarshipAmount=+document.getElementById('sl-schol').value;
  const savingsTotal=+(document.getElementById('sl-savings')?.value||0);
  const work=+document.getElementById('sl-work').value;
  const parent=+(document.getElementById('sl-parent')?.value||0);
  const rate=+document.getElementById('sl-rate').value/100/12;
  const yrs=+document.getElementById('sl-yrs').value;
  const months=yrs*12;

  // Store slider values in state (keep as numbers for proper restoration)
  S.scholarshipAmount = +document.getElementById('sl-schol').value;
  S.collegeSavings = savingsTotal > 0 ? savingsTotal : null;
  S.partTimeWork = work > 0 ? work : null;
  S.familySupport = parent > 0 ? parent : null;
  S.loanRate = +document.getElementById('sl-rate').value;
  S.loanRepaymentYears = yrs;

  // Update slider display values
  document.getElementById('sl-schol-v').textContent=fmt(document.getElementById('sl-schol').value);
  if(document.getElementById('sl-savings-v')){
    document.getElementById('sl-savings-v').textContent=fmt(savingsTotal);
  }
  if(document.getElementById('sl-parent-v')){
    document.getElementById('sl-parent-v').textContent=fmt(parent)+'/yr';
  }
  document.getElementById('sl-work-v').textContent=fmt(work)+'/yr';
  document.getElementById('sl-rate-v').textContent=document.getElementById('sl-rate').value+'%';
  document.getElementById('sl-yrs-v').textContent=yrs+' yrs';
  
  // Calculate data for all selected countries
  const costDataMap={};
  sel.forEach(k=>{
    costDataMap[k]=calculateCostData(k, document.getElementById('sl-schol').value, savingsTotal, work, parent, document.getElementById('sl-rate').value, yrs);
  });
  
  // Build table HTML
  const rows=[['Tuition','tui'],['Housing & Food','room'],['Books & Supplies','books'],['Personal / Living','personal'],['Travel','travel']];
  let t='<table class="ct"><thead><tr><th></th>';
  
  sel.forEach(k=>{
    t+=`<th class="ch"><img src="${COUNTRIES[k].flag}" style="height:0.9em;vertical-align:middle"> ${COUNTRIES[k].name} <span class="xr" onclick="togCost('${k}')">✕</span></th>`;
  });
  t+='</tr></thead><tbody>';
  
  // Tuition Details row
  t+='<tr class="res-row"><td class="al">Tuition Details</td>';
  sel.forEach(k=>{
    t+=`<td>${costDataMap[k].tuitionDetails}</td>`;
  });
  t+='</tr>';
  
  // Detail rows
  rows.forEach(([l,a])=>{
    t+='<tr><td class="al">'+l+'</td>';
    sel.forEach(k=>{
      const data=costDataMap[k];
      let v=0;
      if(a==='tui')v=data.tuition;
      else if(a==='room')v=data.housing;
      else if(a==='books')v=data.books;
      else if(a==='personal')v=data.personal;
      else if(a==='travel')v=data.travel;
      
      const cls=(a==='tui'&&v<=0)?' class="win"':'';
      t+=`<td${cls}>${fmt(Math.max(0,v))}/yr${a==='tui'&&scholarshipAmount>0?' <span style="color:var(--ok);font-size:12px">(−'+fmt(Math.round(scholarshipAmount/data.years))+'/yr scholarship)</span>':''}</td>`;
    });
    t+='</tr>';
  });
  
  // Amount to borrow = total cost after your support (no bar or colour: the numbers compare directly)
  const supportNote = d => { const s = Math.max(0, Math.round(d.grossCost - d.totalCost)); return s > 0 ? ' <span style="color:var(--ok);font-size:12px">(−' + fmt(s) + ' from your support)</span>' : ''; };
  const borrowCell = k => { const d = costDataMap[k]; return `${fmt(d.totalCost)}${supportNote(d)} <span style="font-weight:400;font-size:12px">(${d.years} yr)</span>`; };
  // Loans: none needed, or too small to be worth a loan, read better as words than as $0 or $8/mo
  const SMALL_GAP = 5000;
  const loanCell = (k, kind) => {
    const d = costDataMap[k];
    if(d.totalCost <= 0) return kind === 'pay' ? 'No loan needed' : '—';
    if(d.totalCost < SMALL_GAP) return kind === 'pay' ? 'Small gap (' + fmt(d.totalCost) + ' in total): usually covered by savings or part-time work rather than a loan' : '—';
    if(kind === 'pay') return `${fmt(d.monthlyPayment)}/mo <span style="color:var(--tx2);font-size:12px">for ${yrs} years</span>`;
    if(kind === 'repaid') return `${fmt(d.totalRepaid)} <span style="color:var(--tx2);font-size:12px">paying back over ${yrs} years at ${document.getElementById('sl-rate').value}%</span>`;
    return `${fmt(d.interest)} <span style="color:var(--tx2);font-size:12px">extra cost of borrowing</span>`;
  };
  t+='<tr style="font-weight:700"><td class="al">Amount to borrow<br><span style="font-weight:400;font-size:12px;color:var(--tx2)">total cost after your support</span></td>';
  sel.forEach(k=>{ t+=`<td>${borrowCell(k)}</td>`; });
  t+='</tr>';
  
  // Community-college transfer route (US only)
  const ccCell=k=>{
    if(k!=='us') return '—';
    const route=getCommunityCollegeRoute(costDataMap[k].tuition);
    if(!route) return '—';
    return `Save ~${fmt(route.savings)} in tuition <span style="color:var(--tx2);font-size:12px">by spending your first 2 years at a community college (~${fmt(route.ccTuition)}/yr${S.stateOfResidency?' in '+S.stateOfResidency:''}), then transferring</span>`;
  };
  if(sel.includes('us')){
    t+='<tr><td class="al">Community college start</td>';
    sel.forEach(k=>{t+=`<td>${ccCell(k)}</td>`;});
    t+='</tr>';
  }

  // Monthly payment, total repaid, interest
  t+='<tr style="border-top:2px solid var(--bdr);padding-top:8px"><td class="al" style="font-weight:600">Monthly loan payment</td>';
  sel.forEach(k=>{ t+=`<td style="font-weight:600">${loanCell(k,'pay')}</td>`; });
  t+='</tr>';
  t+='<tr><td class="al">Total repaid</td>';
  sel.forEach(k=>{ t+=`<td>${loanCell(k,'repaid')}</td>`; });
  t+='</tr>';
  t+='<tr><td class="al">Interest beyond borrowed</td>';
  sel.forEach(k=>{ t+=`<td>${loanCell(k,'interest')}</td>`; });
  t+='</tr>';
  
  t+='</tbody></table>';
  
  // Build carousel for mobile
  const carouselRows=[
    ['Tuition Details',k=>costDataMap[k].tuitionDetails],
    ['Tuition',k=>`${fmt(costDataMap[k].tuition)}/yr${scholarshipAmount>0?' <span style="color:var(--ok);font-size:12px">(−'+fmt(Math.round(scholarshipAmount/costDataMap[k].years))+'/yr scholarship)</span>':''}`],
    ['Housing & Food',k=>`${fmt(costDataMap[k].housing)}/yr`],
    ['Books & Supplies',k=>`${fmt(costDataMap[k].books)}/yr`],
    ['Personal / Living',k=>`${fmt(costDataMap[k].personal)}/yr`],
    ['Travel',k=>`${fmt(costDataMap[k].travel)}/yr`],
    ['Amount to borrow (cost after your support)',borrowCell],
    ...(sel.includes('us')?[['Community college start',ccCell]]:[]),
    ['Monthly loan payment',k=>loanCell(k,'pay')],
    ['Total repaid',k=>loanCell(k,'repaid')],
    ['Interest beyond borrowed',k=>loanCell(k,'interest')]
  ];

  const carousel = buildCarouselHTML(carouselRows, sel, (k) => `<img src="${COUNTRIES[k].flag}" style="height:0.9em;vertical-align:middle"> ${COUNTRIES[k].name}`, 'cost-carousel');

  el.innerHTML=t+carousel;
  initCarousel('cost-carousel');
  
  // Insights
  let insights=[];
  if(S.cost){
    const costInsight=getCostInsight(sel,S.cost);
    if(costInsight)insights.push(costInsight);
  }
  if(S.debtYrs){
    const debtInsight=getDebtInsight(sel,S.debtYrs);
    if(debtInsight)insights.push(debtInsight);
  }
  if(S.lang&&sel.length>0){
    const langInsight=getLanguageInsight(sel[0],S.lang);
    if(langInsight)insights.push(langInsight);
  }
}
// Track the selected country for transition view (local toggle, not persisted)
let transitionSelectedCountry = null;

function setTransitionCountry(cc) {
  transitionSelectedCountry = cc;
  renderTransition();
}

function renderTransition(){
  const countries = window.COUNTRIES || {};

  if(!COUNTRIES_LOADED) {
    document.getElementById('transition-content').innerHTML = '<p>Loading...</p>';
    setTimeout(renderTransition, 100);
    return;
  }

  const validCareers = (S.subCareers || []).filter(c => c);
  const validCountries = (S.cc || []).filter(c => c);

  if(validCareers.length === 0 || validCountries.length === 0) {
    document.getElementById('transition-content').innerHTML = guidanceMsg('Select at least one career on the Careers tab and one country on the Countries tab to view post-graduation scenarios');
    return;
  }

  // Initialize selected country to first in list if not set
  if(!transitionSelectedCountry || !validCountries.includes(transitionSelectedCountry)) {
    transitionSelectedCountry = validCountries[0];
  }

  const rate = +(document.getElementById('sl-rate')?.value || 5.5) / 100 / 12;
  const yrs = +(document.getElementById('sl-yrs')?.value || 10);
  const months = yrs * 12;

  let html = '';

  // Add country selector
  html += `<div class="qb"><div class="ql">Filter by university location</div><div class="qt">Select a university location to model post-graduation budgets below</div><div class="qs">The university locations and funding sources you've chosen on the <a href="javascript:void(0)" onclick="go('costs')" style="color:var(--ac);cursor:pointer;text-decoration:underline">Costs tab</a> model what your monthly loan payment would be post-graduation.   Choose one of those scenarios here to visualize.</div></div>`;
  html += `<div class="pills" style="margin-bottom:20px">`;
  validCountries.forEach(cc => {
    const country = countries[cc];
    if(!country) return;
    html += `<div class="pill${transitionSelectedCountry === cc ? ' on' : ''}" onclick="setTransitionCountry('${cc}')" style="cursor:pointer"><img src="${country.flag}" style="height:0.9em;vertical-align:middle;margin-right:6px">${country.name}</div>`;
  });
  html += `</div>`;

  // Post-grad disclaimer
  html += `<div style="background:rgba(234,179,8,.08);border:1px solid rgba(234,179,8,.2);border-radius:6px;padding:16px;margin:16px 0;font-size:13px;line-height:1.6"><div style="color:var(--warn);font-weight:600;margin-bottom:8px">⚠️ Post-graduate degree costs not estimated below</div><div style="color:var(--tx1)">The scenarios below show undergraduate/bachelor\'s degree costs only. If you pursue graduate or postgraduate studies, plan for additional years of tuition and living costs. PhD programs are often paid for via assistantships, but this varies by field and by school.</div></div>`;

  // Get the selected country data
  const selectedCountry = countries[transitionSelectedCountry];
  if(!selectedCountry) {
    document.getElementById('transition-content').innerHTML = html + '<p style="color:var(--tx2)">Country data not available</p>';
    return;
  }

  const costData = calculateCostData(transitionSelectedCountry, S.scholarshipAmount || 0, S.collegeSavings || 0, S.partTimeWork || 0, S.familySupport || 0, S.loanRate || 5.5, yrs);

  // Generate one table per career for the selected country
  validCareers.forEach(career => {
    html += `<h4 style="margin:16px 0 8px 0;color:var(--tx1);font-size:14px;font-weight:600"><b>Career:</b> ${career}</h4>`;
    html += buildTransitionCareerTable(career, transitionSelectedCountry, costData);
  });

  document.getElementById('transition-content').innerHTML = html;

  // Initialize carousels for each career
  setTimeout(() => {
    validCareers.forEach(career => {
      const carouselId = 'tc-' + career.replace(/\W+/g, '-').toLowerCase();
      if(document.getElementById(carouselId)) {
        initCarousel(carouselId);
      }
    });
  }, 50);
}

function buildTransitionCareerTable(career, studyCountry, costData) {
  const countries = window.COUNTRIES || {};
  const sub = getSub(career);
  const country = countries[studyCountry];

  if(!sub || !country) return '—';

  const monthlyDebt = costData.monthlyPayment;

  // Same budget as the Insights tab (afterGradBudget): OECD tax at this pay, household-survey living costs.
  // Europe column: the study country if European, else the European countries picked, else all; never 0.
  const B = afterGradBudget(career, studyCountry, monthlyDebt);
  const euBasis = B.euBasis;
  const usColMonthly = B.us.living, euColMonthly = B.eu.living;
  const colSub = 'What people living alone typically spend: rent, food, transport, health and everything else (national surveys; young people often spend less). Europe: ' + euBasis;
  const usAvgSalary = B.us.pay, euAvgSalary = B.eu.pay;
  const salaryDisplayUS = formatMoneyRange(sub.salaryUS_min, sub.salaryUS_max);
  const salaryDisplayEU = formatMoneyRange(sub.salaryEU_min, sub.salaryEU_max);
  const usTaxRate = B.us.taxRate, euTaxRate = B.eu.taxRate;
  const usAfterTax = B.us.takeHome, euAfterTax = B.eu.takeHome;
  const taxSub = 'Income tax and employee social contributions for a single person at this pay, from OECD Taxing Wages 2025 (includes state/local tax). US ' + Math.round(usTaxRate * 100) + '%, Europe ' + Math.round(euTaxRate * 100) + '% (' + euBasis + ')';
  const usSurplus = B.us.left, euSurplus = B.eu.left;

  // Values for bar chart (extracted from table calculations above)
  const chartData = {
    us: {income: usAfterTax, living: usColMonthly, loan: monthlyDebt, surplus: usSurplus},
    eu: {income: euAfterTax, living: euColMonthly, loan: monthlyDebt, surplus: euSurplus},
    maxIncome: Math.max(usAfterTax, euAfterTax)
  };

  const metrics = [
    {label: 'Annual salary', sublabel: 'Typical pay for people in this career (middle half of workers, not starting pay). The midpoint is used for calculations', us: salaryDisplayUS, eu: salaryDisplayEU, color: 'var(--ok)'},
    {label: 'Taxes', sublabel: taxSub, us: usAvgSalary, eu: euAvgSalary, color: 'var(--bad)', fn: (salary, isUS) => {
      if(!salary) return '—';
      const s = parseSalary(salary);
      if(!s) return '—';
      const taxRate = isUS ? usTaxRate : euTaxRate;
      return `$${Math.round(s * taxRate).toLocaleString()}`;
    }},
    {label: 'Monthly income after taxes', sublabel: 'Your estimated monthly take home pay after taxes', us: usAvgSalary, eu: euAvgSalary, color: 'var(--ok)', fn: (salary, isUS) => {
      if(!salary) return '—';
      const s = parseSalary(salary);
      if(!s) return '—';
      const taxRate = isUS ? usTaxRate : euTaxRate;
      const monthly = Math.round(s * (1 - taxRate) / 12);
      return `$${monthly.toLocaleString()}`;
    }},
    {label: 'Monthly cost of living', sublabel: colSub, us: null, eu: null, color: 'var(--bad)', fn: (salary, isUS) => {
      const col = isUS ? usColMonthly : euColMonthly;
      return `$${col.toLocaleString()}`;
    }},
    {label: 'Monthly loan payment', sublabel: 'Amount you would owe to repay loans each month', us: null, eu: null, color: 'var(--bad)', fn: () => `$${monthlyDebt.toLocaleString()}`},
    {label: 'Debt-to-Income', sublabel: 'How much of your monthly pay goes to repaying loans?', us: usAvgSalary, eu: euAvgSalary, color: 'var(--bad)', fn: (salary, isUS) => {
      if(!salary) return '—';
      const s = parseSalary(salary);
      if(!s) return '—';
      const taxRate = isUS ? usTaxRate : euTaxRate;
      const monthly = s * (1 - taxRate) / 12;
      return `${(monthlyDebt / monthly * 100).toFixed(1)}%`;
    }},
    {label: null, sublabel: null, us: usAvgSalary, eu: euAvgSalary, fn: (salary, isUS) => {
      if(!salary) return {label: '—', html: '—'};
      const s = parseSalary(salary);
      if(!s) return {label: '—', html: '—'};
      const taxRate = isUS ? usTaxRate : euTaxRate;
      const monthlyIncome = s * (1 - taxRate) / 12;
      const col = isUS ? usColMonthly : euColMonthly;
      const surplus = monthlyIncome - col - monthlyDebt;
      const label = surplus >= 0 ? 'Surplus or deficit/mo' : 'Surplus or deficit/mo';
      const color = surplus >= 0 ? 'var(--ok)' : 'var(--bad)';
      return {label, sublabel: 'Money left over after expenses and loan payments each month', html: `<span style="color:${color}">$${Math.round(Math.abs(surplus)).toLocaleString()}</span>`};
    }}
  ];

  let html = '<table class="ct" style="margin-bottom:16px"><thead><tr style="background:var(--lt)"><th style="padding:8px 10px;text-align:left;width:40%">Metric</th><th style="padding:8px 10px;text-align:center">Live/Work in US</th><th style="padding:8px 10px;text-align:center">Live/Work in EU</th></tr></thead><tbody>';

  metrics.forEach(({label, sublabel, us, eu, color, fn}) => {
    let usVal = us || '';
    let euVal = eu || '';
    let rowLabel = label;
    let rowSublabel = sublabel;

    if(fn) {
      const usResult = fn(us, true);
      usVal = usResult.html ? usResult.html : usResult;
      const euResult = fn(eu, false);
      euVal = euResult.html ? euResult.html : euResult;
      // For dynamic labels, use the label from the result
      if(usResult.label && euResult.label) {
        // If both have labels, use the US label (they should be the same)
        rowLabel = usResult.label;
        rowSublabel = usResult.sublabel;
      }
    }

    if(rowLabel) {
      html += `<tr style="border-bottom:1px solid var(--bdr)">`;
      const labelHtml = rowSublabel ? `<div style="font-weight:700">${rowLabel}</div><div style="font-size:12px;color:var(--tx2);font-weight:400;margin-top:4px">${rowSublabel}</div>` : `<div style="font-weight:700">${rowLabel}</div>`;
      html += `<td style="padding:8px 10px;font-size:13px;background:rgba(241,245,249,.5)">${labelHtml}</td>`;
      const cellStyle = color ? `color:${color};font-weight:600` : '';
      html += `<td style="padding:8px 10px;text-align:center;font-size:13px;${cellStyle}">${usVal}</td>`;
      html += `<td style="padding:8px 10px;text-align:center;font-size:13px;${cellStyle}">${euVal}</td>`;
      html += `</tr>`;
    }
  });

  // Bar chart visualization row (uses values from table above)
  const maxIncome = Math.max(chartData.us.income, chartData.eu.income);

  const buildHorizontalBar = (income, living, loan, surplus) => {
    if(income <= 0) return '<div style="font-size:11px;color:var(--tx2)">No data</div>';

    const expenses = living + loan;

    // Scale bars relative to max income (max income = 100% column width)
    const incomeBarWidth = (income / maxIncome) * 100;
    const expensesBarWidth = (expenses / maxIncome) * 100;

    const surplusLabel = surplus >= 0 ? 'Surplus' : 'Deficit';

    return `<div style="display:flex;flex-direction:column;gap:20px;align-items:center;justify-content:center;width:100%">
      <div style="text-align:left;width:100%">
        <div style="width:${incomeBarWidth}%;height:28px;border:1px solid var(--bdr);border-radius:4px;background:#2563eb;display:flex;align-items:center;padding-left:8px;color:white;font-size:11px;font-weight:500">Monthly take home pay: $${income.toFixed(0)}</div>

        <div style="margin-top:12px;width:${expensesBarWidth}%;height:28px;border:1px solid var(--bdr);border-radius:4px;background:${surplus >= 0 ? '#16a34a' : '#dc2626'};display:flex;align-items:center;padding-left:8px;color:white;font-size:11px;font-weight:500">Expenses: $${expenses.toFixed(0)}/mo</div>
      </div>
    </div>`;
  };

  html += `<tr style="border-top:2px solid var(--bdr)">`;
  const monthlyBudgetLabel = `<div style="font-weight:700">Monthly budget</div><div style="font-size:12px;color:var(--tx2);font-weight:400;margin-top:4px">Income vs. expenses. Green means you can afford it, red means you may struggle.</div>`;
  html += `<td style="padding:12px 10px;background:rgba(241,245,249,.5)">${monthlyBudgetLabel}</td>`;
  html += `<td style="padding:12px 10px;text-align:center">${buildHorizontalBar(chartData.us.income, chartData.us.living, chartData.us.loan, chartData.us.surplus)}</td>`;
  html += `<td style="padding:12px 10px;text-align:center">${buildHorizontalBar(chartData.eu.income, chartData.eu.living, chartData.eu.loan, chartData.eu.surplus)}</td>`;
  html += `</tr>`;

  html += '</tbody></table>';

  // Build mobile carousel with same data
  const carouselId = 'tc-' + career.replace(/\W+/g, '-').toLowerCase();

  // Helper to format label with sublabel (10px smaller)
  const labelWithSub = (title, sub) => `<b>${title}</b><div style="font-size:10px;color:var(--tx2);font-weight:400;margin-top:4px">${sub}</div>`;

  // Helper for single-scenario bar chart
  const buildSingleBar = (data) => {
    const income = data.income;
    const expenses = data.living + data.loan;
    const incomeW = (income / chartData.maxIncome) * 100;
    const expensesW = (expenses / chartData.maxIncome) * 100;
    const surplus = data.surplus;
    return `<div style="display:flex;flex-direction:column;gap:12px">
      <div style="width:${incomeW}%;height:28px;border:1px solid var(--bdr);border-radius:4px;background:#2563eb;display:flex;align-items:center;padding-left:8px;color:white;font-size:11px;font-weight:500">Monthly take home: $${income.toFixed(0)}</div>
      <div style="width:${expensesW}%;height:28px;border:1px solid var(--bdr);border-radius:4px;background:${surplus >= 0 ? '#16a34a' : '#dc2626'};display:flex;align-items:center;padding-left:8px;color:white;font-size:11px;font-weight:500">Expenses: $${expenses.toFixed(0)}/mo</div>
    </div>`;
  };

  const carouselRows = [
    [labelWithSub('Annual salary', 'Typical pay for people in this career (middle half of workers, not starting pay). The midpoint is used for calculations'),
     (key) => {
       const min = key === 'us' ? sub.salaryUS_min : sub.salaryEU_min;
       const max = key === 'us' ? sub.salaryUS_max : sub.salaryEU_max;
       if(!min || !max) return '—';
       return `<span style="color:var(--ok);font-weight:600">${formatMoneyRange(min, max)}</span>`;
     }],
    [labelWithSub('Taxes', taxSub),
     (key) => {
       const min = key === 'us' ? sub.salaryUS_min : sub.salaryEU_min;
       const max = key === 'us' ? sub.salaryUS_max : sub.salaryEU_max;
       if(!min || !max) return '—';
       const s = getAvgSalary(min, max);
       if(!s) return '—';
       const taxRate = key === 'us' ? usTaxRate : euTaxRate;
       return `<span style="color:var(--bad);font-weight:600">$${Math.round(s * taxRate).toLocaleString()}</span>`;
     }],
    [labelWithSub('Monthly income after taxes', 'Your estimated monthly take home pay after taxes'),
     (key) => {
       const min = key === 'us' ? sub.salaryUS_min : sub.salaryEU_min;
       const max = key === 'us' ? sub.salaryUS_max : sub.salaryEU_max;
       if(!min || !max) return '—';
       const s = getAvgSalary(min, max);
       if(!s) return '—';
       const taxRate = key === 'us' ? usTaxRate : euTaxRate;
       const monthly = Math.round(s * (1 - taxRate) / 12);
       return `<span style="color:var(--ok);font-weight:600">$${monthly.toLocaleString()}</span>`;
     }],
    [labelWithSub('Monthly cost of living', colSub),
     (key) => {
       const col = key === 'us' ? usColMonthly : euColMonthly;
       return `<span style="color:var(--bad);font-weight:600">$${col.toLocaleString()}</span>`;
     }],
    [labelWithSub('Monthly loan payment', 'Amount you would owe to repay loans each month'),
     (key) => {
       return `<span style="color:var(--bad);font-weight:600">$${monthlyDebt.toLocaleString()}</span>`;
     }],
    [labelWithSub('Debt-to-Income', 'How much of your monthly pay goes to repaying loans?'),
     (key) => {
       const min = key === 'us' ? sub.salaryUS_min : sub.salaryEU_min;
       const max = key === 'us' ? sub.salaryUS_max : sub.salaryEU_max;
       if(!min || !max) return '—';
       const s = getAvgSalary(min, max);
       if(!s) return '—';
       const taxRate = key === 'us' ? usTaxRate : euTaxRate;
       const monthly = s * (1 - taxRate) / 12;
       const pct = (monthlyDebt / monthly * 100).toFixed(1);
       return `<span style="color:var(--bad);font-weight:600">${pct}%</span>`;
     }],
    [labelWithSub('Surplus or deficit/mo', 'Money left over after expenses and loan payments each month'),
     (key) => {
       const data = key === 'us' ? chartData.us : chartData.eu;
       const color = data.surplus >= 0 ? 'var(--ok)' : 'var(--bad)';
       return `<span style="color:${color};font-weight:600">$${Math.round(Math.abs(data.surplus)).toLocaleString()}</span>`;
     }],
    [labelWithSub('Monthly budget', 'Money left over after expenses and loan payments each month. Green means you can afford it, red means you can\'t.'),
     (key) => buildSingleBar(key === 'us' ? chartData.us : chartData.eu)]
  ];

  const carousel = buildCarouselHTML(carouselRows, ['us', 'eu'], (key) => key === 'us' ? 'Live/Work in US' : 'Live/Work in EU', carouselId);
  html += carousel;

  return html;
}
function renderExChips(){const el=document.getElementById('ex-chips');if(!COUNTRIES_LOADED){el.innerHTML='Loading...';setTimeout(renderExChips,100);return;}let h='';Object.entries(COUNTRIES).forEach(([k,v])=>{h+=`<div class="pill${S.expl===k?' on':''}" onclick="selEx('${k}')"><img src="${v.flag}" style="height:0.9em;vertical-align:middle"> ${v.name}</div>`});el.innerHTML=h}
function selEx(k){S.expl=k;saveState();renderExChips();updateHdrCarousel();renderPath(k)}
let carouselTimer=null;

function scholarSummaryShort(k){
 const SM={
  us:{need:"Need-based grants via FAFSA/CSS.",merit:"Merit scholarships (automatic or competitive).",ext:"External scholarships: stackable awards.",free:"Public and institutional grants; COA caps apply."},
  uk:{need:"Some universities offer bursaries to international students; amounts and rules vary by university.",merit:"A few universities offer partial entrance scholarships to international students; check each university's funding page.",ext:"Outside scholarships for international bachelor's students are rare; most UK government awards (e.g. Chevening) are for master's study.",free:"International students rarely get full tuition waivers; plan on paying the full fee (see the Costs tab)."},
  sweden:{need:"Free tuition for EU/EEA citizens; no need-based grants for others.",merit:"Scholarships mainly for fee-paying non-EU/EEA.",ext:"External scholarships are limited.",free:"Tuition-free status is main lever; grants only if eligible."},
  germany:{need:"No US-style need packaging.",merit:"DAAD and foundations (often graduate or research).",ext:"Foundation awards vary.",free:"Low or zero tuition is main lever; some stipends exist."},
  netherlands:{need:"Few need-based awards; DUO student finance is for EU/EEA citizens who work part-time.",merit:"The Holland Scholarship and some university awards are for non-EEA students, usually a one-off partial amount.",ext:"External awards are narrower.",free:"Statutory tuition; scholarships not main lever."},
  france:{need:"CROUS grants need a family that pays tax in France; international students can usually still get CAF housing aid.",merit:"Institution-specific awards.",ext:"Targeted programs (Campus France/institution).",free:"Low public tuition plus possible bursary or housing aid if eligible."},
  italy:{need:"DSU/right-to-study (ISEE) is a major lever.",merit:"University merit awards vary.",ext:"External exists; DSU/region often biggest.",free:"Fee reductions plus DSU benefits can reduce costs if eligible."},
  spain:{need:"National scholarships and financial aid exist; many are means-tested.",merit:"Some merit components and university awards exist.",ext:"Regional and private scholarships vary.",free:"Tuition support is possible through official scholarship calls."},
  denmark:{need:"The SU grant (living costs) is for Danish and some EU/EEA citizens who work part-time; not for US citizens.",merit:"Support is mostly structural rather than merit-based.",ext:"External awards are narrower.",free:"EU/EEA tuition is free; SU may require equal status and work."},
  ireland:{need:"SUSI grants are for EU/EEA students who have lived in Ireland; not for international students.",merit:"Some universities offer partial merit scholarships to international students.",ext:"Outside awards for international bachelor's students are limited.",free:"Fee grants and maintenance grants depend on eligibility."},
  canada:{need:"Need-based support varies by institution.",merit:"Entrance scholarships are common.",ext:"EduCanada lists scholarships for non-Canadians (often exchange).",free:"Do not assume broad subsidies for international degree study."},
  no:{need:"No need-based grants for students from outside the EU/EEA.",merit:"Very few scholarships for non-EU bachelor's students.",ext:"Outside awards are limited.",free:"Free for EU/EEA citizens; others pay fees since 2023."},
  ch:{need:"Some universities offer limited need-based aid.",merit:"Merit scholarships are mostly for master's students.",ext:"Swiss Government Excellence Scholarships are for postgraduate researchers.",free:"Fees are already low; living costs are the main expense."}
 };
 const m=SM[k]||{};
 return {need:m.need||"N/A",merit:m.merit||"Varies by institution/program",ext:m.ext||"Varies by institution/program",free:m.free||(getCountryFinancialAid(k)||"Varies"),note:"Loans and work-study are excluded here. Eligibility is country- and program-specific."};
}
function fundingNextSteps(k){
 const s=[];
 if(k==="us"){
  s.push("Submit FAFSA (and CSS Profile if required) early to unlock need-based grants.");
  s.push("Check each school merit scholarship policy (automatic vs separate application).");
  s.push("Build an external scholarship pipeline (databases + local/community) and reuse essays.");
 } else if(k==="uk"){
  s.push("Check UCAS and each university funding page for international scholarships and bursaries.");
  s.push("Search official scholarship finders for UK government and university awards (many are postgraduate-focused).");
  s.push("Treat funding as competitive; plan baseline budget assuming full fees.");
 } else if(k==="sweden"){
  s.push("Confirm EU/EEA tuition-free status (if applicable) and treat scholarships as upside.");
  s.push("EU/EEA citizens only: check CSN student grant rules (most US students are not eligible).");
  s.push("For fee-paying scenarios, check university scholarships and Swedish Institute constraints.");
 } else if(k==="germany"){
  s.push("Use DAAD and university pages to find competitive scholarships (often graduate/research).");
  s.push("Confirm whether any support is a grant vs repayable.");
  s.push("Plan proof-of-funds requirements even with low tuition.");
 } else if(k==="netherlands"){
  s.push("Assume limited broad scholarships for EU/EEA; verify university awards by program.");
  s.push("Plan housing early; scholarships are rarely the main lever.");
  s.push("If you're from outside the EEA, check the Holland Scholarship and university awards.");
 } else if(k==="france"){
  s.push("If your family pays tax in France, apply for the CROUS bursary (through the DSE) on time.");
  s.push("Apply for housing aid (CAF/APL/ALS) early if eligible.");
  s.push("Check institution-specific scholarships (especially grandes ecoles).");
 } else if(k==="italy"){
  s.push("Start income documentation early (ISEE/ISEE-equivalent) to access DSU and fee reductions.");
  s.push("Apply to the regional DSU call linked to your university/region.");
  s.push("Check university merit scholarships as additional upside.");
 } else if(k==="spain"){
  s.push("Use the official scholarships portal to find current calls for university studies.");
  s.push("Apply within the published window and respond to document requests promptly.");
  s.push("Check regional and university scholarship pages for additional awards.");
 } else if(k==="denmark"){
  s.push("EU/EEA citizens: confirm free tuition and whether you can get the SU grant (it needs part-time work).");
  s.push("Non-EU students: look for the government fee scholarships some universities award.");
  s.push("Check each university's deadline; they differ for non-EU applicants.");
 } else if(k==="ireland"){
  s.push("EU/EEA students resident in Ireland: use the SUSI eligibility indicator and apply early.");
  s.push("International students: check each university's scholarship page for partial merit awards.");
  s.push("Check any institutional bursaries after you have your offer.");
 } else if(k==="canada"){
  s.push("Check each university for international entrance scholarships and application steps.");
  s.push("Use EduCanada to identify government scholarship opportunities for non-Canadians.");
  s.push("Ask admissions if awards are automatic or require a separate scholarship application.");
 } else {
  s.push("Check university and government pages for scholarships, grants, and waivers (loans excluded).");
  s.push("Track deadlines early; treat awards as program-specific.");
 }
 return s;

}
function scholarCardHTML(k){
 const s=scholarSummaryShort(k);
 return '<div class="cd"><h3>Scholarships & Free Money</h3>'+
  '<p><b>Need-based:</b> '+s.need+'</p>'+
  '<p><b>Merit:</b> '+s.merit+'</p>'+
  '<p><b>External:</b> '+s.ext+'</p>'+
  '<p><b>Other free money:</b> '+s.free+'</p>'+
  '<p class="note">'+s.note+'</p>'+
  '</div>';
}

function renderPath(k){
 if(carouselTimer) clearInterval(carouselTimer);
 const c=COUNTRIES[k];
 if(!c || !getCountryName(k)){document.getElementById('path-content').innerHTML=guidanceMsg('Select a country to view the full story');return;}
  const pathCountries = [k]; // Single country for Deep Dive view
  const y=parseFloat(getCountryDuration(k)||'0')||0;
 const cy={tui:getCostTuition(k)||0,room:getCountryCostRoom(k)||0,books:getCountryCostBooks(k)||0,personal:getCountryCostPersonal(k)||0,travel:getCountryCostTravel(k)||0};
 const tot=(cy.tui+cy.room+cy.books+cy.personal+cy.travel)*y;
 const photos = getCountryPhotos(k) || [];

 let h = `<div class="qb" style="margin-top:14px"><div class="badge">${getCountryFlag(k)} Studying in ${getCountryName(k)}</div></div>`;

 


 h += `<div class="g2">`+
  `<div class="cd"><h3>Quick Facts</h3>`+
   `<p><b>Tuition:</b> ${getCountryTuition(k)||''}</p>`+
   `<p class="note">${getCountryTuitionNote(k)||''}</p>`+
   `<p style="margin-top:6px"><b>Degree:</b> ${getCountryDuration(k)} years</p>`+
   `<p><b>Language:</b> ${getCountryLanguage(k)||''}</p>`+
   `<p><b>Admissions:</b> ${getCountryAdmissions(k)||''}</p>`+
   `<p style="margin-top:6px"><b>Apply at:</b> <a href="https://www.${getCountryPortal(k)||''}" target="_blank" style="color:var(--pri)">${getCountryPortal(k)||''}</a></p>`+
  `</div>`+
  `<div class="cd"><h3>Cost Snapshot (USD)</h3>`+
   `<p><b>Tuition:</b> ${fmt(cy.tui)}/yr</p>`+
   `<p><b>Housing+food:</b> ${fmt(cy.room)}/yr</p>`+
   `<p><b>Other:</b> ${fmt(cy.books+cy.personal+cy.travel)}/yr</p>`+
   `<p style="margin-top:6px;font-weight:700">Total degree: ~${fmt(Math.round(tot))}</p>`+
   `<p style="margin-top:4px"><b>Aid:</b> ${getCountryFinancialAid(k)||''}</p>`+
  `</div>`+
 `</div>`;

 h += `<div class="g2">`+
   `${scholarCardHTML(k)}`+
   `<div class="cd"><h3>Student Life</h3><p>${getCountryCulture(k)||''}</p></div>`+
   `<div class="cd"><h3>After Graduation</h3><p>${getCountryPostGradOpportunities(k)||''}</p><p style="margin-top:6px"><b>Change majors:</b> ${getCountryChangePolicy(k)||''}</p></div>`+
 `</div>`;

 const stepsHtml = (()=>{
  const base=(getCountrySteps(k)||[]);
  const extra=fundingNextSteps(k);
  const out=[]; const seen=new Set();
  const add=(x)=>{const n=(x||'').trim(); if(!n) return; const key=n.toLowerCase(); if(seen.has(key)) return; seen.add(key); out.push(n);};
  extra.forEach(add);
  base.slice(0,6).forEach(add);
  return out.slice(0,6).map((s,i)=>'<div class=\"tli\"><b>Step '+(i+1)+':</b> '+s+'</div>').join('');
})();
h += `<div class=\"ss\"><h3>Your Timeline & Next Steps</h3><div>${stepsHtml}</div></div>`;

h += `<div class="ss"><h3>Key Decisions for ${getCountryName(k)}</h3>`+
   `${(getCountryFaqs(k)||[]).map(x=>`<div style="margin-bottom:10px"><div style="font-weight:700;font-size:13px;color:var(--dk);margin-bottom:2px">${x.q}</div><div style="font-size:13px;line-height:1.4">${x.a}</div></div>`).join('')}`+
 `</div>`;

 h += `<div class="ss"><h3>Resources for ${getCountryName(k)}</h3><ul class="rl">`+
   `${(getCountryResources(k)||[]).map(r=>`<li><a href="${r.u}" target="_blank">${r.t}</a></li>`).join('')}`+
 `</ul></div>`+
 `<div class="ss"><h3>Funding & Scholarships Links</h3><ul class="rl">`+
 `<li>${keyLinks(k)}</li>`+
 `</ul></div>`+

 `${guidanceMsg('This does not lock you in. Click a different country above to explore')}`;

 document.getElementById('path-content').innerHTML = h;

 

}


// Helper: Create a styled pill span for Discovery selections
function makePill(text) {
  return '<span style="font-weight:700;color:var(--pri)">' + text + '</span>';
}

// ===== INSIGHTS TAB: one story in five chapters (v1.32.0) =====
// Each chapter opens with a short narrative built from the student's choices, then lists insights that
// compare two or more of those choices. Each insight appears once and names the careers or countries it
// applies to. Facts that depend on one choice only belong on the earlier tabs, not here.

function andList(a) {
  a = (a || []).filter(Boolean);
  if (a.length <= 1) return a[0] || '';
  return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}
function usd(n) { return '$' + Math.round(n).toLocaleString(); }
function usd10(n) { return usd(Math.round(n / 10) * 10); }
function usdRange(a, b) { return Math.abs(a - b) < 50 ? 'about ' + usd10((a + b) / 2) : usd10(Math.min(a, b)) + '–' + usd10(Math.max(a, b)); }
function loanPayment(principal, ratePct, years) {
  const r = ratePct / 100 / 12, m = years * 12;
  if (!(principal > 0)) return 0;
  return r > 0 ? principal * r * Math.pow(1 + r, m) / (Math.pow(1 + r, m) - 1) : principal / m;
}

// Funding inputs: the Costs tab sliders are the source of truth; saved state covers a page not yet built
function insightFunding() {
  const v = (id, saved, dflt) => { const e = document.getElementById(id); const x = e ? parseFloat(e.value) : NaN; return isNaN(x) ? (saved == null ? dflt : +saved) : x; };
  return {schol: v('sl-schol', S.scholarshipAmount, 0), savings: v('sl-savings', S.collegeSavings, 0), work: v('sl-work', S.partTimeWork, 0),
    family: v('sl-parent', S.familySupport, 0), rate: v('sl-rate', S.loanRate, 5.5), years: v('sl-yrs', S.loanRepaymentYears, 10)};
}

// Monthly budget after graduating, the same numbers as the Transition tab (shared with buildTransitionCareerTable).
// Europe = the study country if European, else the European countries picked on the Countries tab, else all of them.
function afterGradBudget(career, studyCountry, monthlyDebt) {
  const countries = window.COUNTRIES || {};
  const sub = getSub(career);
  if (!sub) return null;
  const isEurope = cc => cc !== 'us' && cc !== 'canada' && getMonthlyLivingCost(cc) != null;
  const picked = (S.cc || []).filter(isEurope);
  const euBasisCodes = isEurope(studyCountry) ? [studyCountry] : picked.length ? picked : Object.keys(countries).filter(isEurope);
  const euBasis = isEurope(studyCountry) ? countries[studyCountry].name + ', where you studied'
    : picked.length ? 'average of ' + picked.map(cc => countries[cc].name).join(', ')
    : 'average of the ' + euBasisCodes.length + ' European countries on this site';
  const avg = f => euBasisCodes.reduce((s, cc) => s + f(cc), 0) / euBasisCodes.length;
  const side = (pay, taxRate, living) => {
    const takeHome = pay ? Math.round(pay * (1 - taxRate) / 12) : 0;
    return {pay, taxRate, takeHome, living, left: takeHome - living - monthlyDebt};
  };
  const usPay = getAvgSalary(sub.salaryUS_min, sub.salaryUS_max);
  const euPay = getAvgSalary(sub.salaryEU_min, sub.salaryEU_max);
  return {
    euBasisCodes, euBasis,
    us: side(usPay, usPay ? getTaxRate('us', usPay) : 0, Math.round(getMonthlyLivingCost('us') || 0)),
    eu: side(euPay, euPay ? avg(cc => getTaxRate(cc, euPay)) : 0, Math.round(avg(cc => getMonthlyLivingCost(cc))))
  };
}

// Work after graduating for students who are not citizens of that country (bachelor's graduates, Dec 2026)
const GRADUATE_ROUTE = {
  'us': 'OPT: up to 12 months of work after graduating (up to 36 for science and tech degrees)',
  'uk': 'Graduate Route: about 18 months of work after graduating (from 2027)',
  'ireland': '12 months to work after a bachelor\'s',
  'canada': 'a work permit for up to 3 years after graduating',
  'netherlands': 'an orientation year to look for work',
  'sweden': '12 months to look for work',
  'germany': '18 months to look for work',
  'italy': '12 months to look for work',
  'spain': '12 months to look for work',
  'denmark': 'an establishment card to stay and look for work',
  'no': '1 year to look for work',
  'ch': '6 months to look for work',
  'france': 'no permit for bachelor\'s graduates (the job-search permit is for master\'s graduates)'
};
const EU_FREE_MOVEMENT = ['sweden', 'germany', 'netherlands', 'france', 'italy', 'spain', 'denmark', 'ireland', 'no', 'ch'];

// Motivation × career field, from insights.json careersDrives (keyed by field name)
const DRIVE_FIELD = {tech: 'Tech/Engineering', business: 'Business/Finance', science: 'Science/Research', creative: 'Creative Arts', health: 'Health/Medicine', law: 'Law/Policy', education: 'Education', agriculture: 'Agriculture'};
const DRIVE_TEXT = {
  'Making real impact': {phrase: 'making a real impact', next: 'Impact can also come from where you work, such as a hospital, a charity or a public agency, rather than the career itself.'},
  'Creative expression': {phrase: 'creative expression', next: 'Most careers leave some room for it, in design or in how you solve problems; a minor or side projects help too.'},
  'Helping people': {phrase: 'helping people', next: 'Many jobs in any field help people directly, for example in teaching, advising or public service roles.'}
};

function buildInsightChapters() {
  const C = window.COUNTRIES || {};
  const name = k => (['us', 'uk', 'netherlands'].includes(k) ? 'the ' : '') + ((C[k] && C[k].name) || k);  // in a sentence
  const careers = (S.subCareers || []).filter(c => getSub(c));
  const ccs = (S.cc || []).filter(k => C[k]);
  const costCC = (S.costCC && S.costCC.length ? S.costCC : ccs).filter(k => C[k]);
  const f = insightFunding();
  const isEU = (S.citizen || []).includes('EU');
  const isUS = (S.citizen || []).includes('US');
  const regions = S.vision === 'In the US' ? ['us'] : S.vision === 'In Europe' ? ['eu'] : ['us', 'eu'];
  const regionName = r => r === 'us' ? 'the US' : 'Europe';
  const whereText = regions.length === 1 ? ' in ' + regionName(regions[0]) : '';
  const isEuropean = k => k !== 'us' && k !== 'canada';
  const cat = c => (getCareerByName(c) || {}).category;

  const ch = {goals: [], study: [], where: [], pay: [], after: []};
  const emoji = {pro: '✅', neutral: 'ℹ️', con: '⚠️', conflict: '💥'};
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  // weight: how much it matters for the bottom line (higher = more)
  const add = (chap, type, title, msg, next, tags, weight) => ch[chap].push({type, title, msg: emoji[type] + ' ' + cap(msg), next: next ? cap(next) : '', tags: tags || [], weight: weight || 1});

  // Costs per study country, and the budget after graduating per career × study country
  const cost = {};
  costCC.forEach(k => { cost[k] = calculateCostData(k, f.schol, f.savings, f.work, f.family, f.rate, f.years); });
  const budgets = {};
  careers.forEach(c => {
    const bases = costCC.length ? costCC : [ccs[0] || 'us'];
    budgets[c] = bases.map(k => ({k, pay: cost[k] ? cost[k].monthlyPayment : 0, b: afterGradBudget(c, k, cost[k] ? cost[k].monthlyPayment : 0)})).filter(x => x.b);
  });
  // Lowest money left per month across study countries and the work regions the student is considering
  const worst = c => {
    let w = null;
    (budgets[c] || []).forEach(x => regions.forEach(r => {
      const s = x.b[r];
      if (s.takeHome && (!w || s.left < w.left)) w = {left: s.left, takeHome: s.takeHome, r, k: x.k};
    }));
    return w;
  };
  const leftRange = c => {
    const v = [];
    (budgets[c] || []).forEach(x => regions.forEach(r => { if (x.b[r].takeHome) v.push(x.b[r].left); }));
    return v.length ? {min: Math.min(...v), max: Math.max(...v)} : null;
  };
  const budgetNext = 'Living costs here are averages for people living alone; sharing a home or living somewhere cheaper leaves more. The Transition tab shows the full budget.';

  // ---------- 1. What you're looking for ----------
  const narr = {};
  {
    const p = [];
    if (S.motivations && S.motivations.length) p.push('What matters most to you: ' + makePill(andList(S.motivations.map(m => m.toLowerCase()))) + '.');
    if (S.cost === 'Critical') p.push('Cost is ' + makePill('a deciding factor') + ' for you.');
    else if (S.cost === 'Balanced with other factors') p.push('Cost matters, ' + makePill('balanced against other things') + '.');
    else if (S.cost === 'Not critical') p.push('Cost ' + makePill('won\'t decide this') + ' for you.');
    narr.goals = p.join(' ');

    const drives = (INSIGHTS && INSIGHTS.careersDrives) || {};
    (S.motivations || []).forEach(m => {
      if (!DRIVE_TEXT[m] || !drives[m] || !careers.length) return;
      const fits = careers.filter(c => drives[m][DRIVE_FIELD[cat(c)]] && drives[m][DRIVE_FIELD[cat(c)]].align);
      if (fits.length) add('goals', 'pro', 'Fits your goal of ' + DRIVE_TEXT[m].phrase, andList(fits) + (fits.length > 1 ? ' are' : ' is') + ' a natural fit for ' + DRIVE_TEXT[m].phrase + '.', '', fits, 0.5);
      else add('goals', 'neutral', 'Not an obvious fit for ' + DRIVE_TEXT[m].phrase, 'None of your careers is an obvious fit for ' + DRIVE_TEXT[m].phrase + '.', DRIVE_TEXT[m].next);
    });

    if ((S.motivations || []).includes('Financial security') && careers.length) {
      const strong = [], tight = [];
      careers.forEach(c => {
        const w = worst(c), rg = leftRange(c);
        if (!w || !rg) return;
        if (w.left >= 0.25 * w.takeHome) strong.push(c + ' (' + usdRange(rg.min, rg.max) + ' a month)');
        else if (w.left < 0.10 * w.takeHome) tight.push(w.left < 0 ? c + ' falls about ' + usd10(-w.left) + ' a month short' + (regions.length > 1 ? ' in ' + regionName(w.r) : '') : c + ' leaves about ' + usd10(w.left) + ' a month' + (regions.length > 1 ? ' in ' + regionName(w.r) : ''));
      });
      if (strong.length) add('goals', 'pro', 'Room to save', 'Typical pay leaves money to save after tax, living costs and your loan payment' + whereText + ': ' + andList(strong) + '. That supports your goal of financial security.', '', careers, 2);
      if (tight.length) add('goals', 'con', 'Tight budget for financial security', 'You want financial security, but after tax, typical living costs and your loan payment, ' + andList(tight) + whereText + '.', budgetNext, [], 2);
    }
  }

  // ---------- 2. What you'll study ----------
  {
    const pg = S.postGrad;
    if (careers.length) {
      narr.study = 'You\'re weighing ' + makePill(andList(careers)) +
        (pg === 'Only willing to pursue bachelor' ? ', and you\'d rather ' + makePill('stop after a bachelor\'s') + '.'
          : pg === 'Willing to pursue advanced degrees' ? ', and you\'re ' + makePill('open to more study') + ' after a bachelor\'s if a career needs it.'
          : pg === 'Undecided' ? ', and you ' + makePill('haven\'t decided') + ' about study beyond a bachelor\'s.' : '.');
    } else if (S.cats && S.cats.length) {
      narr.study = 'You\'re exploring ' + makePill(andList(S.cats.map(k => getCategoryName(k)))) + '. Pick specific careers on the Careers tab to see how they fit your plans.';
    }

    const beyond = c => {
      const d = (getCareerEducation(c) || {}).degrees || [];
      const yrs = x => String(x.us_years).replace('-', '–');
      const pick = norm => d.filter(x => x.norm === norm && !x.names.includes('Bachelor')).map(x => ({name: x.names.join('/'), yrs: yrs(x), span: String(x.us_years).split('-').map(Number), phd: x.names.includes('PhD')}));
      return {req: pick('required'), typ: pick('typical'), funded: !!(getSub(c) || {}).postGraduateFunded};
    };
    const deg = n => ({Master: 'master\'s', Residency: 'residency'}[n] || n);
    const aDeg = n => (/^(MD|OD|[AEIOU])/.test(n) ? 'an ' : 'a ') + deg(n);
    const degText = list => {
      const lo = list.reduce((t, x) => t + x.span[0], 0), hi = list.reduce((t, x) => t + (x.span[1] || x.span[0]), 0);
      return andList(list.map(x => aDeg(x.name))) + ' (about ' + (lo === hi ? lo : lo + '–' + hi) + ' more years in the US)';
    };
    const bachelorOnly = careers.filter(c => { const b = beyond(c); return !b.req.length && !b.typ.length; });
    const sameFieldEasy = c => Object.keys(getCategorySubjects(cat(c)) || {}).filter(o => o !== c && !careers.includes(o)).filter(o => { const b = beyond(o); return !b.req.length && !b.typ.length; }).slice(0, 2);
    const fundedNext = 'PhDs in this field are usually funded with a small salary, so the extra years cost time rather than debt.';

    if (pg === 'Only willing to pursue bachelor' || pg === 'Undecided') {
      if (bachelorOnly.length) add('study', 'pro', 'A bachelor\'s is enough', andList(bachelorOnly) + (bachelorOnly.length > 1 ? ' start' : ' starts') + ' with a bachelor\'s: that is the normal way in.', '', bachelorOnly);
    }
    careers.forEach(c => {
      const b = beyond(c);
      const fundedPhd = b.funded && b.req.length && b.req.every(x => x.phd);
      if (b.req.length) {
        if (pg === 'Only willing to pursue bachelor') {
          const alt = sameFieldEasy(c);
          add('study', 'conflict', c + ' needs more than a bachelor\'s', c + ' needs ' + degText(b.req) + ', and you\'d rather stop after a bachelor\'s.',
            (fundedPhd ? fundedNext + ' ' : '') + (alt.length ? 'In the same field, ' + andList(alt) + (alt.length > 1 ? ' need' : ' needs') + ' only a bachelor\'s.' : ''), [c]);
        } else if (pg === 'Willing to pursue advanced degrees') {
          if (fundedPhd) add('study', 'pro', 'Paid to study', c + ' needs ' + degText(b.req) + ', which you\'re open to. ' + fundedNext, '', [c]);
          else {
            const euFirst = ccs.some(isEuropean) && b.req.some(x => /MD|DDS|PharmD|DVM/.test(x.name));
            add('study', 'con', c + ': more years and more tuition', c + ' needs ' + degText(b.req) + ', and the ' + deg(b.req[0].name) + ' has its own tuition.',
              euFirst ? 'In Europe it is a first degree you start straight after school, so the whole path is shorter: ' + formatStudyYears(getCareerStudyYears(c, 'eu')) + ' in all, against ' + formatStudyYears(getCareerStudyYears(c, 'us')) + ' in the US.' : 'The Careers table shows the whole path\'s tuition.', [c]);
          }
        } else {
          add('study', 'neutral', c + ' needs more than a bachelor\'s', c + ' needs ' + degText(b.req) + '.', fundedPhd ? fundedNext : 'That degree has its own tuition, so it\'s worth deciding before you commit.', [c]);
        }
      } else if (b.typ.length && pg === 'Only willing to pursue bachelor') {
        add('study', 'con', c + ' usually goes further', 'Most people in ' + c + ' go on to ' + andList(b.typ.map(x => aDeg(x.name))) + ', but a bachelor\'s is enough to start.',
          b.funded ? 'If you change your mind later, PhDs in this field are usually funded.' : '', [c]);
      }
    });

    // Careers taught under the same university subject: one degree keeps several open
    const bySubj = {};
    careers.forEach(c => { const s = (window.CAREER_TO_QS_SUBJECT || {})[c]; if (s) (bySubj[s] = bySubj[s] || []).push(c); });
    Object.entries(bySubj).filter(([, cs]) => cs.length > 1).forEach(([s, cs]) => {
      add('study', 'pro', 'One degree, several options', andList(cs) + ' share a university subject (' + s + '), so one degree keeps them all open while you decide.', '', cs);
    });
  }

  // ---------- 3. Where you'll study ----------
  {
    const flex = [].concat(S.flex || []);
    const p = [];
    if (ccs.length) p.push('You\'re looking at universities in ' + makePill(andList(ccs.map(name))) + ((S.citizen || []).length ? ' as ' + ((S.citizen[0] || '').startsWith('E') ? 'an ' : 'a ') + makePill(andList(S.citizen)) + ' citizen' : '') + '.');
    else if (flex.length) p.push('You\'re open to ' + makePill(andList(flex.map(x => x.toLowerCase()))) + ', but haven\'t picked countries yet.');
    if ((S.languages || []).length) p.push('You speak ' + makePill(andList(S.languages)) + (S.lang ? ' and describe yourself as a ' + makePill(S.lang.toLowerCase()) : '') + '.');
    else if (S.lang) p.push('You describe yourself as a ' + makePill(S.lang.toLowerCase()) + '.');
    narr.where = p.join(' ');

    if (flex.includes('Study in Europe') && ccs.length && !ccs.some(isEuropean))
      add('where', 'neutral', 'No European country picked yet', 'You\'re open to studying in Europe but haven\'t picked a European country.', 'Add one on the Countries tab to compare costs and courses side by side.');

    // Language of teaching × languages spoken × learning speed
    const nonEng = ccs.filter(k => C[k].englishBachelors && !['all', 'many'].includes(C[k].englishBachelors) && (C[k].localLanguages || []).length);
    const spoken = (S.languages || []);
    const speaks = nonEng.filter(k => C[k].localLanguages.some(l => spoken.includes(l)));
    const notYet = nonEng.filter(k => !speaks.includes(k));
    const lvl = ks => andList([...new Set(ks.map(k => C[k].localLanguageLevel).filter(Boolean))]).replace(/-/g, '–');
    if (speaks.length) {
      add('where', 'pro', 'You already speak the language', 'Most bachelor\'s degrees in ' + andList(speaks.map(name)) + ' are taught in ' + andList([...new Set(speaks.flatMap(k => C[k].localLanguages.filter(l => spoken.includes(l))))]) + ', which you speak.',
        lvl(speaks) ? 'Programs usually ask for about ' + lvl(speaks) + ', so plan to build up to that.' : '', speaks.map(name));
    }
    if (notYet.length) {
      const each = andList(notYet.map(k => name(k) + ' (' + andList(C[k].localLanguages) + (C[k].localLanguageLevel ? ', about ' + C[k].localLanguageLevel.replace(/-/g, '–') : '') + ')'));
      const next = S.lang === 'Slower language learner' ? 'Reaching that level usually takes one to two years, so look at the English-taught programs these countries offer.'
        : S.lang === 'Natural linguist' ? 'As a quick learner, a year of language study before you start is realistic, and many universities offer courses.'
        : 'Many universities offer language courses before and during the degree, and some subjects are taught in English.';
      add('where', 'con', 'A new language to learn', 'Most bachelor\'s degrees in ' + each + ' are taught in the local language, which you don\'t speak yet.', next, notYet.map(name));
    }
    if (S.lang === 'Slower language learner' && ccs.length && !nonEng.length)
      add('where', 'pro', 'English works everywhere you picked', 'All your countries teach most bachelor\'s degrees in English, which suits how you learn languages.', '');

    // Changing subject × how varied the careers are × wanting flexibility
    const subjects = [...new Set(careers.map(c => (window.CAREER_TO_QS_SUBJECT || {})[c]).filter(Boolean))];
    const policy = k => (getCountryChangePolicy(k) || '').toLowerCase();
    const hard = ccs.filter(k => policy(k).includes('difficult'));
    const easy = ccs.filter(k => policy(k).startsWith('easy'));
    const wantsFlex = (S.motivations || []).includes('Independence & flexibility');
    if (hard.length && (subjects.length > 1 || wantsFlex)) {
      add('where', 'con', 'Choosing a subject early',
        (subjects.length > 1 ? 'Your careers need different subjects (' + andList(subjects) + '), and in ' : 'You value flexibility, but in ') + andList(hard.map(name)) + ' you pick one subject when you apply; switching usually means applying again.',
        easy.length ? 'In ' + andList(easy.map(name)) + ' you can try courses first and choose later.' : 'Narrowing down to one subject before you apply keeps these countries open.', hard.map(name));
    } else if (easy.length && (subjects.length > 1 || wantsFlex)) {
      add('where', 'pro', 'Room to decide later', (subjects.length > 1 ? 'Your careers need different subjects, and ' : 'You value flexibility, and ') + andList(easy.map(name)) + (easy.length > 1 ? ' let' : ' lets') + ' you try courses before choosing.', '', easy.map(name));
    }

    // Entry requirements: outside the US and Canada these subjects start straight after school
    const direct = ccs.filter(isEuropean);
    if (direct.length) {
      const where = andList(direct.map(name));
      const med = careers.filter(c => /Medicine|Dent|Pharm|Nurs|Veterinary/.test(c));
      const sci = careers.filter(c => /Engineering|Computer|Physics|Astronomy|Data Science|Math|Actuarial/.test(c));
      const law = careers.filter(c => /Law/.test(c));
      if (med.length) add('where', 'con', 'Applying for health degrees', 'In ' + where + ', ' + andList(med) + (med.length > 1 ? ' start' : ' starts') + ' straight after school, so you choose ' + (med.length > 1 ? 'them' : 'it') + ' when you apply.', 'Places are limited and usually need top grades in biology and chemistry, often plus an entrance test.', med);
      if (sci.length) add('where', 'neutral', 'Maths matters when you apply', 'In ' + where + ', degrees for ' + andList(sci) + ' usually ask for strong school maths (and often physics).', 'US applicants are often asked for AP exams or similar, so check entry rules a year ahead.', sci);
      if (law.length) add('where', 'con', 'Law is tied to one country', 'In ' + where + ', law is a first degree, but it trains you for that country\'s legal system.', 'Practising anywhere else means extra exams.', law);
    }

    // Our school list × careers × countries
    careers.forEach(c => {
      const none = ccs.filter(k => countSchoolsForCareer(k, c) === 0);
      if (none.length) add('where', 'con', 'No listed school for ' + c, 'No school on our list offers a program for ' + c + ' in ' + andList(none.map(name)) + '.', 'Our list isn\'t complete, so check universities there directly.', [c]);
    });

    // In-state public preference × careers: how many matching schools it leaves
    if (S.inStateTuitionPref === 'in-state-public' && S.stateOfResidency && careers.length && ccs.includes('us')) {
      const subj = new Set(careers.map(c => (window.CAREER_TO_QS_SUBJECT || {})[c]).filter(Boolean));
      const us = UNIVERSITIES.filter(u => u.country === 'us' && u.type === 'Public' && (u.programs || []).some(p => subj.has(p)));
      const inState = us.filter(u => u.state === S.stateOfResidency).length;
      const out = us.length - inState;
      const st = (window.STATE_NAMES || {})[S.stateOfResidency] || S.stateOfResidency;
      if (inState < 10 && out > 0) add('where', 'con', 'Few in-state options', (inState === 0 ? 'No public university in ' + st + ' offers' : 'Only ' + inState + ' public universit' + (inState === 1 ? 'y' : 'ies') + ' in ' + st + ' offer' + (inState === 1 ? 's' : '')) + ' programs for your careers.', 'Public universities in other states add ' + out + ' more options, at out-of-state tuition.');
    }
  }

  // ---------- 4. How you'll pay ----------
  {
    const borrow = costCC.map(k => cost[k].totalCost);
    const maxB = borrow.length ? Math.max(...borrow) : 0, minB = borrow.length ? Math.min(...borrow) : 0;
    if (costCC.length) {
      const parts = [];
      if (f.schol > 0) parts.push(makePill(usd(f.schol)) + ' in scholarships');
      if (f.savings > 0) parts.push(makePill(usd(f.savings)) + ' in savings');
      if (f.work > 0) parts.push(makePill(usd(f.work) + ' a year') + ' from part-time work');
      if (f.family > 0) parts.push(makePill(usd(f.family) + ' a year') + ' from family');
      let t = parts.length ? 'You plan to pay with ' + andList(parts) + '.' : 'You haven\'t added scholarships, savings or other support yet.';
      t += maxB === 0 ? ' That covers the full cost of your degree.'
        : ' The rest, ' + makePill(minB === maxB ? usd(maxB) : usd(minB) + ' to ' + usd(maxB)) + (costCC.length > 1 ? ' depending on the country' : '') + ', would be borrowed and repaid over ' + makePill(f.years + ' years') + '.';
      if (S.debtYrs && maxB > 0) t += ' You\'d like to be debt-free within ' + makePill(S.debtYrs) + '.';
      narr.pay = t;
    }

    // Repayment time you want × repayment time on the Costs tab
    const dy = parseInt(S.debtYrs);
    if (dy && f.years > dy && maxB > 0) {
      const k = costCC[borrow.indexOf(maxB)];
      add('pay', 'con', 'Longer repayment than you want', 'You\'d like to be debt-free within ' + dy + ' years, but the Costs tab spreads repayment over ' + f.years + '.',
        'Repaying in ' + dy + ' years would mean about ' + usd10(loanPayment(maxB, f.rate, dy)) + ' a month (studying in ' + name(k) + ') instead of ' + usd10(cost[k].monthlyPayment) + '. Change it with the repayment slider.');
    }

    // Loan payment × take-home pay (common rule of thumb: under about 10%)
    if (careers.length && maxB > 0) {
      const ok = [], heavy = [];
      careers.forEach(c => {
        let w = null;
        (budgets[c] || []).forEach(x => regions.forEach(r => {
          const th = x.b[r].takeHome;
          if (th && x.pay > 0) { const share = x.pay / th; if (!w || share > w.share) w = {share, k: x.k}; }
        }));
        if (!w) return;
        if (w.share <= 0.10) ok.push(c);
        else heavy.push({c, w});
      });
      if (ok.length) add('pay', 'pro', 'Manageable loan payments', 'Wherever you study among your countries, the loan payment stays under 10% of take-home pay' + whereText + ' for ' + andList(ok) + ': a common rule of thumb for manageable student debt.', '', ok, 2);
      if (heavy.length) {
        const cheapest = costCC.slice().sort((a, b) => cost[a].monthlyPayment - cost[b].monthlyPayment)[0];
        const worstK = heavy[0].w.k;
        add('pay', 'con', 'Loan payments take a big share of pay',
          'Your loan payment would take more than 10% of take-home pay' + whereText + ': ' + andList(heavy.map(h => h.c + ' about ' + Math.round(h.w.share * 100) + '% (studying in ' + name(h.w.k) + ')')) + '.',
          cheapest !== worstK && cost[cheapest].monthlyPayment < cost[worstK].monthlyPayment
            ? (cost[cheapest].monthlyPayment === 0 ? 'Studying in ' + name(cheapest) + ' would need no loan with your current support.' : 'Studying in ' + name(cheapest) + ' brings it to about ' + usd10(cost[cheapest].monthlyPayment) + ' a month.')
            : 'More scholarships or part-time work lower the amount to borrow (Costs tab sliders).', heavy.map(h => h.c), 2);
      }
    }

    // Cost priority × countries picked
    if ((S.cost === 'Critical' || S.cost === 'Balanced with other factors') && costCC.length > 1 && maxB - minB > 10000) {
      const lo = costCC[borrow.indexOf(minB)], hi = costCC[borrow.indexOf(maxB)];
      add('pay', 'pro', 'A cheaper option is already on your list', name(lo) + ' is the lowest-cost country you picked: ' + (minB === 0 ? 'no loan needed' : 'about ' + usd(minB) + ' to borrow in total') + ', against ' + usd(maxB) + ' in ' + name(hi) + '.', '', [name(lo)]);
    }
    if (S.cost === 'Critical' && costCC.length && costCC.every(k => ['us', 'uk', 'canada'].includes(k)) && maxB > 0)
      add('pay', 'con', 'Only higher-cost countries picked', 'Cost is a deciding factor for you, but every country you picked charges high tuition.', 'Public universities in Germany, France, Italy and Spain charge low fees even for students from outside the EU (see the Countries tab).');

    // Citizenship × tuition rates
    const twoRate = ccs.filter(k => { const cb = getCountryCostBreakdown(k); return cb && cb.tui_eu !== undefined && cb.tui_eu < cb.tui; });
    if (twoRate.length && isEU) {
      add('pay', 'pro', 'EU tuition rates', 'As an EU citizen you pay the lower EU fee in ' + andList(twoRate.map(k => { const cb = getCountryCostBreakdown(k); return name(k) + ' (' + (cb.tui_eu === 0 ? 'free' : usd(cb.tui_eu) + '/yr') + ' instead of ' + usd(cb.tui) + ')'; })) + '.', '', twoRate.map(name));
    } else if (twoRate.length) {
      add('pay', 'neutral', 'You pay the international fee', andList(twoRate.map(name)) + (twoRate.length > 1 ? ' are' : ' is') + ' free or cheaper for EU citizens; as a non-EU citizen you pay ' + andList(twoRate.map(k => usd(getCountryCostBreakdown(k).tui) + '/yr in ' + name(k))) + '.', 'The Scholarships tab lists fee scholarships for international students.', twoRate.map(name));
    }

    // US public school choices × cost priority
    if (costCC.includes('us') && (S.cost === 'Critical' || S.cost === 'Balanced with other factors')) {
      const route = getCommunityCollegeRoute(getCostTuition('us'));
      if (route) add('pay', 'neutral', 'Community college start', 'Two years at a community college, then transferring to finish your bachelor\'s, could save about ' + usd(route.savings) + ' in US tuition.', 'Check that your credits will transfer before you enroll.', ['United States']);
      if (S.inStateTuitionPref === 'out-of-state-public') add('pay', 'con', 'Out-of-state tuition', 'You picked out-of-state public universities, which charge far more than public universities in your home state.', 'Your home state\'s public universities are usually the cheapest US option.', ['United States']);
    }

    if (f.schol === 0 && maxB > 0) add('pay', 'neutral', 'No scholarships counted yet', 'Your plan doesn\'t count any scholarships yet.', 'The Scholarships tab lists options for each country you picked; add what you expect with the Costs tab slider.');
  }

  // ---------- 5. After you graduate ----------
  {
    const vt = {'In the US': 'in the US', 'In Europe': 'in Europe', 'Anywhere globally': 'wherever the work is'}[S.vision];
    narr.after = vt ? 'In five years you see yourself living and working ' + makePill(vt) + '.' : '';

    const studyEU = ccs.filter(k => EU_FREE_MOVEMENT.includes(k));
    if (S.vision === 'In Europe') {
      if (isEU) add('after', 'pro', 'Free to work across Europe', 'As an EU citizen you can live and work anywhere in the EU, Norway, Iceland, Liechtenstein and Switzerland, wherever you study.', '');
      else add('after', 'con', 'You\'ll need a work permit in Europe', 'You want to work in Europe, and as a non-EU citizen you\'ll need a work permit there.',
        studyEU.length ? 'Studying there helps. After graduating you get: ' + studyEU.map(k => name(k) + ', ' + GRADUATE_ROUTE[k]).join('; ') + '. Each permit covers that country only.'
          : 'Studying in Europe is the easiest way in: most countries give graduates time to look for work (see the Countries tab).');
    } else if (S.vision === 'In the US') {
      if (isUS) {
        const abroad = ccs.filter(k => k !== 'us');
        const licensed = careers.filter(c => { const l = getCareerLicensing(c); return l && l.status === 'required' && ['us', 'state'].includes(l.scope); });
        if (abroad.length && licensed.length) add('after', 'con', 'A US licence with a degree from abroad', andList(licensed) + (licensed.length > 1 ? ' need' : ' needs') + ' a US licence, and a degree from ' + andList(abroad.map(name)) + ' usually needs extra steps (a credential review, sometimes more exams or study) before you can get one.', 'If you plan to practise in the US, studying there is the simpler route.', licensed);
        else if (abroad.length) add('after', 'neutral', 'Coming back to the US', 'As a US citizen you can come back to work in the US any time after studying in ' + andList(abroad.map(name)) + '.', 'Check that employers in your field know the degree; many European bachelor\'s are 3 years and more specialised.');
      } else {
        add('after', 'con', 'You\'ll need a US work visa', 'You want to work in the US, and as a non-US citizen you\'ll need a work visa.', ccs.includes('us') ? 'Studying there helps: ' + GRADUATE_ROUTE.us + '.' : 'Studying in the US gives you ' + GRADUATE_ROUTE.us + '.');
      }
    } else if (S.vision === 'Anywhere globally' && careers.length) {
      const port = c => (getCareerPortability(c) || {}).level;
      const tied = careers.filter(c => { const l = getCareerLicensing(c) || {}; return port(c) === 'LOW' || (l.status === 'required' && ['state', 'country_specific'].includes(l.scope)); });
      const travels = careers.filter(c => port(c) === 'HIGH' && !tied.includes(c));
      if (travels.length) add('after', 'pro', 'Easy to take abroad', andList(travels) + (travels.length > 1 ? ' are' : ' is') + ' easy to take to another country, which suits your plan to work wherever the work is.', '', travels);
      if (tied.length) add('after', 'con', 'Tied to where you qualify', andList(tied) + (tied.length > 1 ? ' are' : ' is') + ' tied to the country where you qualify, so moving usually means extra exams or retraining.', 'Qualifying in the country where you most want to live saves those steps.', tied);
    }

    // Money left each month (when financial security isn't a stated goal, only real shortfalls)
    if (!(S.motivations || []).includes('Financial security')) {
      const short = careers.map(c => ({c, w: worst(c)})).filter(x => x.w && x.w.left < 0);
      if (short.length) add('after', 'con', 'Pay may not cover the basics', 'After tax, typical living costs and your loan payment, ' + andList(short.map(x => x.c + ' falls about ' + usd10(-x.w.left) + ' a month short' + (regions.length > 1 ? ' in ' + regionName(x.w.r) : ''))) + whereText + '.', budgetNext, short.map(x => x.c), 2);
    }

    // Job outlook (BLS 2025-35, US)
    const g = c => getCareerGrowth(c) || {};
    const growing = careers.filter(c => ['high', 'very_high'].includes(g(c).magnitude));
    const shrinking = careers.filter(c => typeof g(c).pct === 'number' && g(c).pct < 1);
    const usNote = S.vision === 'In Europe' ? ' (US figures; Europe may differ)' : '';
    if (growing.length) add('after', 'pro', 'Growing job market', 'US jobs in ' + andList(growing.map(c => c + ' (+' + g(c).pct + '%)')) + ' are projected to grow over 2025–35' + usNote + '.', '', growing);
    if (shrinking.length) add('after', 'con', 'Few new jobs', 'US jobs in ' + andList(shrinking) + ' are projected to ' + (shrinking.every(c => g(c).pct < 0) ? 'shrink' : 'stay about flat') + ' over 2025–35' + usNote + '.', 'Jobs still open up as people retire or change careers, but expect more competition for them.', shrinking);
  }

  return {ch, narr};
}

function renderInsightItem(it) {
  const color = {pro: 'var(--ok)', neutral: 'var(--tx2)', con: 'var(--warn)', conflict: 'var(--bad)'}[it.type];
  return '<div style="border:1px solid var(--bdr);border-left:4px solid ' + color + ';border-radius:6px;background:#fff;padding:10px 14px;margin:8px 0;font-size:13px;line-height:1.5">' +
    '<div style="font-weight:700;color:var(--dk);margin-bottom:2px">' + it.title + '</div>' +
    '<div style="color:var(--tx1)">' + it.msg + '</div>' +
    (it.next ? '<div style="color:var(--tx2);margin-top:4px">' + it.next + '</div>' : '') + '</div>';
}

function renderInsights(){
  const el = document.getElementById('insights-container');
  if(!el) return;
  if(!INSIGHTS_LOADED){el.innerHTML='<p>Loading insights...</p>';setTimeout(renderInsights,100);return}

  // Sync costCC with cc if not already set, so cost insights use current country selections
  if(S.cc.length > 0 && S.costCC.length === 0) S.costCC = [...S.cc];
  else if(S.cc.length === 0) S.costCC = [];

  const {ch, narr} = buildInsightChapters();
  const chapters = [
    ['goals', 'What you\'re looking for'],
    ['study', 'What you\'ll study'],
    ['where', 'Where you\'ll study'],
    ['pay', 'How you\'ll pay'],
    ['after', 'After you graduate']
  ];
  const order = {pro: 0, neutral: 1, con: 2, conflict: 3};
  let html = '', n = 0;
  chapters.forEach(([key, title]) => {
    const items = ch[key].slice().sort((a, b) => order[a.type] - order[b.type]);
    if (!narr[key] && !items.length) return;
    n++;
    html += '<h2 style="margin:28px 0 6px;color:var(--dk);font-size:20px">' + n + '. ' + title + '</h2>';
    if (narr[key]) html += '<p style="line-height:1.6;color:var(--tx1);margin:6px 0 10px;font-size:14px">' + narr[key] + '</p>';
    items.forEach(it => { html += renderInsightItem(it); });
  });

  if (!n) { el.innerHTML = guidanceMsg('Make selections across tabs to see personalized insights'); return; }

  // Bottom line: the strongest point and the most important thing to look at
  const all = chapters.flatMap(([key]) => ch[key]);
  const top = list => list.reduce((m, i) => (!m || i.weight > m.weight ? i : m), null);
  const best = top(all.filter(i => i.type === 'pro'));
  const worry = top(all.filter(i => i.type === 'conflict')) || top(all.filter(i => i.type === 'con'));
  if (best || worry) {
    html += '<h2 style="margin:28px 0 6px;color:var(--dk);font-size:20px">The bottom line</h2><p style="line-height:1.6;color:var(--tx1);margin:6px 0 10px;font-size:14px">' +
      (best ? 'Working in your favour: <b>' + best.title + '</b>. ' : '') +
      (worry ? 'Look at first: <b>' + worry.title + '</b>. ' : '') +
      'Change your choices on the earlier tabs and this page updates.</p>';
  }
  el.innerHTML = html;
}


// Export all functions to window for global access
window.formatMoneyRange = formatMoneyRange;
window.formatEducationSummary = formatEducationSummary;
window.formatGrowth = formatGrowth;
window.formatPortability = formatPortability;
window.formatLicensing = formatLicensing;
window.formatDemand = formatDemand;
window.renderPathfinderTab = renderPathfinderTab;
window.renderCareerView = renderCareerView;
window.renderCatTable = renderCatTable;
window.renderSubPills = renderSubPills;
window.renderCareerTable = renderCareerTable;
window.renderFilterSubPills = renderFilterSubPills;
window.renderPracPills = renderPracPills;
window.renderFilterAnalysis = renderFilterAnalysis;
window.renderFilterResult = renderFilterResult;
window.renderCCChips = renderCCChips;
window.renderCCTable = renderCCTable;
window.renderUniversities = renderUniversities;
window.renderScholar = renderScholar;
window.renderCostChips = renderCostChips;
window.renderCostTable = renderCostTable;
window.renderTransition = renderTransition;
window.renderExChips = renderExChips;
window.renderPath = renderPath;
window.renderInsights = renderInsights;
window.renderDiscoverySelectorOptions = renderDiscoverySelectorOptions;
window.renderDiscoveryPills = renderDiscoveryPills;
window.renderResources = function() { if (window.initRes) window.initRes(); };
window.initRes = initRes;
window.startOver = startOver;
