const registrationFee = 50;
const currency = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});

const comps=[['AB','F','A/B Feminino'],['AB','M','A/B Masculino'],['CD','F','C/D Feminino'],['CD','M','C/D Masculino']];let state={players:[],events:{}},tab='inscricao',selected=0;function id(){return crypto.randomUUID()}function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}function eventKey(c){return c[0]+c[1]}function relevant(p,c){return (c[0]==='AB'?'AB'.includes(p.cat):'CD'.includes(p.cat))&&p.sex===c[1]}function labelPair(p){return p?esc(p.names.join(' + ')):'A definir'}function render(){document.getElementById('tabs').innerHTML=[['inscricao','Cadastrar atleta'],['inscritos','Inscritos'],['convidados','Convidados'],['sorteio','Sorteio e grupos'],['jogos','Jogos e resultados']].map(([k,n])=>`<button class="tab ${tab===k?'active':''}" onclick="openTab('${k}')">${n}</button>`).join('');let el=document.getElementById('content');el.innerHTML=tab==='inscricao'?registration():tab==='inscritos'?list():tab==='convidados'?guestsPage():tab==='sorteio'?drawPage():gamesPage()}
function registration(){return `<section class="card"><h2>Cadastro pela organização</h2><p class="muted">Após receber o comprovante por WhatsApp, cadastre o atleta e marque o pagamento confirmado. Somente atletas confirmados entram no sorteio.</p><form onsubmit="register(event)"><label>Nome completo</label><input name="name" required maxlength="90" placeholder="Nome do atleta"><div class="grid"><div><label>Categoria individual</label><select name="cat"><option>A</option><option>B</option><option>C</option><option>D</option></select></div><div><label>Modalidade</label><select name="sex"><option value="F">Feminino</option><option value="M">Masculino</option></select></div></div><label style="display:flex;gap:8px;align-items:center"><input style="width:auto" type="checkbox" name="paid"> Pagamento confirmado (${currency.format(registrationFee)})</label><p><button class="primary">Cadastrar atleta</button></p></form></section><section class="card"><h3>Informações do evento</h3><p>📅 Sábado, 19/12/2026 · ⏰ 7h30: Feminino A/B, Feminino C/D e Masculino C/D · por volta das 9h: Masculino A/B<br>📍 Arena Posto 011 · 💰 ${currency.format(registrationFee)} por atleta, com café da manhã incluso</p><p class="notice">Uso exclusivo dos organizadores. As inscrições e os resultados são compartilhados entre os administradores.</p></section>`}
async function register(e){e.preventDefault();let f=new FormData(e.target),name=String(f.get('name')).trim(),cat=f.get('cat'),sex=f.get('sex');if(!name)return;state.players.push({id:id(),name,cat,sex,paid:f.get('paid')==='on'});if(await save()){e.target.reset();render()}}
function list(){const paidCount = state.players.filter(player => player.paid).length;return `<section class="card"><h2>Inscritos (${state.players.length})</h2><p class="pill">Pagamentos confirmados: ${paidCount}</p><p class="pill">Arrecadação dos atletas: ${currency.format(paidCount * registrationFee)}</p>${comps.map(c=>{let a=state.players.filter(p=>relevant(p,c));return `<h3>${c[2]} (${a.length})</h3>${a.length?`<div class="scroll"><table><tr><th>Atleta</th><th>Categoria</th><th>Pagamento</th><th>Ações</th></tr>${a.map(p=>`<tr><td>${esc(p.name)}</td><td>${p.cat}</td><td><button class="${p.paid?'primary':''}" onclick="togglePaid('${p.id}')">${p.paid?'✓ Confirmado':'Pendente'}</button></td><td><button onclick="editPlayer('${p.id}')">Editar</button> <button class="danger" onclick="removePlayer('${p.id}')">Excluir</button></td></tr>`).join('')}</table></div>`:'<p class="muted">Nenhuma inscrição.</p>'}`}).join('')}</section>`}async function togglePaid(pid){let p=state.players.find(p=>p.id===pid);if(!p)return;if(Object.keys(state.events).length&&!confirm('Alterar pagamento pode afetar sorteios existentes. Continuar?'))return;p.paid=!p.paid;if(await save())render()}async function editPlayer(pid){let p=state.players.find(p=>p.id===pid);if(!p)return;let n=prompt('Nome do atleta:',p.name);if(n===null)return;n=n.trim();if(!n)return;let c=prompt('Categoria A, B, C ou D:',p.cat);if(c===null)return;c=c.trim().toUpperCase();if(!['A','B','C','D'].includes(c)){alert('Categoria inválida');return}let m=prompt('Modalidade: F (feminino) ou M (masculino):',p.sex);if(m===null)return;m=m.trim().toUpperCase();if(!['F','M'].includes(m)){alert('Modalidade inválida');return}if(Object.keys(state.events).length&&!confirm('Editar atleta pode invalidar sorteios existentes. Continuar?'))return;p.name=n;p.cat=c;p.sex=m;if(await save())render()}async function removePlayer(pid){if(!confirm('Excluir atleta? Isso pode invalidar sorteios existentes.'))return;state.players=state.players.filter(p=>p.id!==pid);if(await save())render()}
function picker(){return `<label>Disputa</label><select onchange="selected=+this.value;render()">${comps.map((c,i)=>`<option value="${i}" ${i===selected?'selected':''}>${c[2]}</option>`).join('')}</select>`}function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const tournamentFormats = {
  ABF: {groups: 4, min: 8, playoff: 'quarters', label: '4 grupos com quartas de final'},
  ABM: {groups: 2, min: 6, playoff: 'semis', label: '2 grupos com semifinais'},
  CDF: {groups: 3, min: 9, playoff: 'quarters', label: '3 grupos de 3 duplas • duas melhores líderes direto nas semifinais'},
  standard: {groups: 2, min: 4, playoff: 'semis', label: '2 grupos com semifinais'}
};
function formatFor(c) { return tournamentFormats[eventKey(c)] || tournamentFormats.standard; }
function actualFormat(e) { return e.playoff || 'semis'; }
function groupLabel(e, i) { return e.groups.length === 1 ? 'Grupo único' : 'Grupo ' + 'ABCD'[i]; }
const fixedPairs = {
  ABM: ["96444c38-dee0-4a99-bf8a-d8807438011d","03d6c886-8f03-438d-9045-76bed9298804"],
  CDM: ["0933bd02-d9b2-4ae7-ad4e-06c0bbd25a25","6313a4be-9140-4c53-baae-f832cf8ee08b"]
};
function pairLock(event, pair, key) {
  if (pair.ids.some(id => fixedPairs[key]?.includes(id))) return 'Dupla fixa';
  const games = [...event.matches, ...(event.quarters || []), ...event.semis, event.final];
  if (games.some(m => m && (m.a === pair.id || m.b === pair.id) && (m.sa != null || m.sb != null))) {
    return 'Já tem placar';
  }
  return '';
}

function pairRow(event, pair, key) {
  const lock = pairLock(event, pair, key);
  const action = lock ? `<span class="muted">${lock}</span>` :
    `<button type="button" onclick="editPair(this,${event.pairs.indexOf(pair)})">Editar dupla</button>`;
  return `<div class="match"><div class="pair-row"><strong>${labelPair(pair)}</strong>${action}</div></div>`;
}

function editPair(button, index) {
  const category = comps[selected], key = eventKey(category);
  const event = state.events[key], pair = event.pairs[index];
  const startRevision = revision;
  document.getElementById('pair-editor')?.remove();
  const form = document.createElement('form');
  form.id = 'pair-editor';
  form.innerHTML = `<label>Quem sai desta dupla?
      <select name="out">${pair.names.map((n,i) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></label>
    <label>Quem entra?
      <select name="incoming" required><option value="">Escolha um atleta</option></select></label>
    <div role="status"></div>
    <button class="primary" disabled>Salvar troca</button>
    <button type="button">Cancelar</button>`;
  const incoming = form.elements.incoming;
  const submit = form.querySelector('.primary');
  const preview = form.querySelector('[role=status]');
  const options = [];
  function addOption(player, other, slot, group) {
    if (!player?.paid || !relevant(player, category)) return;
    const option = new Option(player.name + ' · ' + group, options.length);
    incoming.add(option);
    options.push({player, other, slot});
  }
  for (const player of state.players.slice().sort((a,b) => a.name.localeCompare(b.name,'pt-BR'))) {
    const other = event.pairs.find(p => p.ids.includes(player.id));
    if (other) {
      if (other === pair || pairLock(event, other, key)) continue;
      const group = event.groups.findIndex(g => g.includes(other.id));
      addOption(player, other, other.ids.indexOf(player.id), groupLabel(event, group));
    } else if (event.waiting.some(p => p.id === player.id)) {
      addOption(player, null, null, 'Lista de espera');
    }
  }
  function prepare() {
    if (incoming.value === '') return;
    const {player, other, slot} = options[Number(incoming.value)];
    const out = Number(form.elements.out.value);
    const outgoing = state.players.find(p => p.id === pair.ids[out]);
    if (!outgoing?.paid || !relevant(outgoing, category)) return;
    function replace(original, position, athlete) {
      const copy = {...original, ids:[...original.ids], names:[...original.names]};
      copy.ids[position] = athlete.id;
      copy.names[position] = athlete.name;
      return copy;
    }
    const first = replace(pair, out, player);
    const second = other && replace(other, slot, outgoing);
    const pairs = event.pairs.map(p => p === pair ? first : p === other ? second : p);
    const waiting = other ? event.waiting : event.waiting.map(p => p.id === player.id ? outgoing : p);
    return {first, second, outgoing, updated:{...event, pairs, waiting}};
  }
  form.onchange = () => {
    const change = prepare();
    submit.disabled = !change;
    preview.innerHTML = change ? `<p><strong>Nova dupla</strong><br>${labelPair(change.first)}</p>
      ${change.second ? `<p><strong>Outra dupla</strong><br>${labelPair(change.second)}</p>` :
        `<p>Vai para a espera: ${esc(change.outgoing.name)}</p>`}` : '';
  };
  form.querySelector('button[type=button]').onclick = () => form.remove();
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (busy || startRevision !== revision || state.events[key] !== event) return;
    const change = prepare();
    if (!change || !confirm('Confirmar a troca nas súmulas e nos jogos desta categoria?')) return;
    const next = {...state, events:{...state.events, [key]:change.updated}};
    if (await save(next)) render();
  };
  if (!options.length) preview.textContent = 'Nenhum atleta disponível para troca.';
  button.closest('.match').append(form);
  form.scrollIntoView({block:'nearest'});
}

function drawPage() {
  const c = comps[selected], e = state.events[eventKey(c)], f = formatFor(c);
  const a = state.players.filter(p => p.paid && p.sex === c[1] && p.cat === c[0][0]);
  const b = state.players.filter(p => p.paid && p.sex === c[1] && p.cat === c[0][1]);
  const fixedIds = fixedPairs[eventKey(c)];
  const rule = eventKey(c) === 'CDF' ? 'Prioridade para duplas C/D. Atletas excedentes formam duplas entre si.' : fixedIds
    ? 'Dupla fixa: ' + fixedIds.map(pid => esc(state.players.find(p => p.id === pid)?.name || 'atleta ausente')).join(' e ') + '. As demais duplas e os grupos serão sorteados.'
    : `Uma dupla reúne um atleta ${c[0][0]} e um atleta ${c[0][1]}.`;
  return `<section class="card"><h2>Sorteio de duplas e grupos</h2><p class="notice">Somente pagamentos confirmados participam do sorteio.</p>${picker()}
    <p><span class="pill">${c[0][0]}: ${a.length} atletas</span><span class="pill">${c[0][1]}: ${b.length} atletas</span></p>
    <p><strong>${f.label}</strong></p><p class="muted">${rule} Mínimo: ${f.min} duplas. Os excedentes ficam na lista de espera.</p>
    ${e && actualFormat(e) !== f.playoff ? '<p class="notice">O sorteio salvo usa o formato antigo. Ele continua intacto. Refazer o sorteio aplica o novo formato e substitui apenas os jogos e placares desta disputa.</p>' : ''}
    <button class="primary" onclick="draw()">${e ? 'Refazer sorteio' : 'Sortear duplas e grupos'}</button>
    ${e ? `<h3>Grupos</h3>${e.groups.map((g,i) => `<h3>${groupLabel(e,i)}</h3>${g.map(pid => pairRow(e, e.pairs.find(p => p.id === pid), eventKey(c))).join('')}`).join('')}
    ${e.waiting.length ? `<h3>Lista de espera</h3><p>${e.waiting.map(p => esc(p.name)+' ('+p.cat+')').join(', ')}</p>` : ''}` : ''}</section>`;
}
function newMatch(stage, a, b) { return {id:id(),stage,a,b,sa:null,sb:null}; }
function groupFixtures(group, gi) {
  if (group.length === 3) {
    return [[0,1],[0,2],[1,2]].map(([a,b],i) => ({
      ...newMatch('group',group[a],group[b]),group:gi,round:i+1
    }));
  }
  const rotation = [...group];
  if (rotation.length % 2) rotation.push(null);
  const matches = [];
  for (let round = 1; round < rotation.length; round++) {
    for (let i = 0; i < rotation.length / 2; i++) {
      const a = rotation[i], b = rotation[rotation.length - 1 - i];
      if (a !== null && b !== null) matches.push({...newMatch('group',a,b),group:gi,round});
    }
    rotation.splice(1,0,rotation.pop());
  }
  return matches;
}
async function draw() {
  const c = comps[selected], key = eventKey(c), f = formatFor(c);
  const aa = shuffle(state.players.filter(p => p.paid && p.sex === c[1] && p.cat === c[0][0]));
  const bb = shuffle(state.players.filter(p => p.paid && p.sex === c[1] && p.cat === c[0][1]));
  const fixedIds = fixedPairs[key];
  if (fixedIds) {
    const pools = [aa, bb];
    for (const [i, pool] of pools.entries()) {
      const index = pool.findIndex(p => p.id === fixedIds[i]);
      if (index < 0) {
        alert('Confira a inscrição, a categoria e o pagamento dos dois atletas da dupla fixa.');
        return;
      }
      const [player] = pool.splice(index, 1);
      pool.unshift(player);
    }
  }
  if (fixedIds || key === 'CDF') {
    // Depois dos pares A/B, forme duplas com os excedentes já embaralhados.
    const larger = aa.length > bb.length ? aa : bb;
    const smaller = larger === aa ? bb : aa;
    while (larger.length - smaller.length >= 2) smaller.push(larger.pop());
  }
  const n = Math.min(aa.length,bb.length);
  if (n < f.min) { alert(`São necessárias pelo menos ${f.min} duplas para este formato.`); return; }
  if (state.events[key] && !confirm('Refazer o sorteio substitui os confrontos e apaga os placares desta disputa. Inscrições e Pix permanecem. Continuar?')) return;
  const pairs = shuffle(Array.from({length:n},(_,i) => ({id:id(),names:[aa[i].name,bb[i].name],ids:[aa[i].id,bb[i].id]})));
  const groups = Array.from({length:f.groups},() => []);
  pairs.forEach((p,i) => groups[i % groups.length].push(p.id));
  state.events[key] = {pairs,groups,matches:groups.flatMap(groupFixtures),waiting:[...aa.slice(n),...bb.slice(n)],playoff:f.playoff,quarters:[],semis:[],final:null};
  if (await save()) render();
}
function threeGroups(e) {
  return actualFormat(e) === 'quarters' && e.groups.length === 3;
}
function compareCampaign(a, b) {
  return b.w - a.w || (b.for - b.against) - (a.for - a.against) || b.for - a.for;
}
function tieRank(e, pid) {
  return (e.tieOrder || e.groups.flat()).indexOf(pid);
}
function rankGroup(e, stats) {
  const bucket = (items, value) => {
    const keys = [...new Set(items.map(value))].sort((a,b) => b-a);
    return keys.map(key => items.filter(item => value(item) === key));
  };
  const saldo = p => p.for - p.against;
  const completedGroup = completed(e.matches.filter(m => stats.some(p => p.pid === m.a) && stats.some(p => p.pid === m.b)));
  const headToHead = ([a,b]) => {
    const match = e.matches.find(m => (m.a === a.pid && m.b === b.pid) || (m.b === a.pid && m.a === b.pid));
    if (match && match.sa !== null && match.sb !== null && match.sa !== match.sb) {
      return winner(match) === a.pid ? [a,b] : [b,a];
    }
    return [a,b].map(p => ({...p, unresolved: 'confronto'}));
  };
  return bucket(stats, p => p.w).flatMap(tied => {
    if (tied.length === 1) return tied;
    if (!completedGroup) return tied.map(p => ({...p, unresolved: 'pendente'}));
    if (tied.length === 2) return headToHead(tied);
    if (tied.length !== 3) return tied.map(p => ({...p, unresolved: 'regulamento'}));
    return bucket(tied, saldo).flatMap(sameSaldo => {
      if (sameSaldo.length === 1) return sameSaldo;
      if (sameSaldo.length === 2) return headToHead(sameSaldo);
      const order = e.groupTieOrder;
      if (Array.isArray(order) && sameSaldo.every(p => order.includes(p.pid))) {
        return sameSaldo.sort((a,b) => order.indexOf(a.pid) - order.indexOf(b.pid));
      }
      return sameSaldo.map(p => ({...p, unresolved: 'sorteio'}));
    });
  });
}
function resolveGroupTies(e) {
  const pending = e.groups.flatMap((_,i) => standings(e,i)).filter(p => p.unresolved);
  if (!pending.length) return true;
  if (pending.some(p => p.unresolved !== 'sorteio')) {
    alert('Há um empate sem confronto direto vencedor ou fora dos critérios previstos. Revise os placares antes de gerar a próxima fase.');
    return false;
  }
  if (!confirm('Há três duplas empatadas em vitórias e saldo. Sortear a ordem da classificação entre as empatadas e gerar esta fase? As duplas e os confrontos da fase de grupos não serão alterados.')) return false;
  e.groupTieOrder = shuffle(pending.map(p => p.pid));
  return true;
}
function legacyRankGroup(e, stats) {
  return stats.sort((a, b) => {
    if (a.w !== b.w) return b.w - a.w;
    if (stats.filter(p => p.w === a.w).length === 2) {
      const match = e.matches.find(m => (m.a === a.pid && m.b === b.pid) || (m.b === a.pid && m.a === b.pid));
      if (match && match.sa !== null && match.sb !== null && match.sa !== match.sb) {
        return winner(match) === a.pid ? -1 : 1;
      }
    }
    return compareCampaign(a,b) || tieRank(e,a.pid) - tieRank(e,b.pid);
  });
}
function rankedGroups(e, legacy = false) {
  return e.groups.map((_,i) => standings(e,i,legacy)).sort(([a],[b]) =>
    compareCampaign(a,b) || tieRank(e,a.pid) - tieRank(e,b.pid));
}
function standings(e,gi,legacy=false){let stats=e.groups[gi].map(pid=>({pid,pts:0,w:0,d:0,l:0,for:0,against:0}));e.matches.filter(m=>m.group===gi&&m.sa!==null&&m.sb!==null).forEach(m=>{let a=stats.find(x=>x.pid===m.a),b=stats.find(x=>x.pid===m.b);a.for+=m.sa;a.against+=m.sb;b.for+=m.sb;b.against+=m.sa;if(m.sa>m.sb){a.w++;a.pts+=3;b.l++}else if(m.sa<m.sb){b.w++;b.pts+=3;a.l++}else{a.d++;b.d++;a.pts++;b.pts++}});return legacy ? legacyRankGroup(e,stats) : rankGroup(e,stats)}
function directLeaderIds(e) {
  if (Array.isArray(e.qualifyingLeaderIds) && e.qualifyingLeaderIds.length === 2) return e.qualifyingLeaderIds;
  return rankedGroups(e, true).slice(0,2).map(([leader]) => leader.pid);
}
function matchHtml(m,e){let a=e.pairs.find(p=>p.id===m.a),b=e.pairs.find(p=>p.id===m.b);return `<div class="match"><div class="matchrow"><strong>${labelPair(a)}</strong><input class="score" id="a_${m.id}" type="number" min="0" value="${m.sa??''}" placeholder="0"><span>×</span><input class="score" id="b_${m.id}" type="number" min="0" value="${m.sb??''}" placeholder="0"><strong>${labelPair(b)}</strong><button onclick="score('${m.id}')">Salvar</button></div></div>`}

async function score(mid) {
  const e = state.events[eventKey(comps[selected])];
  const m = e && [...e.matches,...(e.quarters || []),...e.semis,...(e.final ? [e.final] : [])].find(x => x.id === mid);
  if (!m) return;
  const a = document.getElementById('a_'+mid).value, b = document.getElementById('b_'+mid).value;
  if (a === '' || b === '' || !Number.isInteger(+a) || !Number.isInteger(+b) || +a < 0 || +b < 0) { alert('Informe dois placares inteiros não negativos.'); return; }
  if (m.stage !== 'group' && +a === +b) { alert('Uma partida eliminatória precisa ter um vencedor.'); return; }
  if (m.sa === +a && m.sb === +b) { message('O placar já está salvo.'); return; }
  const winnerChanges = m.sa === null || m.sb === null || (m.sa > m.sb) !== (+a > +b);
  const dropQuarters = m.stage === 'group' && !!e.quarters?.length;
  const dropSemis = (m.stage === 'group' || (m.stage === 'quarter' && winnerChanges)) && !!e.semis.length;
  const dropFinal = (m.stage === 'group' || ((m.stage === 'quarter' || m.stage === 'semi') && winnerChanges)) && !!e.final;
  const affected = [dropQuarters && 'quartas', dropSemis && 'semifinais', dropFinal && 'final'].filter(Boolean);
  if (affected.length && !confirm('Alterar este placar remove os jogos e placares de: ' + affected.join(', ') + '. Continuar?')) return;
  if (m.stage === 'group') delete e.groupTieOrder;
  m.sa = +a; m.sb = +b;
  if (dropQuarters) {
    e.quarters = [];
    delete e.tieOrder;
    delete e.qualifyingLeaderIds;
  }
  if (dropSemis) e.semis = [];
  if (dropFinal) e.final = null;
  if (await save()) render();
}
function completed(ms) { return !!ms?.length && ms.every(m => m.sa !== null && m.sb !== null); }
function winner(m) { return m.sa > m.sb ? m.a : m.b; }
function gamesPage() {
  const c = comps[selected], e = state.events[eventKey(c)];
  if (!e) return `<section class="card"><h2>Jogos e resultados</h2>${picker()}<p class="notice">Faça primeiro o sorteio desta disputa.</p></section>`;
  const fmt = actualFormat(e);
  const groups = e.groups.map((g,i) => {
    const matches = e.matches.filter(m => m.group === i);
    let lastRound;
    const rows = matches.map(m => {
      const title = m.round && m.round !== lastRound ? `<h4>Rodada ${m.round}</h4>` : '';
      lastRound = m.round;
      return title + matchHtml(m,e);
    }).join('');
    return `<h3>${groupLabel(e,i)} · jogos</h3>${rows}<h3>Classificação · ${groupLabel(e,i)}</h3>
      <div class="scroll"><table><tr><th>Pos.</th><th>Dupla</th><th>Pts</th><th>V</th><th>E</th><th>D</th><th>Saldo</th></tr>
      ${standings(e,i).map((s,j) => `<tr><td>${s.unresolved ? (s.unresolved === 'sorteio' ? 'Sorteio pendente' : '—') : (j+1)+'º'}</td><td>${labelPair(e.pairs.find(p => p.id === s.pid))}</td><td>${s.pts}</td><td>${s.w}</td><td>${s.d}</td><td>${s.l}</td><td>${s.for-s.against}</td></tr>`).join('')}</table></div>`;
  }).join('');
  const tableReady = completed(e.matches);
  const quarters = e.quarters || [];
  const btn = (fn,label,enabled) => `<button class="primary" onclick="${fn}()" ${enabled ? '' : 'disabled'}>${label}</button>`;
  const round = (label,ms) => `<h2>${label}</h2>${ms.map(m => matchHtml(m,e)).join('')}`;
  let rounds = '';
  if (threeGroups(e) && quarters.length) {
    const leaders = directLeaderIds(e);
    rounds = '<h3>Direto para as semifinais</h3>' + leaders.map((pid,i) =>
      `<p>${i+1}ª líder: ${labelPair(e.pairs.find(p => p.id === pid))}</p>`).join('');
  }
  if (fmt === 'none') {
    if (tableReady) rounds = '<h2>Classificação final do grupo único</h2>';
  } else {
    if (fmt === 'quarters') {
      rounds += quarters.length ? round('Quartas de final',quarters) : btn('makeQuarters','Gerar quartas de final',tableReady);
    }
    if (fmt !== 'quarters' || quarters.length) {
      rounds += e.semis.length ? round('Semifinais',e.semis) : btn('makeSemis','Gerar semifinais',fmt === 'quarters' ? completed(quarters) : tableReady);
    }
    if (e.semis.length) {
      rounds += e.final ? round('Final',[e.final]) : btn('makeFinal','Gerar final',completed(e.semis));
    }
    if (e.final && completed([e.final])) rounds += `<h2>🏆 Campeões: ${labelPair(e.pairs.find(p => p.id === winner(e.final)))}</h2>`;
  }
  return `<section class="card"><h2>Jogos e resultados</h2>${picker()}
    ${fmt !== formatFor(c).playoff ? '<p class="notice">Sorteio salvo no formato antigo. Para usar o novo, revise a aba Sorteio e grupos.</p>' : ''}
    ${groups}<p class="muted">Classificação no grupo: mais vitórias. Duas duplas empatadas: confronto direto. Três empatadas: saldo de games; se só duas mantiverem o mesmo saldo, confronto direto entre elas; se as três tiverem saldo igual, sorteio confirmado pela organização ao gerar a próxima fase.</p>${threeGroups(e) ? '<p class="muted">Passam duas por grupo. As duas melhores líderes, comparadas entre grupos, vão direto às semifinais.</p>' : ''}${rounds}</section>`;
}
async function makeQuarters() {
  const e = state.events[eventKey(comps[selected])];
  if (!e || actualFormat(e) !== 'quarters' || e.quarters.length || !completed(e.matches)) return;
  if (!resolveGroupTies(e)) return;
  if (threeGroups(e)) {
    e.tieOrder = shuffle(e.groups.flat());
    const [first, second, third] = rankedGroups(e);
    e.qualifyingLeaderIds = [first[0].pid, second[0].pid];
    e.quarters = [
      newMatch('quarter', third[0].pid, second[1].pid),
      newMatch('quarter', first[1].pid, third[1].pid)
    ];
    if (await save()) render();
    return;
  }
  const [a,b,c,d] = e.groups.map((_,i) => standings(e,i));
  if (![a,b,c,d].every(g => g?.length >= 2)) return;
  e.quarters = [newMatch('quarter',a[0].pid,b[1].pid),newMatch('quarter',c[0].pid,d[1].pid),
    newMatch('quarter',b[0].pid,a[1].pid),newMatch('quarter',d[0].pid,c[1].pid)];
  if (await save()) render();
}
async function makeSemis() {
  const e = state.events[eventKey(comps[selected])];
  if (!e || actualFormat(e) === 'none' || e.semis.length || !completed(e.matches)) return;
  if (threeGroups(e)) {
    if (e.quarters.length !== 2 || !completed(e.quarters)) return;
    const [first, second] = directLeaderIds(e);
    e.semis = [
      newMatch('semi', first, winner(e.quarters[0])),
      newMatch('semi', second, winner(e.quarters[1]))
    ];
  } else if (actualFormat(e) === 'quarters') {
    if (e.quarters.length !== 4 || !completed(e.quarters)) return;
    const [q1,q2,q3,q4] = e.quarters;
    e.semis = [newMatch('semi',winner(q1),winner(q2)),newMatch('semi',winner(q3),winner(q4))];
  } else {
    if (!resolveGroupTies(e)) return;
    const a = standings(e,0), b = standings(e,1);
    if (a.length < 2 || b.length < 2) return;
    e.semis = [newMatch('semi',a[0].pid,b[1].pid),newMatch('semi',b[0].pid,a[1].pid)];
  }
  if (await save()) render();
}
async function makeFinal() {
  const e = state.events[eventKey(comps[selected])];
  if (!e || actualFormat(e) === 'none' || e.final || e.semis.length !== 2 || !completed(e.semis)) return;
  e.final = newMatch('final',winner(e.semis[0]),winner(e.semis[1]));
  if (await save()) render();
}

function openTab(next) {
  if (tab === next) return;
  tab = next;
  render();
  if (next === 'convidados') void loadGuests();
}

const socialFee = 40;
const childFee = 19;
const guestFee = (kind, age) => kind === 'social' ? socialFee : kind === 'child' && Number.isInteger(age) && age >= 4 ? childFee : 0;
const validGuestAge = age => Number.isInteger(age) && age >= 0 && age <= 32767;
function matchGuestVersion(query, g) {
  query = query.eq('id', g.id).eq('kind', g.kind).eq('paid', g.paid);
  return g.age === null ? query.is('age', null) : query.eq('age', g.age);
}
let guestRows = null;
let guestLoadError = false;
let guestReadId = 0;
let guestBusy = false;

function guestTotals() {
  const athletes = state.players.filter(p => p.paid).length * registrationFee;
  if (guestRows === null) return '';
  const social = guestRows.reduce((sum, g) => sum + (g.paid ? guestFee(g.kind, g.age) : 0), 0);
  return `<span class="pill">Atletas: ${currency.format(athletes)}</span>
    <span class="pill">Confraternização: ${currency.format(social)}</span>
    <strong class="pill">Total confirmado: ${currency.format(athletes + social)}</strong>`;
}

function guestList() {
  if (guestLoadError) return '<p>Não foi possível atualizar os convidados. <button type="button" onclick="loadGuests()">Tentar novamente</button></p>';
  if (guestRows === null) return '<p class="muted">Carregando convidados…</p>';
  if (!guestRows.length) return '<p class="muted">Nenhum convidado cadastrado.</p>';
  return `<div class="scroll"><table><thead><tr><th scope="col">Nome</th><th scope="col">Participação</th><th scope="col">Pagamento</th><th scope="col">Ações</th></tr></thead><tbody>${guestRows.map(g => `
    <tr><td>${esc(g.name)}</td><td>${g.kind === 'child' ? `Criança · ${g.age} ${g.age === 1 ? 'ano' : 'anos'}` : 'Só confraternização'}</td>
    <td>${!guestFee(g.kind, g.age) ? 'Isento' : `<button type="button" class="${g.paid ? 'primary' : ''}" data-guest-id="${esc(g.id)}" onclick="toggleGuestPaid(this.dataset.guestId)">${g.paid ? '✓ Confirmado' : 'Confirmar Pix'} · ${currency.format(guestFee(g.kind, g.age))}</button>`}</td>
    <td><button type="button" data-guest-id="${esc(g.id)}" onclick="editGuest(this.dataset.guestId)">Editar</button>
    <button type="button" class="danger" data-guest-id="${esc(g.id)}" onclick="removeGuest(this.dataset.guestId)">Excluir</button></td></tr>`).join('')}</tbody></table></div>`;
}

function guestsPage() {
  return `<section class="card"><h2>Cadastrar convidado</h2>
    <p class="muted">Para quem vai só à confraternização. Convidados não entram no sorteio.</p>
    <form id="guest-form" onsubmit="registerGuest(event)">
      <label for="guest-name">Nome completo</label><input id="guest-name" name="guestName" required maxlength="90">
      <label for="guest-kind">Tipo de participação</label><select id="guest-kind" name="kind" onchange="toggleGuestFields(this.form)">
        <option value="social">Só confraternização (${currency.format(socialFee)})</option>
        <option value="child">Criança (até 3 anos: isenta; a partir de 4: ${currency.format(childFee)})</option>
      </select>
      <div id="guest-age-field" hidden><label for="guest-age">Idade em anos</label><input id="guest-age" name="age" type="number" min="0" step="1" oninput="toggleGuestFields(this.form)" disabled></div>
      <div id="guest-paid-field"><label style="display:flex;gap:8px;align-items:center"><input style="width:auto" type="checkbox" name="paid"> Pix confirmado</label></div>
      <p><button class="primary">Cadastrar convidado</button></p>
    </form></section>
    <section class="card"><h2>Convidados</h2>
      <div id="guest-totals">${guestLoadError ? '' : guestTotals()}</div><div id="guest-list">${guestList()}</div>
    </section>`;
}

function toggleGuestFields(form) {
  const child = form.elements.kind.value === 'child';
  document.getElementById('guest-age-field').hidden = !child;
  const fee = guestFee(form.elements.kind.value, form.elements.age.valueAsNumber);
  document.getElementById('guest-paid-field').hidden = !fee;
  form.elements.age.disabled = !child;
  form.elements.age.required = child;
  form.elements.paid.disabled = !fee;
  if (!fee) form.elements.paid.checked = false;
  if (!child) form.elements.age.value = '';
}

function refreshGuestView(previousRows, previousError) {
  if (tab !== 'convidados') return;
  const totals = document.getElementById('guest-totals');
  if (totals) totals.innerHTML = guestLoadError ? '' : guestTotals();
  const list = document.getElementById('guest-list');
  if (list && (previousRows !== guestRows || previousError !== guestLoadError)) list.innerHTML = guestList();
}

async function loadGuests(force = false) {
  if (panel.hidden || (!force && (tab !== 'convidados' || document.hidden || guestBusy))) return;
  const readId = ++guestReadId;
  const epoch = sessionEpoch;
  let result;
  try {
    result = await client.from('event_guests').select('id,name,kind,age,paid').order('created_at').order('id');
  } catch (_) {
    result = { error: true };
  }
  if (epoch !== sessionEpoch || readId !== guestReadId) return;
  const previous = guestRows, previousError = guestLoadError;
  guestLoadError = Boolean(result.error);
  if (!result.error && JSON.stringify(result.data) !== JSON.stringify(guestRows)) guestRows = result.data;
  refreshGuestView(previous, previousError);
}

async function changeGuests(operation) {
  if (guestBusy || panel.hidden) return false;
  const epoch = sessionEpoch;
  guestBusy = true;
  guestReadId += 1;
  document.querySelector('#guest-form button')?.setAttribute('disabled', '');
  try {
    let result;
    try { result = await operation(); } catch (_) { result = {error: true}; }
    if (epoch !== sessionEpoch) return false;
    const saved = !result.error && result.data?.length === 1;
    message(saved ? 'Alteração salva.' : 'Não foi possível confirmar a alteração. Confira a lista atualizada antes de tentar novamente.');
    await loadGuests(true);
    return saved && epoch === sessionEpoch;
  } finally {
    if (epoch === sessionEpoch) {
      guestBusy = false;
      document.querySelector('#guest-form button')?.removeAttribute('disabled');
    }
  }
}

async function registerGuest(event) {
  event.preventDefault();
  const form = event.target;
  const name = form.elements.guestName.value.trim();
  const kind = form.elements.kind.value;
  if (!name || name.length > 90) { message('Informe o nome do convidado.'); return; }
  if (kind !== 'child' && kind !== 'social') return;
  const child = kind === 'child';
  const age = child ? form.elements.age.valueAsNumber : null;
  if (child && !validGuestAge(age)) {
    message('Informe a idade da criança em anos completos.'); return;
  }
  const paid = Boolean(guestFee(kind, age) && form.elements.paid.checked);
  const saved = await changeGuests(() => client.from('event_guests').insert({name, kind, age, paid}).select('id'));
  if (saved && form.isConnected) { form.reset(); toggleGuestFields(form); }
}

async function toggleGuestPaid(id) {
  const g = guestRows?.find(row => row.id === id);
  if (!g || !guestFee(g.kind, g.age)) return;
  if (g.paid && !confirm('Desfazer a confirmação deste Pix?')) return;
  await changeGuests(() => matchGuestVersion(client.from('event_guests').update({paid: !g.paid}), g).select('id'));
}

async function editGuest(id) {
  if (guestBusy) return;
  const g = guestRows?.find(row => row.id === id);
  if (!g) return;
  const input = prompt('Nome do convidado:', g.name);
  if (input === null) return;
  const name = input.trim();
  if (!name || name.length > 90) { message('Informe um nome com até 90 caracteres.'); return; }
  const value = prompt('Para criança, informe a idade em anos completos. Para acompanhante adulto, deixe em branco.', g.age ?? '');
  if (value === null) return;
  const rawAge = value.trim();
  const kind = rawAge ? 'child' : 'social';
  const age = rawAge ? Number(rawAge) : null;
  if (kind === 'child' && (!/^\d+$/.test(rawAge) || !validGuestAge(age))) {
    message('Informe a idade da criança em anos completos.'); return;
  }
  if (g.paid && guestFee(g.kind, g.age) !== guestFee(kind, age)) {
    message('Desfaça a confirmação do Pix antes de alterar o valor deste convidado.'); return;
  }
  await changeGuests(() => matchGuestVersion(client.from('event_guests').update({name, kind, age}), g)
    .eq('name', g.name).select('id'));
}

async function removeGuest(id) {
  const g = guestRows?.find(row => row.id === id);
  if (!g || guestBusy || !confirm('Excluir este convidado?')) return;
  await changeGuests(() => client.from('event_guests').delete().eq('id', id).eq('paid', g.paid).select('id'));
}


const login = document.querySelector('#login');
const loginForm = document.querySelector('#login-form');
const panel = document.querySelector('#panel');
const workspace = document.querySelector('#workspace');
const notice = document.querySelector('#notice');
const config = window.confraConfig;
const configured = config.url && config.publishableKey && window.supabase;
const client = configured ? window.supabase.createClient(config.url, config.publishableKey) : null;
let revision = null;
let busy = false;
let sessionEpoch = 0;

function message(text) {
  notice.textContent = text;
}

function clearPanel() {
  sessionEpoch += 1;
  revision = null;
  guestReadId += 1;
  guestRows = null;
  guestLoadError = false;
  guestBusy = false;
  state = {players: [], events: {}};
  tab = 'inscricao';
  selected = 0;
  panel.hidden = true;
  document.querySelector('#content').replaceChildren();
  login.hidden = false;
}

async function sync(force = false, epoch = sessionEpoch) {
  if (!force && (busy || panel.hidden || document.hidden)) return;
  const startingRevision = revision;
  const {data, error} = await client.from('event_state')
    .select('payload,revision').eq('id', 1).maybeSingle();
  if (epoch !== sessionEpoch || (!force && (busy || revision !== startingRevision))) return;
  if (error) {
    message('Falha ao sincronizar. Verifique a conexão e tente novamente.');
    return;
  }
  if (!data) {
    clearPanel();
    await client.auth.signOut({scope: 'local'});
    message('Este login precisa de autorização da organização.');
    return;
  }
  if (!force && (data.revision === revision || workspace.contains(document.activeElement) &&
      document.activeElement.matches('input, select, textarea'))) return;
  state = data.payload;
  revision = data.revision;
  login.hidden = true;
  panel.hidden = false;
  if (tab === 'convidados' && document.getElementById('guest-form')) refreshGuestView(guestRows, guestLoadError);
  else render();
}

async function save(next = state) {
  const epoch = sessionEpoch;
  busy = true;
  workspace.disabled = true;
  try {
    const {data, error} = await client.rpc('save_event_state', {
      expected_revision: revision,
      new_payload: next
    });
    if (epoch !== sessionEpoch) return false;
    if (error || data === null) {
      message(error
        ? 'Não foi possível confirmar a gravação. Confira a lista sincronizada antes de tentar novamente.'
        : 'Outro administrador atualizou os dados. A lista foi recarregada. Revise e tente novamente.');
      await sync(true, epoch);
      return false;
    }
    state = next;
    revision = data;
    message('Alteração salva.');
    return true;
  } catch {
    if (epoch === sessionEpoch) message('Falha de conexão. Confira os dados antes de tentar novamente.');
    return false;
  } finally {
    busy = false;
    workspace.disabled = false;
  }
}

function loginIdentifier(value) {
  const identifier = value.trim();
  if (identifier.includes('@')) return {email: identifier};
  if (!/^\+?[0-9\s().-]+$/.test(identifier)) return null;

  const digits = identifier.replace(/\D/g, '');
  const phone = /^\d{2}9\d{8}$/.test(digits) && !identifier.startsWith('+')
    ? '55' + digits
    : digits;
  if (!/^55\d{2}9\d{8}$/.test(phone)) return null;

  return {email: 'celular-' + phone + '@acesso.confrarachao.invalid'};
}

if (client) {
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const identifier = loginIdentifier(document.querySelector('#login-identifier').value);
    if (!identifier) {
      message('Informe seu e-mail ou um número de celular com DDD.');
      return;
    }
    const button = loginForm.querySelector('button');
    button.disabled = true;
    message('Entrando…');
    try {
      const {error} = await client.auth.signInWithPassword({
        ...identifier,
        password: document.querySelector('#password').value
      });
      loginForm.reset();
      if (error) {
        message('Não foi possível entrar. Confira o e-mail ou celular e a senha e tente novamente.');
        return;
      }
      message('');
      await sync(true);
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector('#logout').addEventListener('click', async () => {
    clearPanel();
    const {error} = await client.auth.signOut({scope: 'local'});
    message(error ? 'Não foi possível encerrar a sessão. Tente novamente.' : '');
  });

  client.auth.getSession().then(({data}) => {
    if (data.session && sessionEpoch === 0) void sync(true);
  });

  function refreshPanel() {
    void sync();
    void loadGuests();
  }
  window.setInterval(refreshPanel, 5000);
  document.addEventListener('visibilitychange', refreshPanel);
} else {
  loginForm.querySelector('button').disabled = true;
  message('A conexão com o banco de dados ainda precisa ser configurada.');
}
