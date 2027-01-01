# 정모 자리 이름 자료 만들기 1/2: OpenStreetMap(ODbL)에서 건물 모양, 이름, 동 번호, 단지 테두리, 역 출구를 뽑는다(말씀 529).
# 쓰기: python3.12 build-near-1.py south-korea-latest.osm.pbf 뽑은것.pkl   (pip: osmium. 2분쯤)
# 이어서: python3.12 build-near-2.py 뽑은것.pkl <site 폴더> <site 폴더>/ui/data/cs8.json   → public/geo/near/ (1분쯤)
import sys,time,pickle,collections
import osmium
F=sys.argv[1];t0=time.time();B=[];L=[];P=[]
C=collections.Counter();HO={'hotel','motel','guest_house','hostel','apartment','chalet'}
K=('building','landuse','residential','leisure','tourism','amenity','place','natural')
for o in osmium.FileProcessor(F).with_locations().with_areas(osmium.filter.KeyFilter(*K)).with_filter(osmium.filter.KeyFilter(*K,'railway','shop','office')):
    t=o.tags;nm=t.get('name:ko') or t.get('name') or ''
    if o.is_node():
        ll=(round(o.location.lat,5),round(o.location.lon,5))
        if t.get('railway')=='subway_entrance':P.append(('x',t.get('ref') or '',nm,*ll))
        elif nm and (t.get('tourism') in HO):P.append(('h','',nm,*ll))
        elif nm and (t.get('building') or t.get('amenity') in('townhall','library','hospital','community_centre','police','fire_station','school','university','kindergarten','theatre','post_office','place_of_worship') or t.get('tourism') in('museum','attraction','gallery') or t.get('shop') in('mall','department_store','supermarket') or t.get('leisure')=='sports_centre' or t.get('office')):P.append(('p','',nm,*ll))
        continue
    if not o.is_area():continue
    b=t.get('building') or '';lu=t.get('landuse') or ''
    try:R=max(([(round(n.lat,6),round(n.lon,6)) for n in r] for r in o.outer_rings()),key=len)
    except Exception:continue
    if b and b!='no':
        C['b:'+b]+=1
        ref=t.get('ref') or '';hn=t.get('addr:housenumber') or '';hm=t.get('addr:housename') or '';un=t.get('addr:unit') or t.get('addr:block') or '';al=t.get('alt_name') or t.get('official_name') or ''
        ho=1 if (t.get('tourism') in HO or b=='hotel') else 0
        if nm or ref or hm or un or ho or b in('apartments','residential','dormitory'):B.append((b,nm,ref,hn,hm,un,t.get('addr:street') or '',ho,R))
    elif lu in('residential',) or t.get('residential'):L.append(('r',nm,t.get('residential') or '',R))
    elif nm and (t.get('leisure') in('park','sports_centre','stadium','track','pitch','garden','nature_reserve','recreation_ground') or lu=='recreation_ground' or t.get('place')=='square' or t.get('natural')=='beach'):L.append(('g',nm,t.get('leisure') or lu or t.get('place') or 'beach',R))
    elif t.get('tourism') in HO:L.append(('h',nm,'',R))
    elif nm and t.get('amenity') in('school','university','hospital','college'):L.append(('s',nm,t.get('amenity'),R))
pickle.dump((B,L,P),open(sys.argv[2],'wb'));print(round(time.time()-t0),'초',len(B),len(L),len(P),C.most_common(20))
