#!/usr/bin/env python3
"""정모 자리 이름 자료 만들기 2/2: build-near-1.py 가 뽑은 것을 작은 조각(public/geo/near/)으로 나눈다. 읽는 쪽은 ui-src/meet-near.js."""
import sys,pickle,re,json,math,gzip,os,shutil,collections
B,L,P=pickle.load(open(sys.argv[1],'rb'));SITE=sys.argv[2];OUT=SITE+'/public/geo/near'
ST=json.load(open(sys.argv[3]))['st']
U=100000;RES={'apartments','residential','dormitory','house','detached','semidetached_house','terrace','bungalow'}
DONG=re.compile(r'^(.*?)\s*(?:제\s*)?(\d{1,4}|[A-Za-z]|[가나다라마바사아자차카타파하])\s*동$')
BAD=re.compile(r'공사|예정|철거|폐쇄|폐건물|재건축|재개발|미개통|건설\s*현장|가칭|^\W*$|^[\d\s,~\-./]+$')
GEN=re.compile(r'^(본관|별관|신관|구관|후관|전관|동관|서관|남관|북관|체육관|강당|급식실|급식소|식당|기숙사|생활관|관리동|관리실|관리사무소|경비실|정문|후문|상가|상가동|주차장|지하주차장|주차타워|노인정|경로당|어린이집|유치원|커뮤니티센터|주민공동시설|화장실|창고|온실|사무실|사무동|교무동|교사동|도서관|학생회관|대강당|[A-Za-z0-9가-힣]{1,2}동|제?\d+(공학관|강의동|관|호관|공장)|[A-Z]\d*)$')
HOME=re.compile(r'^(.*[^가-힣])?(우리|저희|내|내이|제|나의|울|친구|부모님|언니|오빠|누나|동생|회원)(님|이|들)?(네|의)? ?(집|자취방|원룸|투룸|오피스텔|빌라|아파트|숙소|방)([^가-힣].*)?$|^집|^자취|^(원룸|본가)$') # 서버가 「누구의 집」으로 보고 막는 이름
def cl(s):
    s=s.replace('\u200b','').split(';')[0];s=re.sub(r'\(\(.*?\)\)|\([^()]*[A-Za-z]{3}[^()]*\)','',s);s=re.sub(r'\s*\([^)]*\)\s*$','',s)
    s=re.sub(r'\s*[·ㆍ・]\s*',',',s).replace('_',' ').split('|')[0].rstrip('\\');s=re.sub(r'\s+',' ',s).strip()
    return '' if len(s)>34 or HOME.search(s) else s
def dp(R,t):
    if len(R)<5:return R
    k=math.cos(math.radians(R[0][0]));Q=[(a*111200,g*111200*k) for a,g in R];keep=[0]*len(R);keep[0]=keep[-1]=1;m=max(range(len(R)),key=lambda i:(Q[i][0]-Q[0][0])**2+(Q[i][1]-Q[0][1])**2);keep[m]=1;S=[(0,m),(m,len(R)-1)]
    while S:
        i,j=S.pop()
        if j-i<2:continue
        (a,b),(c,d)=Q[i],Q[j];n=math.hypot(c-a,d-b) or 1e-9;w,z=0,0
        for q in range(i+1,j):
            e=abs((c-a)*(Q[q][1]-b)-(d-b)*(Q[q][0]-a))/n
            if e>w:w,z=e,q
        if w>t:keep[z]=1;S+=[(i,z),(z,j)]
    return [r for r,x in zip(R,keep) if x]
def bb(R):a=[p[0] for p in R];g=[p[1] for p in R];return min(a),min(g),max(a),max(g)
def inn(R,y,x):
    c=0;j=len(R)-1
    for i in range(len(R)):
        yi,xi=R[i];yj,xj=R[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi:c^=1
        j=i
    return c
area=lambda b:(b[2]-b[0])*(b[3]-b[1])
class Grid:
    def __init__(s,I,c=.005):
        s.c=c;s.g=collections.defaultdict(list);s.I=I
        for i,(n,R,b) in enumerate(I):
            for y in range(int(b[0]/c),int(b[2]/c)+1):
                for x in range(int(b[1]/c),int(b[3]/c)+1):s.g[y,x].append(i)
    def at(s,y,x):
        o=[i for i in s.g.get((int(y/s.c),int(x/s.c)),()) if (lambda b:b[0]<=y<=b[2] and b[1]<=x<=b[3])(s.I[i][2]) and inn(s.I[i][1],y,x)]
        return s.I[min(o,key=lambda i:area(s.I[i][2]))][0] if o else ''
C=[(cl(n),R,bb(R)) for k,n,_,R in L if k=='r' and n and not BAD.search(n)];C=[c for c in C if c[0] and c[2][2]-c[2][0]<.03 and c[2][3]-c[2][1]<.03 and not re.search(r'마을$|동$|리$|지구$',c[0])]
S=[(cl(n),R,bb(R)) for k,n,_,R in L if k=='s'];GC=Grid(C);GS=Grid(S)
F=[] # (종류, 이름, 동, 테두리)
st=collections.Counter()
for b,nm,ref,hn,hm,un,sr,ho,R in B:
    nm=cl(nm);b0=bb(R);y,x=(b0[0]+b0[2])/2,(b0[1]+b0[3])/2;m=DONG.match(nm);d='';own=nm
    if m:own,d=m[1].strip(),m[2]
    elif re.fullmatch(r'\d{2,4}',nm):own,d='',nm
    if not d:
        for s in(hm,un):
            q=DONG.match(cl(s))
            if q:d=q[2];own=own or q[1].strip();break
    if not d and re.fullmatch(r'\d{1,4}|[A-Z]',ref.strip()):d=ref.strip()
    if BAD.search(own) or re.fullmatch(r'아파트|빌라|주택|연립|다세대|원룸',own):own=''
    if ho:
        F.append(('h',own or '',"",R));st['숙소']+=1;continue
    c=GC.at(y,x)
    if b in RES or (d and c):
        n=own or c
        if not own and hm and not BAD.search(hm) and not DONG.match(hm) and hm!=d:n=n or cl(hm)
        if c and own and GEN.match(own):n,d=c,d
        F.append(('a',n,d if n else '',R) if n else ('r','','',R));st['집 '+('이름과 동' if n and d else '이름' if n else '이름 없음')]+=1;continue
    if not own or BAD.search(own):continue
    if GEN.match(own) or GEN.match(nm):
        p=c or GS.at(y,x)
        if not p:st['흔한 이름 뺌']+=1;continue
        own=p+' '+nm if p not in nm else nm
    elif d:own=nm
    F.append(('b',own,'',R));st['건물']+=1
for k,n,t,R in L:
    n=cl(n)
    if not n and k!='h':continue
    if k=='h':F.append(('h',n,'',R))
    elif k in'gs' and n and not BAD.search(n) and not re.fullmatch(r'놀이터|어린이놀이터|공원|운동장|테니스장|축구장|농구장|족구장|배드민턴장|풋살장|게이트볼장|잔디밭|화단|정원',n):F.append(('g',n,'',R))
for c in C:F.append(('c',c[0],'',c[1]))
PT=[]
for k,ref,nm,y,x in P:
    if k=='x':
        q=min(ST,key=lambda s:(s[1]-y)**2+((s[2]-x)*.79)**2);D=math.hypot((q[1]-y)*111200,(q[2]-x)*88300);r=re.search(r'\d+(-\d+)?',ref or nm)
        if r and D<450:PT.append(('x',f"{q[0].replace('·',',')} {r[0]}번 출구",y,x))
    elif cl(nm) and not BAD.search(nm):PT.append((k,cl(nm),y,x))
print(dict(st),collections.Counter(f[0] for f in F),len(PT))
AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def num(v):
    v=(v<<1)^(v>>63) if v<0 else v<<1;o=''
    while v>=32:o+=AL[32|(v&31)];v>>=5
    return o+AL[v]
def enc(R,oy,ox):
    o='';py=px=0
    for a,g in R:
        y,x=round(a*U)-oy,round(g*U)-ox;o+=num(y-py)+num(x-px);py,px=y,x
    return o
Q=[]
for k,n,d,R in F:
    b=bb(R);s=max(b[2]-b[0],b[3]-b[1]);R=dp(R,1.3 if k in'ahbr' else 4 if s<.02 else 25)
    if R[0]==R[-1]:R=R[:-1]
    if len(R)>2:Q.append((k,n,d,R,b))
M=.0006
def tile(I,J,y,x,z):
    oy,ox=round(y*U),round(x*U);N={};o=dict(o=[oy,ox],n=[],c=[],a=[],r=[],h=[],b=[],g=[],p=[])
    def ni(n):
        if n not in N:N[n]=len(o['n']);o['n'].append(n)
        return N[n]
    for k,n,d,R,b in I:
        e=enc(R,oy,ox);o[k].append(e if k=='r' else [ni(n),d,e] if k=='a' else [ni(n) if n else -1,e])
    for k,n,a,g in J:o['p'].append([k,ni(n),round(a*U)-oy,round(g*U)-ox])
    return json.dumps(o,ensure_ascii=False,separators=(',',':'))
shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT);W=[];tot=[0,0]
def go(I,J,y,x,z):
    I=[f for f in I if f[4][2]>y-M and f[4][0]<y+z+M and f[4][3]>x-M and f[4][1]<x+z+M];J=[p for p in J if y-M<p[2]<y+z+M and x-M<p[3]<x+z+M]
    if not I and not J:return
    s=tile(I,J,y,x,z);g=len(gzip.compress(s.encode(),6))
    if g>40000 and z>.026:
        h=z/2
        for a in(0,1):
            for b in(0,1):go(I,J,y+a*h,x+b*h,h)
        return
    k={.2:'a',.1:'b',.05:'c',.025:'d'}[round(z,3)]+str(round(y*40))+'_'+str(round(x*40));open(f'{OUT}/{k}.json','w').write(s);W.append((k,g,len(s)));tot[0]+=g;tot[1]+=len(s)
for y in range(165,195):
    for x in range(620,660):go(Q,PT,y/5,x/5,.2)
json.dump([w[0] for w in W],open(OUT+'/index.json','w'),separators=(',',':'))
W.sort(key=lambda w:-w[1]);print('조각',len(W),'압축 MB',tot[0]/1e6,'그대로 MB',tot[1]/1e6,'가장 큰 KB',[(w[0],w[1]//1000) for w in W[:5]],'가운데',W[len(W)//2][1]//1000,'목록',os.path.getsize(OUT+'/index.json'))
