# Gera extras/wiki-controlador-do-fogo.json (raça Controlador do Fogo, IA3). Rode:  python extras/gerar_controlador_do_fogo.py
import json, os
# ---------------- ids fixos (reimportar nunca duplica) ----------------
RACA='cfogo-raca'; CAT_RACA='cfogo-racas'; CAT_HAB='cfogo-habilidades'; CAT_MAG='cfogo-magias'
FOCOS=['Caixa de Fósforos','Isqueiro','Tocha','Lamparina de Óleo']   # ordem = preferência de gasto
FOCO_TXT='|'.join(FOCOS)
_n=[0]
def uid(p='cfogo-x'):
    _n[0]+=1; return f'{p}{_n[0]:03d}'
def campos(**kv): return [{'id':uid('cfogo-c'),'rotulo':k.replace('_',' '),'valor':v} for k,v in kv.items()]
def dominio(n,dano=0,tudo=False):
    c={'id':uid('cfogo-k'),'tipo':'recurso','recurso':'Domínio'}
    if tudo: c['tudo']=True; c['valor']=1
    else: c['valor']=n
    if dano: c['dano']=dano
    return c
def foco(usos=1): return {'id':uid('cfogo-k'),'tipo':'requisito','recurso':FOCO_TXT,'rotulo':'Fonte de fogo','onde':'mochila','gasta':usos}
def efeito(tipo,valor,alvo='alvo',rodadas=0,chance=100,**x):
    d={'tipo':tipo,'chance':chance,'rodadas':rodadas,'alvo':alvo,'valor':valor}; d.update(x); return d
def hab(id_,nome,desc,tag,custos,efeitos=None,pericia='Magia',cam=None):
    e={'id':id_,'nome':nome,'pericia':pericia,'descricao':desc,'campos':cam or [],'permite':[],'custos':custos,'tag':tag,'usa':[RACA]}
    if efeitos: e['efeitosExtra']=efeitos
    return e

# ---------------- criatura invocada ----------------
chama_viva={'id':'cfogo-chamaviva','nome':'Chama Aliada','pericia':'','descricao':'Um pedaço de fogo que o Controlador molda e manda lutar. Só existe enquanto houver fogo para sustentá-la.','campos':[],'permite':[],
 'criatura':{'ouro':0,'loot':[],'lootModo':'cada','vida':5,'armadura':0,'imagem':'','iniciativa':3,
  'ataques':[{'id':'cfogo-ata1','tipo':'ataque','descricao':'','chance':70,'dado':'d1','nome':'Lambida de Chama','campos':campos(Dano='1d4',Tipo='Fogo',Alcance='Curto')}]}}

# ---------------- habilidades (todo Controlador do Fogo começa com as 3) ----------------
H=[
 hab('cfogo-h1','Dardo de Brasa','Arremessa uma brasa viva. Gasta 1 de Domínio (+2 de dano) e 1 uso de uma fonte de fogo.','Ataque',[dominio(1,dano=2),foco()],cam=campos(Dano='1d4',Tipo='Fogo',Alcance='Médio')),
 hab('cfogo-h2','Cortina de Calor','Gasta 2 de Domínio e 1 uso de uma fonte de fogo: uma parede de calor absorve 3 de dano por 3 rodadas.','Efeito',[dominio(2),foco()],[efeito('Barreira',3,'eu',3)]),
 hab('cfogo-h3','Véu de Fumaça','Gasta 2 de Domínio e 1 uso de uma fonte de fogo: fumaça e calor tornam o Controlador difícil de acertar por 2 rodadas (40% dos golpes erram).','Efeito',[dominio(2),foco()],[efeito('Esquiva',40,'eu',2)]),
]
# ---------------- magias (escolhe 2 de 6) ----------------
M=[
 hab('cfogo-m1','Labareda','Gasta 4 de Domínio e 1 uso de fonte de fogo: uma onda de chamas fere todos os inimigos e deixa todos queimando por 2 rodadas. 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('cfogo-k'),'tipo':'usos','valor':1}],[efeito('Dano imediato','1d6','inimigos',0),efeito('Queimadura','1','inimigos',2,100)]),
 hab('cfogo-m2','Muralha de Fogo','Gasta 3 de Domínio e 1 uso de fonte de fogo: uma cortina de chamas devolve metade do dano recebido a quem atacar, por 3 rodadas. Recarga de 3 rodadas.','Efeito',[dominio(3),foco(),{'id':uid('cfogo-k'),'tipo':'recarga','valor':3}],[efeito('Reflexo de dano',50,'eu',3)]),
 hab('cfogo-m3','Chama Viva','Gasta 4 de Domínio e 1 uso de fonte de fogo: molda uma Chama Aliada, uma criatura de fogo que luta ao seu lado. 1 vez por batalha.','Efeito',[dominio(4),foco(),{'id':uid('cfogo-k'),'tipo':'usos','valor':1}],[efeito('Aliado invocado',0,'eu',0,100,contra='cfogo-chamaviva')]),
 hab('cfogo-m4','Marca de Cinzas','Gasta 2 de Domínio e 1 uso de fonte de fogo: marca o alvo com cinzas quentes. Por 3 rodadas todo golpe que ele sofrer causa +2 de dano, e ele queima por 2 rodadas.','Efeito',[dominio(2),foco()],[efeito('Marcado',2,'alvo',3),efeito('Queimadura','1','alvo',2,100)]),
 hab('cfogo-m5','Lança de Fogo','Gasta 3 de Domínio (+3 de dano por ponto) e 1 uso de fonte de fogo: estica o fogo numa lança que atravessa a defesa do alvo.','Ataque',[dominio(3,dano=3),foco()],cam=campos(Dano='1d6',Tipo='Fogo',Alcance='Médio')),
 hab('cfogo-m6','Explosão','Tudo ou nada: gasta TODO o Domínio que restar (+2 de dano por ponto) e 2 usos de fontes de fogo. O Domínio só volta ao descansar.','Ataque',[dominio(1,dano=2,tudo=True),foco(2)],cam=campos(Dano='1d6',Tipo='Fogo',Alcance='Curto')),
]
# ---------------- traços ----------------
def tr(id_,nome,desc): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'usa':[RACA]}
TP=[tr('cfogo-tp1','Olhos de Brasa','Enxerga no escuro enquanto houver uma brasa ou chama por perto, e a luz do fogo nunca o ofusca.'),
    tr('cfogo-tp2','Mão de Forja','Acostumado ao calor: a mesa pode dar vantagem em ofícios que usam fogo (Forja, Cozinha, Acampamento).')]
TN=[tr('cfogo-tn1','Medo de Água','Água em abundância (chuva forte, rio, mar) o deixa nervoso: a mesa pode impor desvantagem em testes feitos nela. Água também apaga as fontes de fogo.'),
    tr('cfogo-tn2','Pavio Curto','Quando provocado ou ferido em público, precisa passar num teste de Autocontrole ou perde 1 de Domínio na hora.')]

# ---------------- itens: as fontes de fogo (usosMax = quantos controles aguentam) ----------------
def item(id_,nome,desc,preco,usos,peso): return {'id':id_,'nome':nome,'pericia':'','descricao':desc,'campos':[],'permite':[],'preco':preco,'usosMax':usos,'peso':peso}
ITENS=[item('cfogo-i1','Caixa de Fósforos','Fonte de fogo. Cada fósforo aceso é 1 uso: o Controlador do Fogo gasta 1 uso a cada controle. Molhada, não serve.',3,15,0),
       item('cfogo-i2','Isqueiro','Fonte de fogo. O gás acaba: 10 usos, 1 por controle do fogo do Controlador. Só enche de novo com reparo ou trocando por um novo.',12,10,0),
       item('cfogo-i3','Tocha','Fonte de fogo e luz. 6 usos (1 por controle do fogo); ocupa espaço na mochila.',4,6,1),
       item('cfogo-i4','Lamparina de Óleo','Fonte de fogo e luz que aguenta o vento. 12 usos (1 por controle do fogo).',20,12,1)]

vitais=[
 {'id':'cfogo-e1','mau':'Sedento','bom':'Hidratado','porDia':3,'desc':0,'tipo':'agua','andar':0,'gatilhos':[],'vital':True,'ic':'💧','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''},
 {'id':'cfogo-e2','mau':'Fome','bom':'Saciado','porDia':2,'desc':0,'tipo':'comida','andar':0,'gatilhos':[],'vital':True,'ic':'🍖','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''},
 {'id':'cfogo-e3','mau':'Cansado','bom':'Descansado','porDia':1,'desc':1.25,'tipo':'','andar':0.4,'gatilhos':[],'vital':True,'ic':'🌙','fonte':'','ganho':4,'mauDano':0,'mauMal':'','mauTexto':'','bomCura':0,'bomTexto':''}]
def bloco(chave,titulo,cat,etiqueta='',limite=None,depois='Vida'):
    b={'chave':chave,'tipo':'ataques','titulo':titulo,'etiqueta':etiqueta,'largura':3,'secaoWiki':'magias','categoriaWiki':cat,'grupoWiki':'','depois':depois}
    if limite: b['limite']=limite; b['opcional']=True
    return b
raca={'id':RACA,'nome':'Controlador do Fogo','pericia':'',
 'descricao':'Nasceram com o dom de dobrar o fogo à própria vontade, mas só o fogo comum. Não criam chamas do nada: precisam de uma fonte à mão (isqueiro, fósforos, tocha, lamparina) e, a cada gesto, gastam Domínio, a concentração que os mantém no controle. Sem fogo, o dom fica mudo. O fogo dos Forjados e outros fogos que não são naturais não obedecem a eles.',
 'historia':'Controlar não é criar. O Controlador do Fogo enxerga a chama como um animal: não a fabrica, mas a conduz. Por isso anda sempre com uma fonte de fogo no bolso, e vive com medo de ficar sem ela.',
 'campos':[],'permite':[],
 'recursos':[{'id':'cfogo-dominio','nome':'Domínio','total':8,'cor':'#e8742a','recupera':'descanso','modo':'gasta'}],
 'estados':vitais,'vidaBase':4,'capacidadeBase':3,'iniciativaBase':0,
 'fraquezas':[{'tipo':'Fogo','valor':-2},{'tipo':'Água','valor':2}],
 'blocos':[bloco('habilidades','Habilidades do Controlador',CAT_HAB),bloco('magias-fogo','Magias do Fogo',CAT_MAG,'Escolha 2',2,'habilidades')],
 'etapas':[
  {'id':'cfogo-et1','nome':'Habilidades do Controlador','fonte':{'tipo':'lista','chave':'habilidades'},'min':3,'max':3,'ajuda':'Todo Controlador do Fogo começa com as três técnicas de base: marque as três.'},
  {'id':'cfogo-et2','nome':'Magias do Fogo','fonte':{'tipo':'lista','chave':'magias-fogo'},'min':2,'max':2,'ajuda':'Escolha 2 magias. Elas gastam mais Domínio, mas têm efeitos fortes.'},
  {'id':'cfogo-et3','nome':'Traços Positivos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-positivos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'cfogo-et4','nome':'Traços Negativos','fonte':{'tipo':'lista','chave':'mec-tracos-tracos-negativos'},'min':0,'max':1,'ajuda':'Escolha uma opção ou pule.'},
  {'id':'cfogo-et5','nome':'Profissão','fonte':{'tipo':'profissao'},'min':1,'max':1}]}

wiki={'secoes':[
 {'id':'racas','nome':'Raças','tipo':'racas','categorias':[{'id':CAT_RACA,'nome':'Controlador do Fogo','restrita':False,'entradas':[raca]}]},
 {'id':'magias','nome':'Magias','tipo':'magias','categorias':[
   {'id':CAT_HAB,'nome':'Habilidades do Controlador do Fogo','restrita':False,'mecanica':True,'entradas':H},
   {'id':CAT_MAG,'nome':'Magias do Fogo','restrita':False,'mecanica':True,'entradas':M}]},
 {'id':'tracos','nome':'Traços','tipo':'mecanicas','categorias':[
   {'id':'tracos-positivos','nome':'Traços Positivos','restrita':False,'entradas':TP},
   {'id':'tracos-negativos','nome':'Traços Negativos','restrita':False,'entradas':TN}]},
 {'id':'ataques','nome':'Registro de Equipamentos','tipo':'ataques','categorias':[{'id':'itens','nome':'Itens','restrita':False,'entradas':ITENS}]},
 {'id':'perigos','nome':'Perigos','tipo':'perigos','categorias':[{'id':'inimigos','nome':'Inimigos','restrita':False,'entradas':[chama_viva]}]},
]}
# marcas de "migrações já feitas": sem elas o programa recria o conteúdo padrão (Felinus, Sangromante...) com ids novos e duplica tudo
wiki.update({'etapas':[],'magiasOk':True,'mecOk':True,'sangOk':True})
out={'tipo':'rpgsolo-wiki','versao':1,'wiki':wiki}
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'wiki-controlador-do-fogo.json'),'w',encoding='utf8',newline='\n').write(json.dumps(out,ensure_ascii=False,indent=1))
print('ok',len(json.dumps(out)),'bytes;',len(H),'habilidades,',len(M),'magias,',len(ITENS),'itens')
