# Gera extras/wiki-controlador-da-agua.json (raça Controlador da Água, IA3). Rode:  python extras/gerar_controlador_da_agua.py
import json, os
# ---------------- ids fixos (reimportar nunca duplica) ----------------
RACA='cagua-raca'; CAT_RACA='cagua-racas'; CAT_HAB='cagua-habilidades'; CAT_MAG='cagua-magias'
FOCOS=['Cantil de Orvalho','Odre de Água Limpa','Barril de Chuva','Pérola da Maré']   # ordem = preferência de gasto (do mais barato ao mais raro)
FOCO_TXT='|'.join(FOCOS)
_n=[0]
def uid(p='cagua-x'):
    _n[0]+=1; return f'{p}{_n[0]:03d}'
def campos(**kv): return [{'id':uid('cagua-c'),'rotulo':k.replace('_',' '),'valor':v} for k,v in kv.items()]
def dominio(n,dano=0,tudo=False):
    c={'id':uid('cagua-k'),'tipo':'recurso','recurso':'Domínio'}
    if tudo: c['tudo']=True; c['valor']=1
    else: c['valor']=n
    if dano: c['dano']=dano
    return c
def foco(usos=1): return {'id':uid('cagua-k'),'tipo':'requisito','recurso':FOCO_TXT,'rotulo':'Fonte de água','onde':'mochila','gasta':usos}
def efeito(tipo,valor,alvo='alvo',rodadas=0,chance=100,**x):
    d={'tipo':tipo,'chance':chance,'rodadas':rodadas,'alvo':alvo,'valor':valor}; d.update(x); return d
def hab(id_,nome,desc,tag,custos,efeitos=None,pericia='Magia',cam=None):
    e={'id':id_,'nome':nome,'pericia':pericia,'descricao':desc,'campos':cam or [],'permite':[],'custos':custos,'tag':tag,'usa':[RACA]}
    if efeitos: e['efeitosExtra']=efeitos
    return e

# ---------------- criatura invocada (o nome NÃO pode ser igual ao da magia que a invoca) ----------------
elemental={'id':'cagua-elemental','nome':'Elemental de Água','pericia':'','descricao':'Uma figura de água viva, moldada pelo Controlador. Se desfaz sem deixar poça quando cai.','campos':[],'permite':[],
 'criatura':{'ouro':0,'loot':[],'lootModo':'cada','vida':6,'armadura':0,'imagem':'','iniciativa':2,
  'ataques':[{'id':'cagua-ata1','tipo':'ataque','descricao':'','chance':70,'dado':'d1','nome':'Golpe de Maré','campos':campos(Dano='1d4',Tipo='Água',Alcance='Curto')}]}}

# ---------------- habilidades (todo Controlador da Água começa com as 3) ----------------
H=[
 hab('cagua-h1',"Jato d'Água",'Dispara um jato de água em alta pressão. Gasta 1 de Domínio (+1 de dano) e 1 uso de uma fonte de água. Metade das vezes o jato empurra o ritmo do inimigo: tira 1 de Iniciativa dele para você por 2 rodadas.','Ataque',[dominio(1,dano=1),foco()],[efeito('Drenar iniciativa',1,'alvo',2,50)],cam=campos(Dano='1d4',Tipo='Água',Alcance='Médio')),
 hab('cagua-h2','Água Curativa','Gasta 2 de Domínio e 1 uso de uma fonte de água: uma água limpa fecha as feridas e cura 1d3 de Vida de quem usou.','Efeito',[dominio(2),foco()],[efeito('Cura imediata','1d3','eu',0)]),
 hab('cagua-h3','Purificar','Gasta 1 de Domínio e 1 uso de uma fonte de água: a água lava o veneno, o sangramento, o sono e outras condições ruins de todo o seu lado.','Efeito',[dominio(1),foco()],[efeito('Antídoto',0,'aliados',0)]),
]
# ---------------- magias (escolhe 2 de 6) ----------------
M=[
 hab('cagua-m1','Chuva Curativa','Gasta 4 de Domínio e 1 uso de fonte de água: uma chuva fina cura 1d4 de Vida de todo o seu lado. 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('cagua-k'),'tipo':'usos','valor':1}],[efeito('Cura imediata','1d4','aliados',0)]),
 hab('cagua-m2','Onda Gigante','Gasta 4 de Domínio e 1 uso de fonte de água: uma onda varre todos os inimigos, fere e arrasta o ritmo deles (tira 1 de Iniciativa de cada um para você por 2 rodadas). 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('cagua-k'),'tipo':'usos','valor':1}],[efeito('Dano imediato','1d6','inimigos',0),efeito('Drenar iniciativa',1,'inimigos',2)]),
 hab('cagua-m3','Bolha Protetora','Gasta 3 de Domínio e 1 uso de fonte de água: bolhas de água protegem todo o seu lado e absorvem 2 de dano de cada um, por 3 rodadas. Recarga de 3 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('cagua-k'),'tipo':'recarga','valor':3}],[efeito('Barreira',2,'aliados',3)]),
 hab('cagua-m4','Chamar Maré','Gasta 4 de Domínio e 1 uso de fonte de água: ergue um Elemental de Água, um aliado que ataca no fim da rodada e toma golpes no seu lugar. 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('cagua-k'),'tipo':'usos','valor':1}],[efeito('Aliado invocado',0,'eu',0,100,contra='cagua-elemental')]),
 hab('cagua-m5','Maré Revigorante','Gasta 3 de Domínio e 1 uso de fonte de água: uma maré suave cura 1 de Vida de todo o seu lado no fim de cada rodada, por 3 rodadas. Recarga de 3 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('cagua-k'),'tipo':'recarga','valor':3}],[efeito('Cura por rodada','1','aliados',3)]),
 hab('cagua-m6','Redemoinho','Gasta 3 de Domínio e 1 uso de fonte de água: um redemoinho puxa o alvo para baixo e o afoga: perde 1 de Vida por rodada, por 3 rodadas, sem que a Armadura proteja. Recarga de 3 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('cagua-k'),'tipo':'recarga','valor':3}],[efeito('Dano por rodada','1','alvo',3)]),
]
# ---------------- traços ----------------
def tr(id_,nome,desc): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'usa':[RACA]}
TP=[tr('cagua-tp1','Pulmões de Maré','Nada muito bem e aguenta bastante tempo debaixo d\'água; a mesa pode dar vantagem em testes feitos na água.'),
    tr('cagua-tp2','Sempre Hidratado','O corpo guarda água como poucos: quase nunca sofre de sede, e a mesa pode dispensar a água de viagem dele.')]
TN=[tr('cagua-tn1','Corpo de Maré','Lugares secos e quentes (deserto, forja) o deixam fraco e abatido: a mesa pode impor desvantagem em testes feitos neles.'),
    tr('cagua-tn2','Humor de Maré','Os humores vão e vêm como a maré: a mesa pode impor desvantagem em testes de manter a calma ou a concentração quando algo o abala.')]

# ---------------- itens: as fontes de água (usosMax = quantos controles aguentam) ----------------
def item(id_,nome,desc,preco,usos,peso): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'preco':preco,'usosMax':usos,'peso':peso}
ITENS=[item('cagua-i1','Cantil de Orvalho','Fonte de água. Um cantilzinho de água limpa: 5 usos (1 por controle da água do Controlador). Cabe no bolso.',2,5,0),
       item('cagua-i2','Odre de Água Limpa','Fonte de água. Um odre cheio: 8 usos (1 por controle da água). Pesa um pouco na mochila.',4,8,1),
       item('cagua-i3','Barril de Chuva','Fonte de água. Um barril pequeno de água da chuva: 16 usos (1 por controle da água), mas é pesado de carregar.',10,16,3),
       item('cagua-i4','Pérola da Maré','Fonte de água. Uma pérola que guarda um pouco do mar dentro dela: 12 usos (1 por controle da água). Muito rara.',60,12,0)]

vitais=[
 {'id':'cagua-e1','mau':'Sedento','bom':'Hidratado','porDia':3,'desc':0,'tipo':'agua','andar':0,'gatilhos':[],'vital':True,'ic':'💧','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''},
 {'id':'cagua-e2','mau':'Fome','bom':'Saciado','porDia':2,'desc':0,'tipo':'comida','andar':0,'gatilhos':[],'vital':True,'ic':'🍖','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''},
 {'id':'cagua-e3','mau':'Cansado','bom':'Descansado','porDia':1,'desc':1.25,'tipo':'','andar':0.4,'gatilhos':[],'vital':True,'ic':'🌙','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''}]
def bloco(chave,titulo,cat,etiqueta='',limite=None,depois='Vida'):
    b={'chave':chave,'tipo':'ataques','titulo':titulo,'etiqueta':etiqueta,'largura':3,'secaoWiki':'magias','categoriaWiki':cat,'grupoWiki':'','depois':depois}
    if limite: b['limite']=limite; b['opcional']=True
    return b
raca={'id':RACA,'nome':'Controlador da Água','pericia':'',
 'descricao':'Nasceram com o dom de dobrar a água à própria vontade, mas só a água de verdade. Não criam água do nada: precisam de uma fonte à mão (um cantil, um odre, um barril, uma pérola da maré) e, a cada gesto, gastam Domínio, a concentração que os mantém no controle. Sem água, o dom fica mudo. Curam, limpam e protegem, e quando precisam afogam o inimigo.',
 'historia':'Controlar não é criar. O Controlador da Água segue a corrente como quem segue um conselho: não a fabrica, mas a guia. Por isso carrega sempre um pouco de água consigo, e vive com medo do que a corrente elétrica faz com ela.',
 'campos':[],'permite':[],
 'recursos':[{'id':'cagua-dominio','nome':'Domínio','total':8,'cor':'#3a8dde','recupera':'descanso','modo':'gasta'}],
 'estados':vitais,'vidaBase':4,'capacidadeBase':3,'iniciativaBase':0,
 'fraquezas':[{'tipo':'Água','valor':-2},{'tipo':'Elétrico','valor':2}],
 'blocos':[bloco('habilidades','Habilidades do Controlador',CAT_HAB),bloco('magias-agua','Magias da Água',CAT_MAG,'Escolha 2',2,'habilidades')],
 'etapas':[
  {'id':'cagua-et1','nome':'Habilidades do Controlador','fonte':{'tipo':'lista','chave':'habilidades'},'min':3,'max':3,'ajuda':'Todo Controlador da Água começa com as três técnicas de base: marque as três.'},
  {'id':'cagua-et2','nome':'Magias da Água','fonte':{'tipo':'lista','chave':'magias-agua'},'min':2,'max':2,'ajuda':'Escolha 2 magias. Elas gastam mais Domínio, mas curam, protegem ou afogam.'},
  {'id':'cagua-et3','nome':'Traços Positivos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-positivos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'cagua-et4','nome':'Traços Negativos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-negativos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'cagua-et5','nome':'Profissão','fonte':{'tipo':'profissao'},'min':1,'max':1}]}

wiki={'secoes':[
 {'id':'racas','nome':'Raças','tipo':'racas','categorias':[{'id':CAT_RACA,'nome':'Controlador da Água','restrita':False,'entradas':[raca]}]},
 {'id':'magias','nome':'Magias','tipo':'magias','categorias':[
   {'id':CAT_HAB,'nome':'Habilidades do Controlador da Água','restrita':False,'mecanica':True,'entradas':H},
   {'id':CAT_MAG,'nome':'Magias da Água','restrita':False,'mecanica':True,'entradas':M}]},
 {'id':'tracos','nome':'Traços','tipo':'mecanicas','categorias':[
   {'id':'tracos-positivos','nome':'Traços Positivos','restrita':False,'entradas':TP},
   {'id':'tracos-negativos','nome':'Traços Negativos','restrita':False,'entradas':TN}]},
 {'id':'ataques','nome':'Registro de Equipamentos','tipo':'ataques','categorias':[{'id':'itens','nome':'Itens','restrita':False,'entradas':ITENS}]},
 {'id':'perigos','nome':'Perigos','tipo':'perigos','categorias':[{'id':'inimigos','nome':'Inimigos','restrita':False,'entradas':[elemental]}]},
]}
# marcas de "migrações já feitas" (as do próprio programa)
wiki.update({'etapas':[],'magiasOk':True,'mecOk':True,'sangOk':True})
out={'tipo':'rpgsolo-wiki','versao':1,'wiki':wiki}
dest=os.path.join(os.path.dirname(os.path.abspath(__file__)),'wiki-controlador-da-agua.json')
open(dest,'w',encoding='utf8',newline='\n').write(json.dumps(out,ensure_ascii=False,indent=1))
print('ok',len(json.dumps(out)),'bytes;',len(H),'habilidades,',len(M),'magias,',len(ITENS),'itens')
