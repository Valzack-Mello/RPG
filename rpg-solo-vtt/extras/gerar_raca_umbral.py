# Gera extras/wiki-raca-umbral.json (raça Umbral, a raça das sombras e do clone, IA3). Rode:  python extras/gerar_raca_umbral.py
import json, os
# ---------------- ids fixos (reimportar nunca duplica) ----------------
RACA='umb-raca'; CAT_RACA='umb-racas'; CAT_HAB='umb-habilidades'; CAT_MAG='umb-magias'
_n=[0]
def uid(p='umb-x'):
    _n[0]+=1; return f'{p}{_n[0]:03d}'
def campos(**kv): return [{'id':uid('umb-c'),'rotulo':k.replace('_',' '),'valor':v} for k,v in kv.items()]
def sombra(n,dano=0):
    c={'id':uid('umb-k'),'tipo':'recurso','recurso':'Sombra','valor':n}
    if dano: c['dano']=dano
    return c
def usos(n=1): return {'id':uid('umb-k'),'tipo':'usos','valor':n}
def recarga(n): return {'id':uid('umb-k'),'tipo':'recarga','valor':n}
def efeito(tipo,valor,alvo='alvo',rodadas=0,chance=100,**x):
    d={'tipo':tipo,'chance':chance,'rodadas':rodadas,'alvo':alvo,'valor':valor}; d.update(x); return d
def hab(id_,nome,desc,tag,custos,efeitos=None,pericia='Magia',cam=None):
    e={'id':id_,'nome':nome,'pericia':pericia,'descricao':desc,'campos':cam or [],'permite':[],'custos':custos,'tag':tag,'usa':[RACA]}
    if efeitos: e['efeitosExtra']=efeitos
    return e

# ---------------- os clones (criaturas; o nome NÃO pode ser igual ao da habilidade que as invoca) ----------------
def criatura(id_,nome,desc,vida,arm,ini,atq,dano):
    return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],
     'criatura':{'ouro':0,'loot':[],'lootModo':'cada','vida':vida,'armadura':arm,'imagem':'','iniciativa':ini,
      'ataques':[{'id':id_+'-a1','tipo':'ataque','descricao':'','chance':100,'dado':'d1','nome':atq,'campos':campos(Dano=dano,Tipo='Sombra',Alcance='Curto')}]}}
duplo=criatura('umb-duplo','Duplo Sombrio','Uma cópia escura do Umbral, rasa e frágil. Some quando acaba o tempo ou quando apanha.',2,0,3,'Golpe Sombrio','1d3')
gemeo=criatura('umb-gemeo','Gêmeo Sombrio','A sombra inteira do Umbral, solta do chão: mais firme e mais teimosa que um duplo. Dura até cair.',6,1,2,'Golpe Gêmeo','1d4')

# ---------------- habilidades (todo Umbral começa com as 3) ----------------
H=[
 hab('umb-h1','Clone de Sombra','Gasta 2 de Sombra: solta um Duplo Sombrio, uma cópia frágil que ataca no fim de cada rodada e pode tomar golpes no seu lugar. Dura 3 rodadas. Recarga de 2 rodadas.','Efeito',[sombra(2),recarga(2)],[efeito('Aliado invocado',3,'eu',0,100,contra='umb-duplo')]),
 hab('umb-h2','Elo de Sombra','Gasta 2 de Sombra: liga o seu corpo aos clones. Metade do dano que você sofrer passa para um clone vivo, por 3 rodadas.','Efeito',[sombra(2)],[efeito('Elo protetor',50,'eu',3)]),
 hab('umb-h3','Dardo de Sombra','Arremessa uma lâmina feita de escuridão. Gasta 1 de Sombra (+1 de dano). 40% das vezes a sombra rouba 1 ponto de Armadura do alvo e passa para você.','Ataque',[sombra(1,dano=1)],[efeito('Drenar armadura',1,'alvo',0,40)],cam=campos(Dano='1d4',Tipo='Sombra',Alcance='Médio')),
]
# ---------------- magias (escolhe 2 de 6) ----------------
M=[
 hab('umb-m1','Passo de Sombra','Gasta 2 de Sombra: o corpo vira sombra e 50% dos golpes passam direto, por 2 rodadas. Recarga de 2 rodadas.','Efeito',[sombra(2),recarga(2)],[efeito('Esquiva',50,'eu',2)]),
 hab('umb-m2','Troca de Sombra','Gasta 3 de Sombra: um clone toma o seu lugar. O primeiro golpe que derrubaria você é tomado de graça pelo duplo (que se desfaz). Dura 4 rodadas. 1 vez por batalha.','Efeito',[sombra(3),usos(1)],[efeito('Duplo de Pano',0,'eu',4)]),
 hab('umb-m3','Presa de Sombras','Gasta 2 de Sombra: marca o alvo com a sua sombra. Todo golpe que ele sofrer causa +2 de dano, inclusive o dos seus clones, por 3 rodadas. Quanto mais clones, mais vale.','Efeito',[sombra(2)],[efeito('Marcado',2,'alvo',3)]),
 hab('umb-m4','Sombra Gêmea','Gasta 4 de Sombra: solta a sua sombra inteira, um Gêmeo Sombrio, mais firme que um duplo. Dura até cair. 1 vez por batalha.','Efeito',[sombra(4),usos(1)],[efeito('Aliado invocado',0,'eu',0,100,contra='umb-gemeo')]),
 hab('umb-m5','Legião de Sombras','Gasta 5 de Sombra: o chão se enche de cópias, três Duplos Sombrios de uma vez, cada um por 2 rodadas (cabem no máximo 4 aliados). 1 vez por batalha.','Efeito',[sombra(5),usos(1)],[efeito('Aliado invocado',2,'eu',0,100,contra='umb-duplo'),efeito('Aliado invocado',2,'eu',0,100,contra='umb-duplo'),efeito('Aliado invocado',2,'eu',0,100,contra='umb-duplo')]),
 hab('umb-m6','Possessão da Sombra','Gasta 5 de Sombra: prende a sombra do inimigo e passa a mexer nela. Por 1 rodada você escolhe a ação dele. 1 vez por batalha.','Efeito',[sombra(5),usos(1)],[efeito('Controle',0,'alvo',1)]),
]
# ---------------- traços ----------------
def tr(id_,nome,desc): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'usa':[RACA]}
TP=[tr('umb-tp1','Olhos de Treva','Enxerga no escuro como se fosse dia e não se perde em lugares sem luz; a mesa pode dar vantagem em testes feitos no escuro.'),
    tr('umb-tp2','Passos Silenciosos','Quase não faz barulho e some na penumbra; a mesa pode dar vantagem em furtividade onde houver sombra.')]
TN=[tr('umb-tn1','Sem Reflexo','Espelhos e água parada não mostram o seu reflexo, e as pessoas estranham: a mesa pode impor desvantagem ao lidar com quem notar isso.'),
    tr('umb-tn2','Aversão à Luz','Luz forte o incomoda e o deixa lento: a mesa pode impor desvantagem em testes feitos sob o sol a pino ou junto a muitas tochas.')]

def estado_vital(i,mau,bom,por,desc,tipo,andar,ic):
    return {'id':f'umb-e{i}','mau':mau,'bom':bom,'porDia':por,'desc':desc,'tipo':tipo,'andar':andar,'gatilhos':[],'vital':True,'ic':ic,'fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''}
consumido={'id':'umb-e4','mau':'Consumido','bom':'Inteiro','porDia':0,'desc':0.5,'tipo':'','andar':0,'vital':False,'ic':'🌑','fonte':'','ganho':4,
 'gatilhos':[{'id':'umb-g1','quando':'usar','nome':'Sombra','v':-1},{'id':'umb-g2','quando':'usar','nome':'Legião','v':-1},{'id':'umb-g3','quando':'usar','nome':'Possessão','v':-2}],
 'mauDano':1,'mauMal':'','mauTexto':'A sombra tomou conta do corpo: perde 1 de Vida por dia (nunca chega a matar sozinha). Descansar devolve aos poucos.','bomCura':0,'bomTexto':''}
vitais=[estado_vital(1,'Sedento','Hidratado',3,0,'agua',0,'💧'),estado_vital(2,'Fome','Saciado',2,0,'comida',0,'🍖'),estado_vital(3,'Cansado','Descansado',1,1.25,'',0.4,'🌙'),consumido]
def bloco(chave,titulo,cat,etiqueta='',limite=None,depois='Vida'):
    b={'chave':chave,'tipo':'ataques','titulo':titulo,'etiqueta':etiqueta,'largura':3,'secaoWiki':'magias','categoriaWiki':cat,'grupoWiki':'','depois':depois}
    if limite: b['limite']=limite; b['opcional']=True
    return b
raca={'id':RACA,'nome':'Umbral','pericia':'',
 'descricao':'Gente que a sombra não deixou ir embora. O corpo projeta uma segunda figura escura que pode se soltar do chão, copiar o dono e lutar por ele. Lutam com um bando de si mesmos: soltam clones, trocam de lugar com eles e escondem a própria carne atrás das cópias. Cada vez que chamam a sombra, ela leva um pedaço. Luz forte os fere e os incomoda.',
 'historia':'Todo corpo tem uma sombra, mas a do Umbral tem vontade própria. Ela já foi só um desenho no chão; hoje é uma mão extra, um escudo, um irmão que nunca fala. E cobra por isso: quanto mais a chama, menos sobra do dono.',
 'campos':[],'permite':[],
 'recursos':[{'id':'umb-sombra','nome':'Sombra','total':6,'cor':'#7b5cc4','recupera':'descanso','modo':'gasta'}],
 'estados':vitais,'vidaBase':4,'capacidadeBase':3,'iniciativaBase':1,
 'fraquezas':[{'tipo':'Sombra','valor':-2},{'tipo':'Luz','valor':2}],
 'blocos':[bloco('habilidades','Habilidades do Umbral',CAT_HAB),bloco('magias-sombras','Magias das Sombras',CAT_MAG,'Escolha 2',2,'habilidades')],
 'etapas':[
  {'id':'umb-et1','nome':'Habilidades do Umbral','fonte':{'tipo':'lista','chave':'habilidades'},'min':3,'max':3,'ajuda':'Todo Umbral começa com as três técnicas de base: marque as três.'},
  {'id':'umb-et2','nome':'Magias das Sombras','fonte':{'tipo':'lista','chave':'magias-sombras'},'min':2,'max':2,'ajuda':'Escolha 2 magias. Elas gastam mais Sombra e chamam mais cópias ou tomam o lugar do inimigo.'},
  {'id':'umb-et3','nome':'Traços Positivos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-positivos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'umb-et4','nome':'Traços Negativos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-negativos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'umb-et5','nome':'Profissão','fonte':{'tipo':'profissao'},'min':1,'max':1}]}

wiki={'secoes':[
 {'id':'racas','nome':'Raças','tipo':'racas','categorias':[{'id':CAT_RACA,'nome':'Umbral','restrita':False,'entradas':[raca]}]},
 {'id':'magias','nome':'Magias','tipo':'magias','categorias':[
   {'id':CAT_HAB,'nome':'Habilidades do Umbral','restrita':False,'mecanica':True,'entradas':H},
   {'id':CAT_MAG,'nome':'Magias das Sombras','restrita':False,'mecanica':True,'entradas':M}]},
 {'id':'tracos','nome':'Traços','tipo':'mecanicas','categorias':[
   {'id':'tracos-positivos','nome':'Traços Positivos','restrita':False,'entradas':TP},
   {'id':'tracos-negativos','nome':'Traços Negativos','restrita':False,'entradas':TN}]},
 {'id':'perigos','nome':'Perigos','tipo':'perigos','categorias':[{'id':'inimigos','nome':'Inimigos','restrita':False,'entradas':[duplo,gemeo]}]},
]}
# marcas de "migrações já feitas" (as do próprio programa)
wiki.update({'etapas':[],'magiasOk':True,'mecOk':True,'sangOk':True})
out={'tipo':'rpgsolo-wiki','versao':1,'wiki':wiki}
dest=os.path.join(os.path.dirname(os.path.abspath(__file__)),'wiki-raca-umbral.json')
open(dest,'w',encoding='utf8',newline='\n').write(json.dumps(out,ensure_ascii=False,indent=1))
print('ok',len(json.dumps(out)),'bytes;',len(H),'habilidades,',len(M),'magias,',2,'criaturas')
