#!/usr/bin/env python3
"""Mapas de apuração do Grupo 1 / Grupo Especial (1970–1976 e 1996) transcritos das imagens do Sambario,
que credita "Da Candelária à Apoteose" (Pérsio Gomyde Brasil) e o site da LIESA. Cada linha é conferida
pela soma (total impresso no mapa) e comparada com a classificação do acervo. GRAVA=1 grava."""
import json, os
D = "site/data/"; G = os.environ.get("GRAVA")
S = dict(jac="unidos-do-jacarezinho", scr="academicos-de-santa-cruz", moc="mocidade", imp="imperio-serrano", est="estacio-de-sa", imz="imperatriz-leopoldinense", sal="salgueiro", man="mangueira", vil="vila-isabel", por="portela", upm="unidos-de-padre-miguel", tij="imperio-da-tijuca", luc="unidos-de-lucas", ech="em-cima-da-hora", tup="tupy-de-bras-de-pina", bei="beija-flor", ilh="uniao-da-ilha", lin="lins-imperial", gra="grande-rio", cap="caprichosos-de-pilares", vir="viradouro", pon="unidos-da-ponte", ppe="porto-da-pedra", uti="unidos-da-tijuca", tra="tradicao")
N = {"unidos-do-jacarezinho":"Unidos do Jacarezinho","academicos-de-santa-cruz":"Acadêmicos de Santa Cruz","mocidade":"Mocidade Independente de Padre Miguel","imperio-serrano":"Império Serrano","estacio-de-sa":"Unidos de São Carlos","imperatriz-leopoldinense":"Imperatriz Leopoldinense","salgueiro":"Acadêmicos do Salgueiro","mangueira":"Estação Primeira de Mangueira","vila-isabel":"Unidos de Vila Isabel","portela":"Portela","unidos-de-padre-miguel":"Unidos de Padre Miguel","imperio-da-tijuca":"Império da Tijuca","unidos-de-lucas":"Unidos de Lucas","em-cima-da-hora":"Em Cima da Hora","tupy-de-bras-de-pina":"Tupy de Brás de Pina","beija-flor":"Beija-Flor de Nilópolis","uniao-da-ilha":"União da Ilha do Governador","lins-imperial":"Lins Imperial","grande-rio":"Acadêmicos do Grande Rio","caprichosos-de-pilares":"Caprichosos de Pilares","viradouro":"Unidos do Viradouro","unidos-da-ponte":"Unidos da Ponte","porto-da-pedra":"Unidos do Porto da Pedra","unidos-da-tijuca":"Unidos da Tijuca","tradicao":"Tradição"}
MSPB = "Mestre-Sala e Porta-Bandeira"; CF = "Comissão de Frente"
C = {"Bateria":"Bateria","Letra do Samba":"Letra","Harmonia e Melodia":"Harm./Mel.","Melodia":"Melodia","Harmonia":"Harmonia","Evolução":"Evolução",MSPB:"MS & PB","Enredo":"Enredo","Comissão de Frente e Fantasia":"CF/Fant.","Fantasias":"Fantasias",CF:"Comissão","Alegorias":"Alegorias","Conjunto":"Conjunto","Desfile de Qualidade":"Qualidade","Samba-Enredo":"Samba"}
Q71 = ["Bateria","Letra do Samba","Melodia","Harmonia","Evolução",MSPB,"Enredo","Fantasias",CF,"Alegorias"]
A = {
1970: dict(q=["Bateria","Letra do Samba","Harmonia e Melodia","Evolução",MSPB,"Enredo","Comissão de Frente e Fantasia","Alegorias","Conjunto","Desfile de Qualidade"], j=["Mozart Araujo","Lêdo Ivo","Sérgio Bittencourt","Bertha Rozanova","Riva Shiper","Elba Nogueira","Danúbio Galvão","Flory Gama","Péricles de Barros","Paulina Katz"], x=["Cronometragem"], d="""jac 6 4 5 4 6 3 5 2 4 1 10 =50
scr 7 3 5 4 5 3 4 2 3 1 0 =37
moc 10 7 7 7 9 8 8 3 6 3 10 =78
imp 9 7 7 6 9 8 8 2 7 2 0 =65
est 8 5 6 7 9 7 8 2 7 3 10 =72
imz 8 8 8 5 10 8 8 3 5 1 10 =74
sal 10 8 7 8 9 8 8 3 8 4 10 =83
man 9 8 7 6 10 7 8 4 6 4 10 =79
vil 8 6 7 8 10 6 7 4 7 4 10 =77
por 10 7 9 8 10 8 8 5 8 5 10 =88"""),
1971: dict(q=Q71+["Conjunto","Desfile de Qualidade"], j=["Lindolfo Gaya","Aziz Ahmed","Egberto Gismonti","Cláudio Basbastefano","Não informado","Elba Nogueira","Péricles de Barros","Luis Jasmin","Danúbio Galvão","Pedro C. de Araújo","Johnny Franklin","Stelinha Egg"], x=["Cronometragem"], d="""upm 7 5 7 5 6 4 5 5 4 5 7 7 10 =77
tij 6 10 9 5 7 4 8 6 5 8 9 7 10 =94
est 9 7 7 8 7 6 7 7 8 7 10 8 10 =101
sal 9 10 10 10 10 9 10 10 10 10 10 10 10 =128
imz 8 10 8 7 6 5 7 6 8 7 8 7 10 =97
man 9 8 7 6 8 10 9 8 10 7 10 6 10 =108
moc 10 6 7 8 5 3 6 6 3 7 7 8 10 =86
vil 8 8 8 9 7 9 5 6 5 8 10 10 10 =103
imp 9 7 8 7 8 9 10 9 5 9 10 10 10 =111
por 9 10 8 7 9 10 10 9 6 10 10 10 10 =116"""),
1972: dict(q=Q71+["Conjunto","Desfile de Qualidade"], j=["Carlos M. de Souza","Maria São Paulo Costa","Nélio Rodrigues","Bené Nunes","Maria Fernanda","Bárbara Heleodora","Fernanda C. de Almeida","Gisele Machado","Luís Bothuna","Vera Tylde de C. Pinto","Neiva Chaves","Alexandre Gedey"], x=["Cronometragem"], d="""upm 1 5 1 1 3 3 2 2 2 3 2 1 10 =39
moc 2 5 2 3 4 3 3 3 2 3 3 3 10 =49
luc 2 3 2 2 3 2 3 3 2 4 2 2 10 =41
ech 2 3 2 2 4 2 4 3 4 3 3 3 10 =47
por 5 5 5 3 5 4 5 5 3 4 4 5 10 =63
vil 4 5 4 2 5 3 3 2 3 3 4 4 10 =52
tij 1 4 1 1 3 3 2 2 3 4 3 3 10 =43
man 5 5 5 4 5 5 5 5 4 3 4 5 10 =65
imz 1 5 1 1 4 4 5 3 5 5 4 5 10 =57
imp 4 5 4 5 5 5 5 5 4 5 5 5 10 =68
est 4 3 4 2 3 4 4 2 3 3 2 2 10 =46
sal 3 5 3 2 4 5 5 4 2 5 4 2 10 =56"""),
1973: dict(q=Q71, j=["Olavo Sargentelli","Amaral Gurgel","Ciro de Souza","Alexandre Gedey","Armando Nesi","Madeleine Rosny","Aurélio B. de Hollanda","Oly Heidberg","Álvaro Alves Filho","Dayse Lúcidi Mendes"], x=["Cronometragem"], d="""jac 4 3 3 2 2 4 4 2 2 2 10 =38
tup 4 3 2 2 3 5 3 3 3 3 10 =41
por 5 5 3 3 3 5 5 4 5 5 10 =53
ech 4 5 4 4 4 4 3 4 3 4 10 =49
imz 5 5 3 4 4 5 4 5 4 4 10 =53
sal 5 4 5 5 5 5 4 5 3 5 10 =56
man 5 5 5 5 5 5 4 5 5 5 10 =59
vil 3 4 3 3 2 4 4 2 3 3 10 =43
moc 5 4 3 4 3 4 4 2 3 3 10 =45
imp 5 5 4 5 4 5 5 5 5 5 10 =58"""),
1974: dict(q=Q71, j=["Luciano Perrone","Lêdo Ivo","Arminda Villa-Lobos","Eleazar de Carvalho","Fernando de Azevedo Silva","Quirino Campofiorito","Wilmya R. Carvalho","Rubem Ultrabo","Marcos Flacksman","Luiz Paulo Mamede"], x=["Cronometragem"], d="""bei 7 7 7 4 7 10 9 5 7 9 10 =82
ech 8 8 4 6 6 10 8 5 6 7 10 =78
est 8 8 7 3 7 9 8 4 6 7 10 =77
por 9 10 10 7 10 10 9 8 10 10 10 =103
sal 9 9 8 8 10 10 10 10 10 10 10 =104
vil 7 7 6 5 7 10 7 4 7 7 10 =77
man 9 8 10 9 9 10 9 8 9 10 10 =101
imp 8 8 9 10 10 10 10 8 10 10 10 =103
moc 10 10 10 7 9 10 10 4 10 10 10 =100
imz 8 7 5 5 7 10 9 6 9 7 10 =83"""),
1975: dict(q=Q71, j=["Luiz Bandeira","Pereira Reis Filho","Edmundo Souto","Ricardo Tacuchian","Bertha Rozanova","Tatiana Leskowa","Vicente Tapajós","Lígia Fernandes","Kalma Murtinho","Pierluigi Parodi"], x=["Cronometragem"], d="""luc 6 7 8 6 6 5 9 6 7 5 10 =75
ilh 8 6 10 8 9 6 8 8 5 5 10 =83
vil 10 10 8 9 10 10 10 9 7 9 10 =102
est 8 7 10 5 8 8 6 6 7 7 10 =82
moc 9 10 10 9 10 8 9 10 10 10 10 =105
por 10 9 10 10 9 7 10 8 10 10 10 =103
man 10 9 10 10 10 9 8 10 10 10 10 =106
ech 7 6 7 3 7 7 8 4 6 5 10 =70
imp 9 9 10 10 10 10 9 10 9 9 10 =105
sal 10 10 10 10 10 8 10 10 10 10 10 =108
imz 8 6 10 7 7 7 8 8 10 6 10 =87
bei 9 7 9 9 9 7 7 7 8 9 10 =91"""),
1976: dict(q=["Bateria","Samba-Enredo","Harmonia","Evolução",MSPB,"Enredo","Fantasias",CF,"Alegorias"], n=[3,3,2,3,3,2,2,3,3], j=["Jorge Silva","Ronaldo Corrêa","João Palma","Sérgio Ricardo","Arnaldo Schneider","Vanja Orico","João D'Angelo","Sérgio Freitas","Eva Maria Fonseca","Marcelo Coelho","Marilda Azevedo","Carlos Moraes","Denys Grey","Edmundo Carijó","Ademar Nóbrega","Darwin Brandão","Nelson Penha","Osmar Ferreira","Vicente Salles","Zembra Alkmim","Vilma Rocha Lima","Sérgio Ribeiro","Roberto Pontual","Maurício Salgueiro"], x=["Cronometragem","Concentração"], d="""ech 4 3 4 4 4 5 4 2 2 1 1 2 3 3 2 2 2 2 5 3 3 3 1 2 5 5 =77
luc 3 3 3 4 3 3 5 3 3 2 4 3 3 4 4 2 3 3 5 3 3 4 2 3 5 5 =88
est 4 4 4 4 4 3 4 4 3 3 2 2 3 3 3 3 3 4 3 4 4 4 3 4 5 5 =92
ilh 4 4 4 4 3 3 3 5 4 1 3 3 3 5 3 3 3 3 5 4 4 4 3 2 5 5 =93
tup 4 2 3 3 2 1 3 2 2 1 1 2 3 3 1 1 2 1 5 3 4 3 1 2 5 5 =65
lin 3 4 3 4 5 4 4 5 3 2 3 3 4 3 3 2 3 3 5 3 4 4 2 3 5 5 =92
sal 5 5 5 5 5 4 4 3 5 3 3 4 4 5 4 3 4 4 4 4 5 5 4 4 0 5 =106
bei 4 5 4 3 4 5 5 5 5 5 5 5 4 4 5 5 4 5 5 5 5 5 5 5 5 5 =122
imp 3 5 4 4 5 4 5 4 5 3 3 4 4 5 4 4 5 3 4 4 5 5 4 4 0 5 =105
vil 5 5 5 4 3 4 4 4 4 2 4 3 4 5 3 3 4 3 5 5 5 4 4 3 5 5 =105
man 5 5 5 5 5 5 5 4 4 3 4 4 5 5 5 4 4 3 4 4 4 5 4 5 5 5 =116
moc 5 5 4 5 5 3 4 5 5 4 5 4 3 4 4 5 5 4 5 5 5 5 3 4 5 5 =116
por 4 5 5 4 5 4 4 3 4 3 5 5 5 5 5 4 4 4 4 4 5 5 3 4 0 5 =108
imz 5 4 5 4 4 2 3 4 4 2 2 3 4 5 3 2 3 3 4 3 5 4 2 3 5 5 =93"""),
1996: dict(q=["Bateria","Samba-Enredo","Harmonia","Evolução","Conjunto","Enredo","Fantasias",CF,MSPB,"Alegorias"], n=[5]*10, x=[], j=["Carlos Savalha","Jorge Cardoso","Nelson Nóbrega","Flávio Sena","Mário Jorge","João de Aquino","Glória Bicho","Eri Galvão","Dalma Beloti","Vinicius Sá","Moacil My Boy","Denira Rosário","Lídia Veloso","Tutuca Barbosa","Alceu Maia","Edilson Silva","Tereza Frota","Marília Reis","Wilson Coutinho","Lula Barbosa","Paulo Reis","Luiz Fernando Viana","André Teixeira","Ana Zarur","Ricardo Rizzo","Mauro Multedo","Fernanda Guimarães","Sebastião José de Oliveira","Marcelo Tas","Manoel Castelo","Márcia Barroso do Amaral","Catarina Guedes","Tália Paranhos","Carla Roberto","Ana Peixoto","Sulamita Trzcina","Ique","Raphael dos Santos","Marisa Chebabi","Claudia Kopke","Lúcia Costa","Tito Canha","Alessandra di Calafiore","Cristina Martinelli","Jaime Arôxa","Alvaro Fernandes","Lucia Ribas","Marlene Erssucy","Maurício Salgueiro","Emil Ferreira"], d="""tij 10 8.5 9 9.5 9 8 9 8 9.5 9 9 8.5 8.5 9 9 8 9 8 8 8 8 7 10 8 7.5 8.5 9 8 7.5 9 8 7.5 8 8.5 9 9 9.5 8.5 9 8 9 10 9 10 8.5 8 7 7 8.5 7 =254
gra 10 9 10 10 9.5 10 9.5 10 10 9.5 10 9 10 9.5 10 10 9.5 9.5 8 10 9.5 9 10 8 10 10 10 9 9 10 9 9 10 9.5 8.5 9.5 10 9 9.5 9.5 9.5 9.5 8.5 9 9.5 9 10 9 9 9.5 =286.5
cap 10 10 9.5 10 9.5 9 9.5 9.5 8.5 9 9.5 9 10 10 10 9 8.5 9.5 10 8 9.5 8 9 8.5 8.5 9.5 8.5 10 9 9.5 9 9 10 10 9.5 10 10 9.5 9.5 10 9.5 10 10 10 10 9 8 9.5 9.5 9 =283
sal 10 10 10 10 10 8 10 10 10 9.5 10 10 10 10 10 8 9.5 10 10 9.5 9.5 9.5 10 10 10 10 10 10 10 10 8.5 10 10 10 10 10 10 10 10 10 10 10 10 10 10 9.5 10 8 10 10 =297.5
ilh 10 10 10 10 10 9 10 8.5 8.5 9.5 10 9.5 10 9.5 10 8 9 9.5 7 8.5 9.5 9 9.5 8 10 9.5 9.5 10 8.5 10 10 9.5 9.5 8 9.5 10 10 9.5 10 10 9.5 10 9 10 10 8.5 8 9.5 10 10 =286
por 10 10 10 10 10 9.5 10 10 9.5 10 10 10 10 10 10 9 9.5 10 9.5 8.5 9.5 10 10 9.5 7 8.5 10 10 9.5 10 9 10 10 9.5 10 9.5 9 10 9.5 10 10 10 10 10 9.5 10 10 9.5 10 8.5 =291.5
vir 10 10 10 10 10 9 10 10 8.5 9.5 10 9.5 9.5 9.5 9 10 8.5 9 9 10 8.5 8.5 9 8.5 8.5 10 9.5 9.5 9.5 9.5 10 8.5 10 10 10 10 9 10 10 9.5 10 10 9 10 10 10 8 8 9.5 8.5 =284.5
moc 10 10 9.5 10 10 9.5 10 10 10 10 10 10 9.5 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 9.5 10 10 10 10 10 10 9.5 10 10 10 10 10 10 10 10 10 10 10 10 =300
pon 10 9.5 10 10 9.5 6 9 8 8.5 8.5 10 8.5 9.5 9 10 8 8 8 9 8 7.5 8 8 7.5 8 8.5 8.5 7.5 7 8 7.5 7 7 7.5 8 9 8.5 8.5 9.5 8 8.5 8 7 9.5 8.5 8 7 7 8 8 =251
ppe 10 10 9.5 9.5 9 10 10 10 9.5 9 10 10 9.5 9.5 10 8.5 9 9.5 9 10 10 9 9 8 10 10 10 10 8.5 10 9 10 10 9 10 9.5 10 10 10 10 10 10 8.5 9 9 9 10 9.5 9.5 10 =289.5
imp 10 10 9.5 10 10 10 10 10 10 10 10 10 10 10 9.5 10 10 10 10 9 9.5 10 9.5 9.5 9 10 10 10 10 10 9 10 10 9.5 9.5 10 10 10 9.5 9.5 10 10 10 10 10 9 8.5 9.5 9.5 8 =294
est 10 10 10 10 10 9 10 10 10 10 9.5 10 10 10 10 9 9 10 8.5 10 9.5 8 10 8.5 10 9 8 10 8.5 10 9.5 9.5 9.5 8.5 9.5 9.5 10 9 8 9.5 10 10 10 10 10 9.5 8 9 10 8.5 =287.5
uti 10 10 9.5 10 10 9 10 10 9.5 9.5 10 10 10 10 9 8.5 8.5 10 9 9 9.5 8 9.5 8.5 8.5 9.5 9 10 9.5 9 9 10 8.5 9 9 10 9.5 9.5 10 9.5 10 10 8 10 9 8.5 10 9 9 9 =283
vil 10 10 10 10 10 9 9.5 10 9.5 9.5 10 9.5 10 10 10 9 9.5 10 10 10 9.5 10 9.5 10 9 10 9.5 9 10 10 8 9.5 9 9.5 9.5 10 10 9.5 10 8 10 10 10 10 9.5 10 8 9.5 9.5 10 =292
imz 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 8.5 9.5 10 10 10 10 10 10 10 10 9.5 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 =299.5
bei 10 10 10 10 10 10 10 10 10 9.5 10 9.5 10 10 10 10 10 9.5 10 10 9.5 10 9.5 10 10 8.5 10 10 10 10 9.5 10 10 10 10 10 10 9.5 9.5 10 10 10 10 10 10 10 10 10 10 10 =299
tra 10 10 10 10 10 6 9 9 8.5 10 10 9 10 10 10 8.5 8.5 10 9.5 8 8 7 10 8.5 9 7 8.5 8 8 10 8 9.5 9 9 9 9 9 9.5 10 10 10 10 10 9 9.5 8.5 7.5 10 9 6.5 =275
man 10 10 10 10 10 9.5 10 10 10 10 10 10 10 10 10 9 10 10 10 10 9.5 9.5 10 10 10 9.5 10 10 10 10 9 9 10 9 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 =297.5"""),
}
FON = 'Notas: mapa de apuração publicado pelo Sambario, que credita o livro "Da Candelária à Apoteose", de Pérsio Gomyde Brasil, e o site da LIESA; transcrito da imagem e conferido linha a linha pela soma.'
fmt = lambda v: ("%g" % v).replace(".", ",")
nm = lambda s, ano: "Estácio de Sá" if s == "estacio-de-sa" and ano == 1996 else N[s]
for ano, a in A.items():
    n = a.get("n") or [1] * len(a["q"]); nx = len(a["x"]); desc = ano == 1996
    cl = json.load(open(f"{D}{ano}/classificacao.json")); E = {}; dif = []
    for l in a["d"].split("\n"):
        k, r = l.split(" ", 1); v, t = r.split(" ="); v = [float(x) for x in v.split()]; t = float(t); s = S[k]
        assert len(v) == sum(n) + nx, (ano, s, len(v)); i = 0; ns = []
        for m in n: ns.append(v[i:i + m]); i += m
        ex = v[i:]; tot = [sum(x) - (max(x) + min(x) if desc else 0) for x in ns]; soma = sum(tot) + sum(ex)
        if abs(soma - t) > .001: print("  SOMA", ano, s, soma, "mapa", t)
        of = float(str(cl[s]["pontos"]).replace(",", ".")); 
        if ano == 1974: soma -= 10; ex = []
        E[s] = dict(notas=ns, totais=tot, penalidade=0.0, total=of, posicao=cl[s]["pos"])
        if ex: E[s]["extras"] = ex
        if abs(soma - of) > .001: dif.append((s, of, soma)); E[s]["ajuste"] = round(of - soma, 2)
    assert set(E) == {k for k in cl if not k.startswith("_")}, ano
    print(ano, len(E), "difere do Galeria:", dif)
    j = iter(a["j"]); assert len(a["j"]) == sum(n), (ano, len(a["j"]), sum(n))
    o = {"_fonte": FON, "mapa": f"http://www.sambariocarnaval.com/index.php?sambando=mapa{ano}", "mapaNome": "Sambario, mapa de apuração", "quesitos": a["q"], "curtos": [C[q] for q in a["q"]], "desempate": [], "jurados": max(n), "regra": "descarte2" if desc else "soma"}
    if a["x"] and ano != 1974: o["extras"] = a["x"]
    notas = []
    if ano == 1974: notas.append("No mapa, todas as escolas receberam ainda 10 pontos de cronometragem, que não entram no total aqui, como na classificação do Galeria do Samba.")
    if dif: notas.append("A soma das notas publicadas no mapa não fecha com o total registrado no Galeria do Samba para " + ", ".join(nm(s, ano) for s, g, m in dif) + ". A diferença aparece na coluna “Ajuste”: pode ser correção não detalhada no mapa ou erro de transcrição na fonte.")
    if ano == 1972: notas.append("No mapa publicado, as colunas Bateria e Melodia são idênticas em todas as escolas, o que sugere uma coluna repetida por engano na fonte: leia as notas desses dois quesitos com cautela.")
    if notas: o["notaAjuste"] = " ".join(notas)
    o["nomes"] = {s: nm(s, ano) for s in E}; o["rebaixadas"] = []
    o["julgadores"] = [[q, [next(j) for _ in range(m)]] for q, m in zip(a["q"], n)]; o["julgadoresFonte"] = ["Sambario", o["mapa"]]
    o["escolas"] = dict(sorted(E.items(), key=lambda x: x[1]["posicao"]))
    if G: json.dump(o, open(f"{D}{ano}/apuracao.json", "w"), ensure_ascii=False, indent=1)
