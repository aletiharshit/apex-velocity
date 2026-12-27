"""Convert Bacinger GeoJSON into independent local, resampled race paths."""
import math,json,sys,hashlib
from pathlib import Path
from bisect import bisect_right
source=Path(sys.argv[1]).read_bytes()
tracks={x['properties']['id']:x for x in json.loads(source)['features']}
out=Path('apps/client/public/circuits')
out.mkdir(parents=True,exist_ok=True)
# Separate ODbL extract, © OpenStreetMap contributors.
import xml.etree.ElementTree as ET
osm=ET.parse(sys.argv[2])
nodes={n.get('id'):[float(n.get('lon')),float(n.get('lat'))] for n in osm.findall('node')}
route=[]
for wid in [188020620,188020619,169886195,188020614,188020617,188020613]:
 part=[nodes[n.get('ref')] for n in osm.find(f"way[@id='{wid}']").findall('nd')]
 assert not route or route[-1]==part[0]
 route+=part[1:] if route else part
route=route[127:-1]+route[:128]
tracks['in-buddh']={'properties':{'length':5125},'geometry':{'coordinates':route}}
rows="""in-buddh|Buddh International|India|Asia|16|4|yamuna
gb-1948|Silverstone|United Kingdom|Europe|18|3|meadow
mc-1929|Monaco|Monaco|Europe|19|5|harbour|Street
be-1925|Spa-Francorchamps|Belgium|Europe|19|5|ardenne
it-1922|Monza|Italy|Europe|11|3|woodland
it-1953|Imola|Italy|Europe|19|4|park
at-1969|Red Bull Ring|Austria|Europe|10|2|alpine
hu-1986|Hungaroring|Hungary|Europe|14|4|valley
nl-1948|Zandvoort|Netherlands|Europe|14|4|dunes
es-1991|Barcelona-Catalunya|Spain|Europe|16|3|scrub|Historical
de-1927|Nürburgring GP|Germany|Europe|15|4|forest
de-1932|Hockenheimring|Germany|Europe|17|3|stadium
fr-1969|Paul Ricard|France|Europe|15|3|stripes
pt-2008|Algarve|Portugal|Europe|15|4|coastal
it-1914|Mugello|Italy|Europe|15|4|tuscany
jp-1962|Suzuka|Japan|Asia|18|5|bridge
cn-2004|Shanghai|China|Asia|16|4|metropolis
sg-2008|Marina Bay|Singapore|Asia|19|5|skyline|Street
bh-2002|Bahrain|Bahrain|Middle East|15|3|desert
sa-2021|Jeddah Corniche|Saudi Arabia|Middle East|27|5|corniche|Street
ae-2009|Yas Marina|United Arab Emirates|Middle East|16|3|marina
qa-2004|Lusail|Qatar|Middle East|16|3|sand
my-1999|Sepang|Malaysia|Asia|15|4|tropic
tr-2005|Istanbul Park|Türkiye|Asia|14|4|plateau
az-2016|Baku City|Azerbaijan|Asia|20|5|oldtown|Street
us-2012|Circuit of the Americas|United States|Americas|20|4|texas
us-2023|Las Vegas Strip|United States|Americas|17|4|neon|Street
us-2022|Miami|United States|Americas|19|4|palm|Street
ca-1978|Gilles Villeneuve|Canada|Americas|14|4|island
br-1940|Interlagos|Brazil|Americas|15|4|urban
au-1953|Albert Park|Australia|Oceania|14|3|lake|Street
mx-1962|Hermanos Rodríguez|Mexico|Americas|17|4|arena
za-1961|Kyalami|South Africa|Africa|16|4|highveld""".splitlines()
entries=[]
def sample(p,n):
    p=p+[p[0]]
    lens=[0]
    for a,b in zip(p,p[1:]):lens.append(lens[-1]+math.dist(a,b))
    for j in range(n):
        d=j*lens[-1]/n
        i=bisect_right(lens,d)-1
        f=(d-lens[i])/(lens[i+1]-lens[i])
        yield tuple(a+(b-a)*f for a,b in zip(p[i],p[i+1]))
for row in rows:
    id,name,country,region,turns,diff,theme,*kind=row.split('|')
    src=tracks[id];length=src['properties']['length']
    coords=src['geometry']['coordinates']
    lon,lat=coords[0][:2]
    pts=[((x-lon)*111195*math.cos(math.radians(lat)),(y-lat)*111195) for x,y,*_ in coords]
    assert math.dist(pts[0],pts[-1])<3
    # these source paths were digitised in reverse order
    if id in ('fr-1969','sg-2008'):pts.reverse()
    cw=sum(a*d-b*c for (a,b),(c,d) in zip(pts,pts[1:]))<0
    n=round(length/16)*8
    p=list(sample(pts[:-1],n))
    # Compact smoothing kernel over the evenly sampled source, interpolated by the mesh.
    for _ in range(5):
        p=[tuple((a+2*b+c)/4 for a,b,c in zip(p[i-1],v,p[(i+1)%n])) for i,v in enumerate(p)]
    p=list(sample(p,n))
    angle=math.atan2(p[7][0]-p[0][0],p[7][1]-p[0][1])
    scale=length/sum(math.dist(v,p[i-1]) for i,v in enumerate(p))
    a,b=scale*math.cos(angle),scale*math.sin(angle)
    xy=[(a*(x-p[0][0])-b*(y-p[0][1]),b*(x-p[0][0])+a*(y-p[0][1])) for x,y in p]
    data=json.dumps([dict(x=round(x,3),z=round(z,3)) for x,z in xy],separators=(',',':'))
    rev=hashlib.sha256(data.encode()).hexdigest()[:10]
    (out/(id+'.json')).write_text(data)
    xs,zs=zip(*[(x,-z) for x,z in xy]);w=max(xs)-min(xs);h=max(zs)-min(zs);pad=max(w,h)*.09
    view=' '.join(str(round(x)) for x in (min(xs)-pad,min(zs)-pad,w+2*pad,h+2*pad))
    points=' '.join(f'{x:.0f},{-z:.0f}' for x,z in xy[::max(1,n//125)])
    flag=''.join(chr(127397+ord(c)) for c in id[:2].upper())
    entries.append(dict(id=id,name=name,country=country,region=region,turns=int(turns),difficulty=int(diff),theme=theme,type=kind[0] if kind else 'Permanent',metres=length,direction='Clockwise' if cw else 'Counterclockwise',version='Geo '+rev,flag=flag,view=view,points=points,origin=[lon,lat]))
Path('packages/track-system/generated.ts').write_text('export const maps='+json.dumps(entries,ensure_ascii=True,indent=1)+'\n')
print(len(entries),hashlib.sha256(source).hexdigest())
