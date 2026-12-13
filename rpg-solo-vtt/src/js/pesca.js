// Pescaria em 1ª pessoa (aberta pela atividade "Pescar" do Acampamento).
// RPG.pesca.abrir({ ficha, terreno, mod, aoDados, aoFim({comida, peixes}) }) · álbum em camp.pesca
(function () {
const RPG = (window.RPG = window.RPG || {});
const h = (t, p, ...k) => RPG.h(t, p, ...k);
const PEIXES=[
 ['Lambari',['rio','lago'],'','minhoca',.6,.1,.3,'#c9d6c4',6],
 ['Traíra',['lago','rio'],'','carne',1.2,.8,3,'#8a7a45',11],
 ['Dourado',['rio'],'dia','carne',1.7,3,9,'#e8b33c',15],
 ['Carpa',['lago'],'dia','minhoca',1,1,6,'#d9823f',10],
 ['Bagre',['rio','lago'],'noite','minhoca',1.1,1,5,'#6f7f8a',11],
 ['Robalo',['praia'],'','inseto',1.4,1,7,'#a9b8bd',13],
 ['Sardinha',['praia'],'dia','inseto',.6,.1,.4,'#b6cfe0',6],
 ['Enguia-lume',['lago','praia'],'noite','inseto',1.9,1,4,'#7ff0c4',17]
];

// Faixa de cada espécie: 0 = raso (perto), 1 = meio, 2 = fundo (longe)
const FAIXA={'Lambari':0,'Sardinha':0,'Traíra':0,'Bagre':1,'Robalo':2,'Carpa':2,'Dourado':2,'Enguia-lume':2};
const ALTURA=[[370,425],[315,360],[245,295]];
// Arte própria (opcional): src/img/peixes/<nome-sem-acento>.webp. Sem o arquivo, o peixe é desenhado.
const ARTES={};
const arquivo=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function arte(n){
  let a=ARTES[n];
  if(!a){ a=ARTES[n]=new Image(); a.onerror=()=>a.falhou=true; a.src=`img/peixes/${arquivo(n)}.webp`; }
  return a.complete&&!a.falhou&&a.width?a:null;
}
const CACHE={};
function imagem(src){ const a=CACHE[src]||(CACHE[src]=Object.assign(new Image(),{src})); return a.complete&&a.width?a:null; }
function normalizar(x){
  const album={};
  for(const [nome,r] of Object.entries((x&&x.album)||{})) if(r) album[nome]={qtd:Math.max(0,parseInt(r.qtd,10)||0),maior:Math.max(0,Number(r.maior)||0)};
  return {album};
}
const aguaDe=n=>/rio/i.test(n)?'rio':/praia|oceano|costa|ilha|cais|(^|\s)mar($|\s)/i.test(n)?'praia':'lago';

function abrir({ficha,terreno,mod=0,diversao,somente,aoDados,aoFim}){
  if(document.querySelector('.pesca')) return;
  const camp=RPG.getCamp(), album=somente?{}:(camp.pesca=normalizar(camp.pesca)).album;
  const catalogo=RPG.fauna.lista().filter(x=>!somente||x.id===somente), R=RPG.fauna.RARIDADES;
  const estacao=(RPG.mapaExtra&&RPG.mapaExtra.estacaoDe(camp))||'';
  // [nome, águas, hora, iscas, força, pesoMin, pesoMax, cor, dificuldade, sorteio, faixa, criatura]
  const PEIXES=catalogo.map(x=>{ const r=R[x.raridade]||R.comum; return [x.nome,x.aguas,x.hora,x.iscas,Math.max(.5,Math.min(2,x.forca||1)),x.pesoMin,Math.max(x.pesoMin,x.pesoMax),x.cor,r[2],r[1],x.faixa,x]; });
  const disponivel=p=>somente||(p[1].includes(agua)&&(!p[2]||p[2]===hora)&&(!estacao||!p[11].estacoes.length||p[11].estacoes.includes(estacao)));
  const agua=/p[âa]ntano/i.test(terreno)?'pantano':aguaDe(String(terreno||'')), min=camp.relogio?camp.relogio.min:720, noite=min<360||min>=1080, hora=noite?'noite':'dia';
  const valor=RPG.blocos.valorPericia(ficha,'Pescaria')||RPG.blocos.valorPericia(ficha,'Percepção');
  const pericia=Math.max(0,Math.min(5,(parseInt(String(valor||'').replace(/[^-0-9]/g,''),10)||0)+mod+1));
  const meiaZona=()=>11+pericia*2.4;
  const calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const retrato=new Image(); if(ficha.imagem) retrato.src=ficha.imagem;
  let fase='parado', t0=0, antes=0, espera=0, peixe=null, peso=0, tensao=50, avanco=0, segurando=false;
  let carga=0, miraX=470, soltou=0, pegoEm=null; const cesta=[];
  let restam=3, comida=0, alvoPeixe=null, recusa=false, quadroId=0; const pegos=[];
  const mira={x:470,y:320};

  const cena=h('canvas',{width:960,height:540,tabindex:0,class:'pesca-cena','aria-label':'Água vista de frente'});
  const c=cena.getContext('2d');
  const aviso=h('p',{class:'pesca-msg',role:'status'},'Segure o clique na água para lançar: quanto mais tempo, mais longe.');
  const conta=h('b',{});
  const isca=h('select',{class:'sel'},...['minhoca','inseto','carne'].map(v=>h('option',{value:v},v[0].toUpperCase()+v.slice(1))));
  const dados=h('button',{type:'button',class:'btn pequeno',onClick:()=>{ if(restam<3) return; fechar(); aoDados(); }},'Resolver nos dados');
  const lista=h('ul',{class:'pesca-album',hidden:true});
  const fundo=h('div',{class:'pesca',role:'dialog','aria-label':'Pescaria'},h('div',{class:'pesca-caixa'},
    h('div',{class:'pesca-barra'},h('label',{},'Isca ',isca),conta,dados,
      h('button',{type:'button',class:'btn pequeno',onClick:()=>{ desenharAlbum(); lista.hidden=!lista.hidden; }},'Álbum'),
      h('button',{type:'button',class:'btn pequeno',onClick:()=>sair()},'Encerrar')),
    cena,aviso,lista));

  const escolha=h('div',{class:'pesca-escolha'},
    h('button',{type:'button',class:'btn pequeno principal',onClick:()=>decidir(true)},'🧺 Guardar'),
    h('button',{type:'button',class:'btn pequeno',onClick:()=>decidir(false)},'🌊 Libertar'));
  escolha.style.display='none'; cena.after(escolha);
  const msg=t=>aviso.textContent=t;
  const mostrar=()=>{ conta.textContent='Lançamentos: '+restam; dados.disabled=restam<3; isca.disabled=fase!=='parado'; escolha.style.display=fase==='decidir'?'':'none'; };
  function desenharAlbum(){
    lista.replaceChildren(...PEIXES.map(p=>{ const r=album[p[0]]; return h('li',{},r?`${p[0]}: ${r.qtd}×, maior ${r.maior.toLocaleString('pt-BR')} kg`:'???'); }));
  }
  function novaSombra(faixa){
    let l=PEIXES.filter(disponivel);
    if(!l.length) return null;
    const naFaixa=l.filter(p=>p[10]===faixa); if(naFaixa.length) l=naFaixa;
    let r=Math.random()*l.reduce((s,p)=>s+p[9],0);
    const p=l.find(x=>(r-=x[9])<0)||l[0], [y0,y1]=ALTURA[p[10]]||ALTURA[1];
    return {p,peso:+(p[5]+Math.random()*(p[6]-p[5])).toFixed(1),x:160+Math.random()*640,y:y0+Math.random()*(y1-y0),v:(Math.random()<.5?-1:1)*(15+Math.random()*25)};
  }
  const sombras=[novaSombra(0),novaSombra(1),novaSombra(2),novaSombra(),novaSombra()].filter(Boolean);
  const tamanho=p=>(12+p.peso*3)*(.6+(p.y-220)/350);

  function terminar(texto){
    fase='parado'; segurando=false; alvoPeixe=null;
    msg(texto+(restam?' Segure o clique para lançar de novo.':' Acabaram os lançamentos: clique em Encerrar.')); mostrar();
  }
  function capturar(){
    const n=peixe[0], r=album[n]||(album[n]={qtd:0,maior:0});
    pegoEm={n,peso,recorde:r.qtd&&peso>r.maior}; r.qtd++; r.maior=Math.max(r.maior,peso);
    sombras.splice(sombras.indexOf(alvoPeixe),1,novaSombra(peixe[10]));
    fase='decidir'; segurando=false; alvoPeixe=null; t0=performance.now();
    msg(`Você pegou: ${n}, ${peso.toLocaleString('pt-BR')} kg.${pegoEm.recorde?' Novo recorde!':''} Guardar ou libertar?`); mostrar();
  }
  function guardar(){
    cesta.push(pegoEm); comida=Math.min(3,comida+(pegoEm.peso>=3?2:1)); pegos.push(`${pegoEm.n} (${pegoEm.peso.toLocaleString('pt-BR')} kg)`);
  }
  function decidir(fica){
    if(fase!=='decidir') return;
    if(fica) guardar();
    fase=fica?'guardando':'soltando'; soltou=performance.now(); msg(fica?'Guardando na cesta…':'De volta para a água.'); mostrar(); cena.focus();
  }
  function carregar(x){ if(fase!=='parado'||!restam) return; miraX=x; carga=0; fase='carregando'; t0=performance.now(); msg('Segure para lançar mais longe e solte.'); mostrar(); }
  function arremessar(){ if(fase==='carregando') lancar(miraX,430-carga*190); }
  function lancar(x,y){
    if(!restam) return;
    mira.x=Math.max(130,Math.min(820,x)); mira.y=Math.max(240,Math.min(430,y));
    const perto=sombras.map(p=>[Math.hypot(p.x-mira.x,(p.y-mira.y)*1.8),p]).sort((a,b)=>a[0]-b[0])[0];
    alvoPeixe=perto[0]<100?perto[1]:null; peixe=null;
    const gosta=alvoPeixe&&alvoPeixe.p[3].includes(isca.value);
    recusa=alvoPeixe&&!gosta&&Math.random()<.3;
    espera=!alvoPeixe?5000:(gosta?1500:3000)+Math.random()*2000;
    restam--; fase='esperando'; t0=performance.now(); msg('Linha na água. Espere a boia afundar.'); mostrar();
  }
  function apertar(){
    if(fase==='esperando'){ if(performance.now()-t0>900) terminar('Você puxou cedo demais.'); }
    else if(fase==='fisgada'){ fase='brigando'; tensao=50; avanco=20; segurando=true; t0=performance.now(); msg('Segure e solte para manter a tensão na faixa verde.'); }
    else if(fase==='brigando') segurando=true;
  }
  function atualizar(agora,dt){
    if(fase==='carregando') carga=Math.min(1,(agora-t0)/1500);
    if((fase==='guardando'||fase==='soltando')&&agora-soltou>800) terminar(fase==='guardando'?'Peixe guardado na cesta.':'Peixe libertado.');
    for(const p of sombras){
      if(p===alvoPeixe&&fase==='esperando'){ const k=Math.min(1,dt*1.2); p.v=mira.x>p.x?20:-20; p.x+=(mira.x-p.x)*k; p.y+=(mira.y+25-p.y)*k; }
      else { p.x+=p.v*dt; if(p.x<140||p.x>820){ p.v=-p.v; p.x=Math.max(140,Math.min(820,p.x)); } }
    }
    if(fase==='esperando'&&agora-t0>espera){
      if(!alvoPeixe) terminar('Não havia peixe por perto.');
      else if(recusa) terminar('O peixe não se interessou pela isca.');
      else { peixe=alvoPeixe.p; peso=alvoPeixe.peso; fase='fisgada'; t0=agora; msg('A boia afundou! Clique agora!'); }
    } else if(fase==='fisgada'&&agora-t0>900+pericia*100) terminar('Demorou demais: o peixe levou a isca.');
    else if(fase==='brigando'){
      const f=peixe[4], arranco=Math.sin((agora-t0)/430)*Math.sin((agora-t0)/170)*28*f;
      tensao+=((segurando?34:-30)+arranco)*dt;
      avanco=Math.max(0,Math.min(100,avanco+(Math.abs(tensao-50)<=meiaZona()?17/Math.sqrt(f):-7)*dt));
      if(tensao>=100) terminar('A linha arrebentou.');
      else if(tensao<=0) terminar('A linha afrouxou e o peixe se soltou.');
      else if(avanco<=0) terminar('O peixe fugiu.');
      else if(avanco>=100) capturar();
    }
  }
function elipse(x,y,rx,ry,cor){ c.fillStyle=cor; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,7); c.fill(); }
function desenharPeixe(x,y,tam,cor,dir){
  c.save(); c.translate(x,y); c.scale(dir,1);
  elipse(0,0,tam,tam*.42,cor);
  c.beginPath(); c.moveTo(-tam*.8,0); c.lineTo(-tam*1.6,-tam*.5); c.lineTo(-tam*1.6,tam*.5); c.fill();
  elipse(tam*.55,-tam*.1,tam*.08,tam*.08,'#10262b'); c.restore();
}


function desenhar(agora){
  const s=calmo?0:agora/1000, H=200;
  let g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,noite?'#0b1430':'#79b7c9'); g.addColorStop(1,noite?'#27425a':'#f2d9a0');
  c.fillStyle=g; c.fillRect(0,0,960,H);
  elipse(730,70,30,30,noite?'#e8ecd8':'#ffe28a');
  if(noite) for(let i=0;i<40;i++){ c.fillStyle='#fff8'; c.fillRect(i*137%960,i*61%150,2,2); }
  const cores={rio:['#4d918c','#123640'],lago:['#4a7c86','#102638'],praia:['#3aa0b0','#0d3858'],pantano:['#5d7a52','#1c2a1a']}[agua];
  g=c.createLinearGradient(0,H,0,540);
  g.addColorStop(0,noite?'#1d3a4c':cores[0]); g.addColorStop(1,noite?'#050d16':cores[1]);
  c.fillStyle=g; c.fillRect(0,H,960,340);
  // margem oposta e reflexo (no mar fica só o horizonte)
  if(agua!=='praia'){
    for(const [dir,cor] of [[-1,noite?'#12282c':'#3f6b52'],[.6,'#08202666']]){
      c.fillStyle=cor; c.beginPath(); c.moveTo(0,H);
      for(let x=0;x<=960;x+=24) c.lineTo(x,H+dir*(18+Math.abs(Math.sin(x/(agua==='rio'?67:103)))*42+(x/24%2)*9));
      c.lineTo(960,H); c.fill();
    }
  }
  // o reflexo do sol ou da lua
  c.fillStyle=noite?'#e8ecd855':'#ffe28a66';
  for(let i=0;i<14;i++){ const y=H+8+i*i*1.4, l=14+i*5+Math.sin(s*3+i)*8; c.fillRect(730-l/2,y,l,2+i/5); }
  // ondulações em perspectiva
  c.strokeStyle='#ffffff2c';
  for(let i=1;i<18;i++){
    const y=H+i*i*1.1, t=10+i*4; c.lineWidth=.5+i/7;
    for(let k=0;k<5;k++){
      const x=((k*233+i*97+s*(agua==='rio'?i*7:i*1.5))%1100)-60;
      c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+t/2,y-2-Math.sin(s*2+i+k)*2,x+t,y); c.stroke();
    }
  }
  // sombras nadando: o tamanho denuncia o peso
  for(const p of sombras) if(p!==alvoPeixe||fase==='esperando') desenharPeixe(p.x,p.y,tamanho(p),'#03101766',p.v>0?1:-1);
  const t=agora-t0, lancada=['esperando','fisgada','brigando'].includes(fase);
  const lancando=fase==='esperando'&&t<900&&!calmo;
  // ponta da vara: descansa, vai para trás e chicoteia no lançamento, curva na briga
  let px=560, py=230+Math.sin(s*1.5)*3;
  if(lancando){
    const k=t/900;
    if(k<.35){ px+=280*(k/.35); py-=120*(k/.35); }
    else { const v=Math.min(1,(k-.35)/.25); px=840-330*v; py=110+140*v; }
  }
  let bx=mira.x, by=mira.y+Math.sin(s*3)*2;
  if(fase==='brigando'){
    bx=mira.x+(480-mira.x)*avanco/100+Math.sin(s*5)*(130-avanco); by=mira.y+(450-mira.y)*avanco/100;
    px=560+(bx-480)*.45; py=230+tensao*.9;
  }
  // vara, cabo e molinete
  const base={x:700,y:580}, curva=fase==='brigando'?tensao*1.5:20;
  c.lineCap='round';
  c.strokeStyle='#3b2a1a'; c.lineWidth=9; c.beginPath(); c.moveTo(base.x,base.y); c.quadraticCurveTo((base.x+px)/2+30,(base.y+py)/2-curva,px,py); c.stroke();
  c.strokeStyle='#b98b55'; c.lineWidth=24; c.beginPath(); c.moveTo(base.x,base.y); c.lineTo(668,500); c.stroke();
  elipse(700,498,24,24,'#35605f'); elipse(700,498,15,15,'#e2b453');
  const giro=(fase==='brigando'&&segurando)?agora/60:(lancando?agora/30:0);
  c.strokeStyle='#eef0dc'; c.lineWidth=5; c.beginPath(); c.moveTo(700,498); c.lineTo(700+Math.cos(giro)*28,498+Math.sin(giro)*28); c.stroke();
  c.lineCap='butt';
  if(lancada){
    let voando=false;
    if(lancando){
      const k=Math.max(0,(t/900-.45)/.55); voando=true;
      bx=px+(mira.x-px)*k; by=py+(mira.y-py)*k-Math.sin(k*Math.PI)*120;
    }
    if(fase==='fisgada') by=mira.y+12;
    const esc=fase==='brigando'?.8+avanco/90:1;
    c.strokeStyle='#eef0dccc'; c.lineWidth=1.4; c.beginPath(); c.moveTo(px,py); c.quadraticCurveTo((px+bx)/2,(py+by)/2+(fase==='esperando'?45:0),bx,by); c.stroke();
    if(!voando){
      c.strokeStyle='#ffffff80'; c.lineWidth=2;
      for(let i=0;i<3;i++){ const r=(s*(fase==='esperando'?18:60)+i*22)%66; c.beginPath(); c.ellipse(bx,by+5,(10+r)*esc,(3+r/4)*esc,0,0,7); c.stroke(); }
    }
    if(peixe&&(fase==='fisgada'||fase==='brigando')) desenharPeixe(bx+Math.sin(s*4)*20,by+34*esc,(14+peso*3)*esc,'#04101599',Math.cos(s*4)>0?1:-1);
    if(fase!=='brigando'){
      if(fase!=='fisgada') elipse(bx,by-6,7,7,'#eef0dc');
      elipse(bx,by,8,fase==='fisgada'?4:8,'#e0563b');
    } else for(let i=0;i<9;i++) elipse(bx+Math.sin(i*2+s*9)*30*esc,by-Math.abs(Math.cos(i+s*11))*26*esc,3,3,'#eef0dcaa');
    if(fase==='fisgada'){ c.fillStyle='#ffe28a'; c.font='bold 60px Georgia'; c.fillText('!',bx-8,by-35); }
  }
  // juncos em primeiro plano
  if(agua!=='praia'){
    c.strokeStyle=noite?'#1c3a26':'#5d8a45'; c.lineWidth=5;
    for(let i=0;i<16;i++){
      const x=i<10?i*15:820+i*9, a=Math.sin(s*1.3+i)*8, y=440+(i*37%70);
      c.beginPath(); c.moveTo(x,540); c.quadraticCurveTo(x,y+40,x+a,y); c.stroke();
    }
  }
  // quem está pescando
  const nome=ficha.nome||'Personagem', x0=18;
  if(retrato.complete&&retrato.width){
    const i=retrato, k=Math.max(96/i.width,134/i.height), sw=96/k, sh=134/k;
    c.drawImage(i,(i.width-sw)/2,(i.height-sh)/2,sw,sh,x0,360,96,134);
    c.strokeStyle='#e2b453'; c.lineWidth=4; c.strokeRect(x0,360,96,134);
  }
  c.font='bold 20px Georgia';
  c.fillStyle='#10262bdd'; c.fillRect(x0,500,c.measureText(nome).width+24,32);
  c.fillStyle='#eef0dc'; c.fillText(nome,x0+12,523);
  if(fase==='brigando'){
    const h=300, y0=110, z=meiaZona();
    c.fillStyle='#10262bdd'; c.fillRect(850,y0-16,92,h+66);
    c.fillStyle='#e0563b'; c.fillRect(866,y0,26,h);
    c.fillStyle='#8fbf6a'; c.fillRect(866,y0+h*(50-z)/100,26,h*z*.02);
    c.fillStyle='#eef0dc'; c.fillRect(858,y0+h*(1-tensao/100)-3,42,6);
    c.fillStyle='#35605f'; c.fillRect(910,y0,16,h);
    c.fillStyle='#e2b453'; c.fillRect(910,y0+h*(1-avanco/100),16,h*avanco/100);
    c.fillStyle='#eef0dc'; c.font='15px Georgia'; c.textAlign='center';
    c.fillText('tensão',879,y0+h+26); c.fillText('puxada',918,y0+h+44); c.textAlign='left';
  }
  // onde a linha vai cair e a força do arremesso
  if(fase==='carregando'){
    const y=430-carga*190;
    c.strokeStyle='#ffe28a'; c.lineWidth=3; c.beginPath(); c.ellipse(miraX,y,30-carga*14,10-carga*4,0,0,7); c.stroke();
    c.fillStyle='#10262bdd'; c.fillRect(330,500,300,22);
    c.fillStyle='#e2b453'; c.fillRect(334,504,292*carga,14);
  }
  desenharCesta(agora);
  if(fase==='decidir') desenharCard(480,160,1);
  if(fase==='guardando'||fase==='soltando'){
    const k=Math.min(1,(agora-soltou)/800);
    if(fase==='guardando') desenharCard(480+(875-480)*k,160+(470-160)*k-Math.sin(k*Math.PI)*90,1-.88*k);
    else {
      desenharFigura(pegoEm.n,480+k*40,160+k*k*220,70*(1-k*.5),1);
      c.strokeStyle='#ffffff90'; c.lineWidth=2;
      if(k>.7){ c.beginPath(); c.ellipse(520,385,(k-.7)*260,(k-.7)*70,0,0,7); c.stroke(); }
    }
  }
  }
  function desenharFigura(n,x,y,tam,dir){
    const p=PEIXES.find(q=>q[0]===n), x0=p[11], img=x0.arte?imagem(x0.arte):arte(n);
    if(x0.efeito==='brilho'){ c.save(); c.globalAlpha=.3; c.shadowColor=x0.cor; c.shadowBlur=40; elipse(x,y,tam*1.3,tam*.8,x0.cor); c.restore(); }
    if(x0.efeito==='bolhas'){ const t=performance.now()/600; for(let i=0;i<7;i++) elipse(x+Math.sin(i*2.3)*tam*1.4,y+tam-((t+i*.4)%2)*tam,3+i%3,3+i%3,x0.cor+'aa'); }
    if(!img) return desenharPeixe(x,y,tam,p[7],dir);
    const w=tam*3, a=Math.min(tam*1.8,w*img.height/img.width), l=a*img.width/img.height;
    c.drawImage(img,x-l/2,y-a/2,l,a);
  }
  function desenharCard(x,y,esc){
    c.save(); c.translate(x,y); c.scale(esc,esc);
    c.fillStyle='#193a3f'; c.fillRect(-180,-100,360,200);
    c.strokeStyle='#e2b453'; c.lineWidth=4; c.strokeRect(-180,-100,360,200);
    desenharFigura(pegoEm.n,10,-25,70,1);
    c.fillStyle='#eef0dc'; c.textAlign='center'; c.font='bold 30px Georgia'; c.fillText(pegoEm.n,0,55);
    c.font='20px Georgia'; c.fillText(pegoEm.peso.toLocaleString('pt-BR')+' kg'+(pegoEm.recorde?' · recorde!':''),0,85);
    c.restore();
  }
  function desenharCesta(agora){
    const x=875, y=480, pulo=fase==='parado'&&cesta.length&&agora-soltou<1100?-6*Math.sin((agora-soltou-800)/300*Math.PI):0;
    c.save(); c.translate(x,y+pulo);
    c.strokeStyle='#8a5f34'; c.lineWidth=7; c.beginPath(); c.arc(0,-8,42,Math.PI,0); c.stroke();
    c.fillStyle='#a9743f'; c.beginPath(); c.moveTo(-52,-10); c.lineTo(52,-10); c.lineTo(38,48); c.lineTo(-38,48); c.fill();
    c.strokeStyle='#6b4522'; c.lineWidth=3;
    for(let i=-30;i<=30;i+=15){ c.beginPath(); c.moveTo(i*1.4,-10); c.lineTo(i,48); c.stroke(); }
    for(const yy of [8,27]){ c.beginPath(); c.moveTo(-47,yy); c.lineTo(47,yy); c.stroke(); }
    c.fillStyle='#10262b'; c.fillRect(-22,6,44,28);
    c.fillStyle='#eef0dc'; c.textAlign='center'; c.font='bold 20px Georgia'; c.fillText(cesta.length,0,27);
    c.restore();
  }
  function quadro(agora){
    if(!fundo.isConnected) return limpar();
    const dt=Math.min(.05,(agora-antes)/1000||0); antes=agora;
    atualizar(agora,dt); desenhar(agora); quadroId=requestAnimationFrame(quadro);
  }
  const soltar=()=>{ segurando=false; arremessar(); };
  const cancelar=()=>{ segurando=false; if(fase==='carregando'){ fase='parado'; msg('Lançamento cancelado.'); mostrar(); } };
  function tecla(e){
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); if(e.type==='keydown') sair(); return; }
    if(e.code!=='Space'||/SELECT|BUTTON/.test(e.target.tagName)) return;
    e.preventDefault(); e.stopPropagation();
    if(e.type==='keyup') return soltar();
    if(e.repeat) return;
    if(fase==='parado') carregar(miraX); else apertar();
  }
  const eventos=[['keydown',tecla],['keyup',tecla],['pointerup',soltar],['pointercancel',cancelar],['blur',cancelar]];
  function limpar(){ cancelAnimationFrame(quadroId); eventos.forEach(([n,f])=>removeEventListener(n,f,true)); }
  function fechar(){ limpar(); fundo.remove(); }
  function sair(){ if(fase==='decidir') guardar(); fechar(); if(restam<3) aoFim({comida,peixes:pegos}); }

  const ponto=e=>{ const r=cena.getBoundingClientRect(); return {x:Math.max(130,Math.min(820,(e.clientX-r.left)*960/r.width)),y:(e.clientY-r.top)*540/r.height}; };
  cena.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(fase!=='parado') return apertar();
    const p=ponto(e); if(p.y>210) carregar(p.x);
  });
  cena.addEventListener('pointermove',e=>{ if(fase==='parado'||fase==='carregando') miraX=ponto(e).x; });
  eventos.forEach(([n,f])=>addEventListener(n,f,true));
  if(diversao) dados.style.display='none';
  document.body.append(fundo); cena.focus(); mostrar(); quadroId=requestAnimationFrame(quadro);
}
RPG.pesca = { abrir, normalizar, PEIXES };
})();
