// Joga centenas de mãos de poker completas com um robô aleatório (muito all-in): procura travamento,
// ficha criada/perdida dentro da mão e erro de JS. MAOS=500 (padrão 300).
const { preparar, lancar } = require('./lib');
const MAOS = Number(process.env.MAOS) || 300;
(async()=>{
  const app=await lancar(preparar('poker'));
  const win=await app.firstWindow(); const erros=[]; win.on('pageerror',e=>erros.push(e.message));
  await win.waitForSelector('.menu-ini'); await win.click('text=Novo jogo'); await win.click('text=Começar');
  await win.waitForFunction(()=>!document.querySelector('.menu-ini')&&window.RPG.getCamp&&window.RPG.getCamp(),null,{timeout:15000});
  await win.emulateMedia({reducedMotion:'reduce'});
  const out=await win.evaluate((MAOSJS)=>new Promise(resolve=>{
    const st={maos:0,aberturas:0,travou:[],cons:[],todosAllin:0,empates:0,porFase:{},ganhoMax:0};
    const abrir=()=>{ st.aberturas++; RPG.poker.abrir({titulo:'t',nomes:['Ana','Bia','Caio'],bb:10,buyIns:[200],saldo:()=>1e9,tirar:()=>{},devolver:()=>{},aoMao:()=>{st.maos++;},aoFechar:()=>{}}); };
    abrir();
    let S=null,maoAtual=-1,ultimoProg=Date.now(),ultimoLog='',inicio=Date.now();
    const clica=(b)=>b.click();
    const t=setInterval(()=>{
      const d=RPG.poker._dbg&&RPG.poker._dbg();
      const btnS=[...document.querySelectorAll('.pk-modal button, .cassino-modal button, .modal button')].find(b=>/Sentar à mesa/.test(b.textContent));
      if(btnS&&!(d&&d.J.length)){clica(btnS);return;}
      if(!d||!d.J.length)return;
      st.porFase[d.fase]=(st.porFase[d.fase]||0)+1;
      const sig=d.fase+d.J.map(j=>j.stack+':'+j.tot).join(',')+st.maos; if(sig!==ultimoLog){ultimoLog=sig;ultimoProg=Date.now();}
      if(Date.now()-ultimoProg>4000){st.travou.push(JSON.stringify(d));clearInterval(t);return resolve(st);}
      // conservacao de fichas dentro da mao
      if(st.maos!==maoAtual){maoAtual=st.maos;S=null;}
      const soma=d.J.reduce((a,j)=>a+j.stack+(d.fase==='fim'?0:j.tot),0);
      if(d.fase==='Pré-flop'&&S===null)S=soma;
      if(S!==null&&d.fase!=='fim'&&soma!==S&&d.fase!=='Pré-flop'){st.cons.push('durante '+d.fase+' S='+S+' soma='+soma);S=soma;}
      if(S!==null&&d.fase==='fim'&&soma!==S){st.cons.push('no fim S='+S+' soma='+soma+' '+d.msgFim);S=soma;}
      const bt=[...document.querySelectorAll('.pk-acoes button')];
      if(bt.length){
        const prox=bt.find(b=>/Próxima mão/.test(b.textContent)); if(prox){ if(st.maos>=MAOSJS){clearInterval(t);return resolve(st);} clica(prox);return; }
        const bust=bt.find(b=>/sem fichas/.test(b.textContent)); if(bust){ clica(bust); document.querySelectorAll('.modal-fundo').forEach(m=>m.remove()); maoAtual=-1; abrir(); return; }
        const r=Math.random(); const fold=bt.find(b=>/Desistir/.test(b.textContent)), call=bt.find(b=>/Pagar|Passar/.test(b.textContent)), allin=bt.filter(b=>/all-in/.test(b.textContent)&&!/Pagar/.test(b.textContent)), raise=bt.filter(b=>/Aumentar|pote|Pote/.test(b.textContent));
        let esc=call;
        if(r<0.14&&fold)esc=fold; else if(r<0.34&&allin.length)esc=allin[0]; else if(r<0.6&&raise.length)esc=raise[Math.floor(Math.random()*raise.length)];
        clica(esc);
      }
      if(Date.now()-inicio>170000){clearInterval(t);resolve(st);}
    },4);
  }),MAOS);
  console.log(JSON.stringify({maos:out.maos,aberturas:out.aberturas,travou:out.travou.length?out.travou[0]:null,conservacao:out.cons.slice(0,5),nConservacao:out.cons.length,erros:erros.slice(0,3)},null,1));
  await app.close();
  const falhou=out.travou.length||out.cons.length||erros.length||out.maos<MAOS;
  console.log(falhou?'FAIL poker':'PASS poker: '+out.maos+' maos sem travar, sem ficha criada ou perdida, sem erro de JS');
  process.exit(falhou?1:0);
})().catch(e=>{console.error('ERRO',e);process.exit(1)});
