// Utility helpers
const qs = (s, p=document) => p.querySelector(s);
const qsa = (s, p=document) => [...p.querySelectorAll(s)];

// Elements
const app = qs('.app');
const exprEl = qs('#expression');
const resultEl = qs('#result');
const keys = qs('.keys');
const historyList = qs('#historyList');
const themeToggle = qs('#themeToggle');
const copyBtn = qs('#copyResult');
const clearHistoryBtn = qs('#clearHistory');

// State
let expr = '';
let justEvaluated = false;
let history = JSON.parse(localStorage.getItem('calc-history') || '[]');

function renderHistory(){
  historyList.innerHTML = '';
  history.slice().reverse().forEach(item => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerHTML = `<span class="h-expr">${item.expr}</span><span class="h-res">${item.res}</span>`;
    li.title = 'Click to reuse';
    li.addEventListener('click', () => {
      expr = item.res.toString();
      exprEl.textContent = expr;
      preview();
    });
    historyList.appendChild(li);
  });
}
renderHistory();

function sanitizeExpression(s){
  // Keep only digits, operators, parentheses, dot and percent
  return s.replace(/[^0-9+\-*/().%]/g, '');
}

function toJSExpression(s){
  // Convert % to /100 with correct binding: 50% -> (50/100)
  return s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
}

function evaluateExpression(s){
  const safe = toJSExpression(sanitizeExpression(s));
  if (!safe) return '';
  try {
    // eslint-disable-next-line no-new-func
    const val = Function(`"use strict"; return (${safe})`)();
    if (typeof val === 'number' && isFinite(val)) {
      return +parseFloat(val.toPrecision(12));
    }
  } catch (e){ /* ignore */ }
  return 'Error';
}

function preview(){
  const v = evaluateExpression(expr);
  resultEl.textContent = (v === '' ? '0' : v);
}

function append(val){
  if (justEvaluated && /[0-9.]/.test(val)) { // start new number after equals
    expr = '';
  }
  justEvaluated = false;
  // Prevent duplicate operators or multiple dots in current number
  const last = expr.slice(-1);
  if (/[+\-*/.]/.test(val) && /[+\-*/.]/.test(last) && !(val==='.' && /\d/.test(last))) {
    expr = expr.slice(0, -1) + val; // replace operator
  } else {
    // Only one dot per number chunk
    if (val === '.') {
      const chunk = expr.split(/[-+*/()]/).pop();
      if (chunk.includes('.')) return;
    }
    expr += val;
  }
  exprEl.textContent = expr;
  preview();
}

function clearAll(){
  expr = '';
  exprEl.textContent = '';
  resultEl.textContent = '0';
  justEvaluated = false;
}

function clearEntry(){
  expr = expr.slice(0, -1);
  exprEl.textContent = expr;
  preview();
}

function negate(){
  // Negate last number or overall if simple
  const match = expr.match(/(\d+(?:\.\d+)?)(?!.*\d)/);
  if (match){
    const start = match.index;
    const end = start + match[0].length;
    const num = match[0];
    const before = expr.slice(0, start);
    const after = expr.slice(end);
    expr = `${before}(-${num})${after}`;
  } else if (expr){
    expr = `(-1*(${expr}))`;
  }
  exprEl.textContent = expr;
  preview();
}

function equals(){
  const v = evaluateExpression(expr);
  if (v === 'Error' || v === '') return;
  // Save to history
  history.push({expr, res: v});
  localStorage.setItem('calc-history', JSON.stringify(history.slice(-50)));
  renderHistory();
  expr = String(v);
  exprEl.textContent = expr;
  resultEl.textContent = v;
  justEvaluated = true;
}

// Button clicks
// keys.addEventListener('click', (e)=>{
//   const b = e.target.closest('button');
//   if (!b) return;
//   const val = b.dataset.val;
//   const act = b.dataset.act;
//   if (val != null){
//     append(val);
//   } else if (act){
//     if (act==='clear') clearAll();
//     if (act==='ce') clearEntry();
//     if (act==='equals') equals();
//     if (act==='negate') negate();
//   }
// });

// Keyboard support
const keyMap = {
  'Enter':'equals','=':'equals','c':'clear','Escape':'clear','Backspace':'ce'
};
document.addEventListener('keydown', (e)=>{
  const k = e.key;
  if (/^[0-9.+\-*/()%]$/.test(k)) { append(k); e.preventDefault(); return; }
  if (keyMap[k]){
    const act = keyMap[k];
    if (act==='equals') equals();
    if (act==='clear') clearAll();
    if (act==='ce') clearEntry();
    e.preventDefault();
  }
});

// Theme toggle
themeToggle.addEventListener('change', ()=>{
  app.setAttribute('data-theme', themeToggle.checked ? 'light':'dark');
});

// Copy result
copyBtn.addEventListener('click', async ()=>{
  const txt = resultEl.textContent.trim();
  try{
    await navigator.clipboard.writeText(txt);
    copyBtn.textContent = '✅';
    setTimeout(()=>copyBtn.textContent='📋', 900);
  }catch(_){/* ignore */}
});

// Clear history
clearHistoryBtn.addEventListener('click', ()=>{
  history = [];
  localStorage.removeItem('calc-history');
  renderHistory();
});

// Initial preview
preview();
