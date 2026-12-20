SEG={
"1990":[("1990_01",3,"unidos-do-cabucu"),("1990_01",22,"academicos-de-santa-cruz"),("1990_01",48,"caprichosos-de-pilares"),("1990_01",68,"imperio-serrano"),("1990_01",92,"vila-isabel"),("1990_01",117,"beija-flor"),("1990_01",134,"salgueiro"),("1990_01",159,"portela"),("1990_01",178,None),
        ("1990_02",3,"lins-imperial"),("1990_02",31,"sao-clemente"),("1990_02",72,"mangueira"),("1990_02",97,"mocidade"),("1990_02",114,"estacio-de-sa"),("1990_02",139,"imperatriz-leopoldinense"),("1990_02",156,"unidos-da-tijuca"),("1990_02",184,"uniao-da-ilha"),("1990_02",208,None)],
"1991":[("1991_01",4,"grande-rio"),("1991_01",26,"lins-imperial"),("1991_01",42,"uniao-da-ilha"),("1991_01",70,"imperatriz-leopoldinense"),("1991_01",84,"beija-flor"),("1991_01",106,"mangueira"),("1991_01",136,"estacio-de-sa"),("1991_01",158,"sao-clemente"),("1991_01",191,None),
        ("1991_02",4,"viradouro"),("1991_02",22,"caprichosos-de-pilares"),("1991_02",42,"unidos-da-tijuca"),("1991_02",56,"portela"),("1991_02",76,"mocidade"),("1991_02",102,"salgueiro"),("1991_02",134,"vila-isabel"),("1991_02",148,"imperio-serrano"),("1991_02",165,None)],
}
def segs(ano):
    L=SEG[ano]; out=[]
    for (v,a,s),(v2,b,_) in zip(L,L[1:]):
        if s and v==v2: out.append((s,v,a,b-1))
    return out
