# Gera extras/wiki-controlador-da-areia.json (raça Controlador da Areia, IA3). Rode:  python extras/gerar_controlador_da_areia.py
import json, os
# ---------------- ids fixos (reimportar nunca duplica) ----------------
RACA='careia-raca'; CAT_RACA='careia-racas'; CAT_HAB='careia-habilidades'; CAT_MAG='careia-magias'
FOCOS=['Punhado de Areia','Bolsa de Areia','Saco de Areia','Ampulheta de Areia Viva']   # ordem = preferência de gasto (do mais barato ao mais raro)
FOCO_TXT='|'.join(FOCOS)
_n=[0]
def uid(p='careia-x'):
    _n[0]+=1; return f'{p}{_n[0]:03d}'
def campos(**kv): return [{'id':uid('careia-c'),'rotulo':k.replace('_',' '),'valor':v} for k,v in kv.items()]
def dominio(n,dano=0,tudo=False):
    c={'id':uid('careia-k'),'tipo':'recurso','recurso':'Domínio'}
    if tudo: c['tudo']=True; c['valor']=1
    else: c['valor']=n
    if dano: c['dano']=dano
    return c
def foco(usos=1): return {'id':uid('careia-k'),'tipo':'requisito','recurso':FOCO_TXT,'rotulo':'Fonte de areia','onde':'mochila','gasta':usos}
def efeito(tipo,valor,alvo='alvo',rodadas=0,chance=100,**x):
    d={'tipo':tipo,'chance':chance,'rodadas':rodadas,'alvo':alvo,'valor':valor}; d.update(x); return d
def hab(id_,nome,desc,tag,custos,efeitos=None,pericia='Magia',cam=None):
    e={'id':id_,'nome':nome,'pericia':pericia,'descricao':desc,'campos':cam or [],'permite':[],'custos':custos,'tag':tag,'usa':[RACA]}
    if efeitos: e['efeitosExtra']=efeitos
    return e

# ---------------- criatura invocada (o nome NÃO pode ser igual ao da magia que a invoca) ----------------
sentinela={'id':'careia-sentinela','nome':'Sentinela de Areia','pericia':'','descricao':'Uma figura de areia compacta, moldada pelo Controlador. Fica de pé enquanto houver quem a sustente.','campos':[],'permite':[],
 'criatura':{'ouro':0,'loot':[],'lootModo':'cada','vida':6,'armadura':0,'imagem':'','iniciativa':2,
  'ataques':[{'id':'careia-ata1','tipo':'ataque','descricao':'','chance':65,'dado':'d1','nome':'Golpe de Areia','campos':campos(Dano='1d4',Tipo='Areia',Alcance='Curto')}]}}

# ---------------- habilidades (todo Controlador da Areia começa com as 3) ----------------
H=[
 hab('careia-h1','Rajada de Areia','Lança areia fina em alta velocidade. Gasta 1 de Domínio (+1 de dano) e 1 uso de uma fonte de areia. Metade das vezes a areia entra nas juntas e destrói 1 ponto de Armadura do alvo.','Ataque',[dominio(1,dano=1),foco()],[efeito('Corroer armadura',1,'alvo',0,50)],cam=campos(Dano='1d4',Tipo='Areia',Alcance='Médio')),
 hab('careia-h2','Areia nos Olhos','Gasta 2 de Domínio e 1 uso de uma fonte de areia: uma nuvem de areia cega o alvo, que tem 50% de chance de acertar a si mesmo em vez do inimigo, por 2 rodadas.','Efeito',[dominio(2),foco()],[efeito('Confusão',50,'alvo',2)]),
 hab('careia-h3','Passo de Areia','Gasta 2 de Domínio e 1 uso de uma fonte de areia: o corpo vira uma duna em movimento e 40% dos golpes erram, por 3 rodadas.','Efeito',[dominio(2),foco()],[efeito('Esquiva',40,'eu',3)]),
]
# ---------------- magias (escolhe 2 de 6) ----------------
M=[
 hab('careia-m1','Tempestade de Areia','Gasta 4 de Domínio e 1 uso de fonte de areia: um vendaval de areia fere todos os inimigos e deixa todos meio cegos (30% de acertar a si mesmos por 2 rodadas). 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('careia-k'),'tipo':'usos','valor':1}],[efeito('Dano imediato','1d4','inimigos',0),efeito('Confusão',30,'inimigos',2)]),
 hab('careia-m2','Areia Movediça','Gasta 3 de Domínio e 1 uso de fonte de areia: o chão engole o alvo. Ele fica lento e, na próxima vez que atacar, afunda e leva 1d6 antes do golpe (uma vez). Recarga de 3 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('careia-k'),'tipo':'recarga','valor':3}],[efeito('Armadilha','1d6','alvo',3),efeito('Lentidão',1,'alvo',3)]),
 hab('careia-m3','Muralha de Dunas','Gasta 3 de Domínio e 1 uso de fonte de areia: dunas se erguem e todo o seu lado sofre 1 de dano a menos por golpe, por 3 rodadas. Recarga de 3 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('careia-k'),'tipo':'recarga','valor':3}],[efeito('Redução de dano',1,'aliados',3)]),
 hab('careia-m4','Moldar Sentinela','Gasta 4 de Domínio e 1 uso de fonte de areia: molda uma Sentinela de Areia, uma aliada que ataca no fim da rodada e toma golpes no seu lugar. 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('careia-k'),'tipo':'usos','valor':1}],[efeito('Aliado invocado',0,'eu',0,100,contra='careia-sentinela')]),
 hab('careia-m5','Areia Corrosiva','Gasta 3 de Domínio e 1 uso de fonte de areia: areia grossa raspa as juntas do alvo e destrói 2 pontos de Armadura, e o deixa marcado (+1 de dano por golpe, por 3 rodadas).','Efeito',[dominio(3),foco()],[efeito('Corroer armadura',2,'alvo',0),efeito('Marcado',1,'alvo',3)]),
 hab('careia-m6','Areia do Sono','Gasta 3 de Domínio e 1 uso de fonte de areia: o alvo adormece e perde a vez até sofrer dano (acorda com o primeiro golpe). Recarga de 4 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('careia-k'),'tipo':'recarga','valor':4}],[efeito('Sono',0,'alvo',3)]),
]
# ---------------- traços ----------------
def tr(id_,nome,desc): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'usa':[RACA]}
TP=[tr('careia-tp1','Olhos Protegidos','Enxerga em tempestades de areia e de poeira e nunca é cegado por areia; a mesa pode dar vantagem ao procurar algo no deserto ou na praia.'),
    tr('careia-tp2','Passos de Duna','Anda sobre areia sem afundar nem deixar rastro; a mesa pode dar vantagem em furtividade e em atravessar terreno arenoso.')]
TN=[tr('careia-tn1','Sede Eterna','A areia seca o corpo por dentro: a mesa pode exigir mais água nas viagens e impor desvantagem quando estiver Sedento.'),
    tr('careia-tn2','Poeira nos Pulmões','Esforço prolongado o deixa sem fôlego: a mesa pode impor desvantagem em corridas e em testes de aguentar o cansaço.')]

# ---------------- itens: as fontes de areia (usosMax = quantos controles aguentam) ----------------
def item(id_,nome,desc,preco,usos,peso): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'preco':preco,'usosMax':usos,'peso':peso}
ITENS=[item('careia-i1','Punhado de Areia','Fonte de areia. Um punhado no bolso: 3 usos (1 por controle da areia do Controlador). Serve para emergência.',1,3,0),
       item('careia-i2','Bolsa de Areia','Fonte de areia. Uma bolsa de couro cheia: 10 usos (1 por controle da areia). Pesa na mochila.',4,10,2),
       item('careia-i3','Saco de Areia','Fonte de areia. Um saco grande: 20 usos (1 por controle da areia), mas é muito pesado de carregar.',9,20,3),
       item('careia-i4','Ampulheta de Areia Viva','Fonte de areia. Uma ampulheta encantada que não deixa de ter areia: 15 usos (1 por controle da areia). Muito rara.',70,15,0)]

vitais=[
 {'id':'careia-e1','mau':'Sedento','bom':'Hidratado','porDia':3,'desc':0,'tipo':'agua','andar':0,'gatilhos':[],'vital':True,'ic':'💧','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''},
 {'id':'careia-e2','mau':'Fome','bom':'Saciado','porDia':2,'desc':0,'tipo':'comida','andar':0,'gatilhos':[],'vital':True,'ic':'🍖','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''},
 {'id':'careia-e3','mau':'Cansado','bom':'Descansado','porDia':1,'desc':1.25,'tipo':'','andar':0.4,'gatilhos':[],'vital':True,'ic':'🌙','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''}]
def bloco(chave,titulo,cat,etiqueta='',limite=None,depois='Vida'):
    b={'chave':chave,'tipo':'ataques','titulo':titulo,'etiqueta':etiqueta,'largura':3,'secaoWiki':'magias','categoriaWiki':cat,'grupoWiki':'','depois':depois}
    if limite: b['limite']=limite; b['opcional']=True
    return b
raca={'id':RACA,'nome':'Controlador da Areia','pericia':'',
 'descricao':'Nasceram com o dom de dobrar a areia à própria vontade, mas só a areia de verdade. Não criam areia do nada: precisam de uma fonte à mão (um punhado, uma bolsa, um saco, uma ampulheta encantada) e, a cada gesto, gastam Domínio, a concentração que os mantém no controle. Sem areia, o dom fica mudo. Lutam com astúcia: cegam, afundam e desgastam o inimigo, e escapam dos golpes.',
 'historia':'Controlar não é criar. O Controlador da Areia trata cada grão como um bicho pequeno e obediente: não os fabrica, mas os manda onde quer. Por isso carrega sempre um pouco de areia consigo, e vive com medo da água, que prende os grãos uns aos outros.',
 'campos':[],'permite':[],
 'recursos':[{'id':'careia-dominio','nome':'Domínio','total':8,'cor':'#d9b36c','recupera':'descanso','modo':'gasta'}],
 'estados':vitais,'vidaBase':4,'capacidadeBase':3,'iniciativaBase':1,
 'fraquezas':[{'tipo':'Areia','valor':-2},{'tipo':'Água','valor':2}],
 'blocos':[bloco('habilidades','Habilidades do Controlador',CAT_HAB),bloco('magias-areia','Magias da Areia',CAT_MAG,'Escolha 2',2,'habilidades')],
 'etapas':[
  {'id':'careia-et1','nome':'Habilidades do Controlador','fonte':{'tipo':'lista','chave':'habilidades'},'min':3,'max':3,'ajuda':'Todo Controlador da Areia começa com as três técnicas de base: marque as três.'},
  {'id':'careia-et2','nome':'Magias da Areia','fonte':{'tipo':'lista','chave':'magias-areia'},'min':2,'max':2,'ajuda':'Escolha 2 magias. Elas gastam mais Domínio e desgastam ou prendem o inimigo.'},
  {'id':'careia-et3','nome':'Traços Positivos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-positivos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'careia-et4','nome':'Traços Negativos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-negativos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'careia-et5','nome':'Profissão','fonte':{'tipo':'profissao'},'min':1,'max':1}]}

wiki={'secoes':[
 {'id':'racas','nome':'Raças','tipo':'racas','categorias':[{'id':CAT_RACA,'nome':'Controlador da Areia','restrita':False,'entradas':[raca]}]},
 {'id':'magias','nome':'Magias','tipo':'magias','categorias':[
   {'id':CAT_HAB,'nome':'Habilidades do Controlador da Areia','restrita':False,'mecanica':True,'entradas':H},
   {'id':CAT_MAG,'nome':'Magias da Areia','restrita':False,'mecanica':True,'entradas':M}]},
 {'id':'tracos','nome':'Traços','tipo':'mecanicas','categorias':[
   {'id':'tracos-positivos','nome':'Traços Positivos','restrita':False,'entradas':TP},
   {'id':'tracos-negativos','nome':'Traços Negativos','restrita':False,'entradas':TN}]},
 {'id':'ataques','nome':'Registro de Equipamentos','tipo':'ataques','categorias':[{'id':'itens','nome':'Itens','restrita':False,'entradas':ITENS}]},
 {'id':'perigos','nome':'Perigos','tipo':'perigos','categorias':[{'id':'inimigos','nome':'Inimigos','restrita':False,'entradas':[sentinela]}]},
]}
# marcas de "migrações já feitas" (as do próprio programa)
wiki.update({'etapas':[],'magiasOk':True,'mecOk':True,'sangOk':True})
out={'tipo':'rpgsolo-wiki','versao':1,'wiki':wiki}
dest=os.path.join(os.path.dirname(os.path.abspath(__file__)),'wiki-controlador-da-areia.json')
open(dest,'w',encoding='utf8',newline='\n').write(json.dumps(out,ensure_ascii=False,indent=1))
print('ok',len(json.dumps(out)),'bytes;',len(H),'habilidades,',len(M),'magias,',len(ITENS),'itens')
