# Gera extras/wiki-controlador-do-gelo.json (raça Controlador do Gelo, IA3). Rode:  python extras/gerar_controlador_do_gelo.py
import json, os
# ---------------- ids fixos (reimportar nunca duplica) ----------------
RACA='cgelo-raca'; CAT_RACA='cgelo-racas'; CAT_HAB='cgelo-habilidades'; CAT_MAG='cgelo-magias'
FOCOS=['Odre de Neve','Bloco de Gelo','Frasco de Geada','Cristal de Gelo Eterno']   # ordem = preferência de gasto (do mais barato ao mais raro)
FOCO_TXT='|'.join(FOCOS)
_n=[0]
def uid(p='cgelo-x'):
    _n[0]+=1; return f'{p}{_n[0]:03d}'
def campos(**kv): return [{'id':uid('cgelo-c'),'rotulo':k.replace('_',' '),'valor':v} for k,v in kv.items()]
def dominio(n,dano=0,tudo=False):
    c={'id':uid('cgelo-k'),'tipo':'recurso','recurso':'Domínio'}
    if tudo: c['tudo']=True; c['valor']=1
    else: c['valor']=n
    if dano: c['dano']=dano
    return c
def foco(usos=1): return {'id':uid('cgelo-k'),'tipo':'requisito','recurso':FOCO_TXT,'rotulo':'Fonte de gelo','onde':'mochila','gasta':usos}
def efeito(tipo,valor,alvo='alvo',rodadas=0,chance=100,**x):
    d={'tipo':tipo,'chance':chance,'rodadas':rodadas,'alvo':alvo,'valor':valor}; d.update(x); return d
def hab(id_,nome,desc,tag,custos,efeitos=None,pericia='Magia',cam=None):
    e={'id':id_,'nome':nome,'pericia':pericia,'descricao':desc,'campos':cam or [],'permite':[],'custos':custos,'tag':tag,'usa':[RACA]}
    if efeitos: e['efeitosExtra']=efeitos
    return e

# ---------------- criatura invocada (o nome NÃO pode ser igual ao da magia que a invoca) ----------------
golem={'id':'cgelo-golem','nome':'Golem de Gelo','pericia':'','descricao':'Um corpo de gelo maciço, moldado pelo Controlador. Pesado e lento, mas aguenta muito mais que uma chama.','campos':[],'permite':[],
 'criatura':{'ouro':0,'loot':[],'lootModo':'cada','vida':8,'armadura':1,'imagem':'','iniciativa':1,
  'ataques':[{'id':'cgelo-ata1','tipo':'ataque','descricao':'','chance':60,'dado':'d1','nome':'Punho de Gelo','campos':campos(Dano='1d6',Tipo='Gelo',Alcance='Curto')}]}}

# ---------------- habilidades (todo Controlador do Gelo começa com as 3) ----------------
H=[
 hab('cgelo-h1','Dardo de Gelo','Dispara uma lasca de gelo que ainda deixa o alvo mais lento (−1 de Iniciativa por 2 rodadas). Gasta 1 de Domínio (+1 de dano) e 1 uso de uma fonte de gelo.','Ataque',[dominio(1,dano=1),foco()],[efeito('Lentidão',1,'alvo',2)],cam=campos(Dano='1d4',Tipo='Gelo',Alcance='Médio')),
 hab('cgelo-h2','Pele de Geada','Gasta 2 de Domínio e 1 uso de uma fonte de gelo: uma casca de gelo cobre o corpo e dá +2 de Armadura por 3 rodadas.','Efeito',[dominio(2),foco()],[efeito('Armadura temporária',2,'eu',3)]),
 hab('cgelo-h3','Gelo Quebradiço','Gasta 2 de Domínio e 1 uso de uma fonte de gelo: o alvo fica coberto de gelo frágil e todo golpe que sofrer causa +2 de dano, por 3 rodadas.','Efeito',[dominio(2),foco()],[efeito('Marcado',2,'alvo',3)]),
]
# ---------------- magias (escolhe 2 de 6) ----------------
M=[
 hab('cgelo-m1','Tempestade de Gelo','Gasta 4 de Domínio e 1 uso de fonte de gelo: uma ventania gelada fere todos os inimigos e deixa todos lentos (−2 de Iniciativa por 3 rodadas). 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('cgelo-k'),'tipo':'usos','valor':1}],[efeito('Dano imediato','1d4','inimigos',0),efeito('Lentidão',2,'inimigos',3)]),
 hab('cgelo-m2','Prisão de Gelo','Gasta 5 de Domínio e 1 uso de fonte de gelo: o alvo fica preso num bloco de gelo e perde a vez por 2 rodadas, mesmo que apanhe. Recarga de 4 rodadas.','Efeito',[dominio(5),foco(),{'id':uid('cgelo-k'),'tipo':'recarga','valor':4}],[efeito('Atordoamento',0,'alvo',2)]),
 hab('cgelo-m3','Muralha de Gelo','Gasta 3 de Domínio e 1 uso de fonte de gelo: ergue uma parede de gelo que protege 2 pontos de dano e se refaz sozinha no fim de cada rodada, por 3 rodadas. Recarga de 3 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('cgelo-k'),'tipo':'recarga','valor':3}],[efeito('Escudo regenerante',2,'eu',3)]),
 hab('cgelo-m4','Erguer Golem','Gasta 4 de Domínio e 1 uso de fonte de gelo: molda um Golem de Gelo, um aliado resistente que luta ao seu lado e toma golpes no seu lugar. 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('cgelo-k'),'tipo':'usos','valor':1}],[efeito('Aliado invocado',0,'eu',0,100,contra='cgelo-golem')]),
 hab('cgelo-m5','Espinhos de Gelo','Gasta 3 de Domínio e 1 uso de fonte de gelo: cobre o corpo de espinhos; quem ferir o Controlador leva 1d4 de volta, por 3 rodadas. Recarga de 2 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('cgelo-k'),'tipo':'recarga','valor':2}],[efeito('Contra-ataque','1d4','eu',3)]),
 hab('cgelo-m6','Lança de Gelo','Gasta 3 de Domínio (+2 de dano por ponto) e 1 uso de fonte de gelo: uma lança gelada que pode deixar o alvo paralisado (35% de perder a vez por 2 rodadas).','Ataque',[dominio(3,dano=2),foco()],[efeito('Paralisia',35,'alvo',2)],cam=campos(Dano='1d6',Tipo='Gelo',Alcance='Médio')),
]
# ---------------- traços ----------------
def tr(id_,nome,desc): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'usa':[RACA]}
TP=[tr('cgelo-tp1','Pele Fria','Não sente o frio comum e dorme bem em climas gelados; a mesa pode dar vantagem em testes de resistir ao frio.'),
    tr('cgelo-tp2','Calma Glacial','Sangue-frio: a mesa pode dar vantagem em testes de Autocontrole, medo e pressão.')]
TN=[tr('cgelo-tn1','Sofre no Calor','Calor forte (deserto, forja, verão) o deixa lento e cansado: a mesa pode impor desvantagem em testes feitos nele. Fontes de gelo também derretem depressa.'),
    tr('cgelo-tn2','Coração Gelado','Frio por fora e por dentro: a mesa pode impor desvantagem em testes para convencer ou consolar os outros.')]

# ---------------- itens: as fontes de gelo (usosMax = quantos controles aguentam) ----------------
def item(id_,nome,desc,preco,usos,peso): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'preco':preco,'usosMax':usos,'peso':peso}
ITENS=[item('cgelo-i1','Odre de Neve','Fonte de gelo. Neve socada num odre: 8 usos, 1 por controle do gelo do Controlador. Comum onde faz frio; derrete no calor.',5,8,1),
       item('cgelo-i2','Bloco de Gelo','Fonte de gelo. Um bloco maciço: 6 usos (1 por controle do gelo). Pesa na mochila e derrete com o calor.',8,6,2),
       item('cgelo-i3','Frasco de Geada','Fonte de gelo. Geada guardada num frasco bem fechado: 12 usos (1 por controle do gelo). Raro e caro.',30,12,0),
       item('cgelo-i4','Cristal de Gelo Eterno','Fonte de gelo. Um cristal que nunca derrete: 20 usos (1 por controle do gelo). Muito raro.',80,20,0)]

vitais=[
 {'id':'cgelo-e1','mau':'Sedento','bom':'Hidratado','porDia':3,'desc':0,'tipo':'agua','andar':0,'gatilhos':[],'vital':True,'ic':'💧','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''},
 {'id':'cgelo-e2','mau':'Fome','bom':'Saciado','porDia':2,'desc':0,'tipo':'comida','andar':0,'gatilhos':[],'vital':True,'ic':'🍖','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''},
 {'id':'cgelo-e3','mau':'Cansado','bom':'Descansado','porDia':1,'desc':1.25,'tipo':'','andar':0.4,'gatilhos':[],'vital':True,'ic':'🌙','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''}]
def bloco(chave,titulo,cat,etiqueta='',limite=None,depois='Vida'):
    b={'chave':chave,'tipo':'ataques','titulo':titulo,'etiqueta':etiqueta,'largura':3,'secaoWiki':'magias','categoriaWiki':cat,'grupoWiki':'','depois':depois}
    if limite: b['limite']=limite; b['opcional']=True
    return b
raca={'id':RACA,'nome':'Controlador do Gelo','pericia':'',
 'descricao':'Nasceram com o dom de dobrar o gelo e o frio à própria vontade, mas só o gelo de verdade. Não criam gelo do nada: precisam de uma fonte à mão (neve, um bloco de gelo, geada guardada, um cristal) e, a cada gesto, gastam Domínio, a concentração que os mantém no controle. Sem gelo, o dom fica mudo. Onde o fogo ou o calor dominam, a fonte derrete e eles sofrem.',
 'historia':'Controlar não é criar. O Controlador do Gelo escuta o frio como quem escuta um bicho dormindo: não o fabrica, mas o desperta e o conduz. Por isso carrega sempre um pouco de gelo consigo, e vive com medo do calor e do fogo.',
 'campos':[],'permite':[],
 'recursos':[{'id':'cgelo-dominio','nome':'Domínio','total':8,'cor':'#6ec6ff','recupera':'descanso','modo':'gasta'}],
 'estados':vitais,'vidaBase':5,'capacidadeBase':3,'iniciativaBase':-1,
 'fraquezas':[{'tipo':'Gelo','valor':-2},{'tipo':'Fogo','valor':2}],
 'blocos':[bloco('habilidades','Habilidades do Controlador',CAT_HAB),bloco('magias-gelo','Magias do Gelo',CAT_MAG,'Escolha 2',2,'habilidades')],
 'etapas':[
  {'id':'cgelo-et1','nome':'Habilidades do Controlador','fonte':{'tipo':'lista','chave':'habilidades'},'min':3,'max':3,'ajuda':'Todo Controlador do Gelo começa com as três técnicas de base: marque as três.'},
  {'id':'cgelo-et2','nome':'Magias do Gelo','fonte':{'tipo':'lista','chave':'magias-gelo'},'min':2,'max':2,'ajuda':'Escolha 2 magias. Elas gastam mais Domínio, mas controlam o combate.'},
  {'id':'cgelo-et3','nome':'Traços Positivos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-positivos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'cgelo-et4','nome':'Traços Negativos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-negativos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'cgelo-et5','nome':'Profissão','fonte':{'tipo':'profissao'},'min':1,'max':1}]}

wiki={'secoes':[
 {'id':'racas','nome':'Raças','tipo':'racas','categorias':[{'id':CAT_RACA,'nome':'Controlador do Gelo','restrita':False,'entradas':[raca]}]},
 {'id':'magias','nome':'Magias','tipo':'magias','categorias':[
   {'id':CAT_HAB,'nome':'Habilidades do Controlador do Gelo','restrita':False,'mecanica':True,'entradas':H},
   {'id':CAT_MAG,'nome':'Magias do Gelo','restrita':False,'mecanica':True,'entradas':M}]},
 {'id':'tracos','nome':'Traços','tipo':'mecanicas','categorias':[
   {'id':'tracos-positivos','nome':'Traços Positivos','restrita':False,'entradas':TP},
   {'id':'tracos-negativos','nome':'Traços Negativos','restrita':False,'entradas':TN}]},
 {'id':'ataques','nome':'Registro de Equipamentos','tipo':'ataques','categorias':[{'id':'itens','nome':'Itens','restrita':False,'entradas':ITENS}]},
 {'id':'perigos','nome':'Perigos','tipo':'perigos','categorias':[{'id':'inimigos','nome':'Inimigos','restrita':False,'entradas':[golem]}]},
]}
# marcas de "migrações já feitas" (as do próprio programa)
wiki.update({'etapas':[],'magiasOk':True,'mecOk':True,'sangOk':True})
out={'tipo':'rpgsolo-wiki','versao':1,'wiki':wiki}
dest=os.path.join(os.path.dirname(os.path.abspath(__file__)),'wiki-controlador-do-gelo.json')
open(dest,'w',encoding='utf8',newline='\n').write(json.dumps(out,ensure_ascii=False,indent=1))
print('ok',len(json.dumps(out)),'bytes;',len(H),'habilidades,',len(M),'magias,',len(ITENS),'itens')
