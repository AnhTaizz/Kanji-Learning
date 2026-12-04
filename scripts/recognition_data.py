"""Deterministic KanjiVG cubic sampling for the lazy recognition index; no browser/network."""
import base64,hashlib,json,math,re
from pathlib import Path
POINTS=12
SUBDIVISIONS=32
TOKEN=re.compile(r'[MmCcSs]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?')

def sample_path(d):
    if re.sub(r'[MmCcSs0-9eE+.,\s-]','',d):raise ValueError('Recognition sampler requires reviewed M/C/S source paths')
    tokens=TOKEN.findall(d);i=0;command=None;point=(0.,0.);previous_control=None;points=[]
    def take(count):
        nonlocal i
        values=list(map(float,tokens[i:i+count]));i+=count
        if len(values)!=count:raise ValueError('Incomplete SVG segment')
        return values
    while i<len(tokens):
        if tokens[i].isalpha():command=tokens[i];i+=1
        relative=command.islower();base=point
        def xy(values):return (values[0]+(base[0] if relative else 0),values[1]+(base[1] if relative else 0))
        if command.upper()=='M':
            point=xy(take(2));points.append(point);previous_control=None
            # The pinned source has one move per stroke; implicit line commands are rejected.
            if i<len(tokens) and not tokens[i].isalpha():raise ValueError('Unreviewed implicit line after move')
        elif command.upper() in ['C','S']:
            if command.upper()=='C':
                values=take(6);a=xy(values[:2]);b=xy(values[2:4]);end=xy(values[4:])
            else:
                values=take(4);a=(2*point[0]-previous_control[0],2*point[1]-previous_control[1]) if previous_control else point;b=xy(values[:2]);end=xy(values[2:])
            start=point
            for step in range(1,SUBDIVISIONS+1):
                t=step/SUBDIVISIONS;u=1-t
                points.append(tuple(u*u*u*start[axis]+3*u*u*t*a[axis]+3*u*t*t*b[axis]+t*t*t*end[axis] for axis in [0,1]))
            point=end;previous_control=b
        else:raise ValueError('Unsupported SVG command')
    return points

def resample(points):
    lengths=[0.]
    for a,b in zip(points,points[1:]):lengths.append(lengths[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    result=[];index=1
    for step in range(POINTS):
        distance=lengths[-1]*step/(POINTS-1)
        while index<len(points)-1 and lengths[index]<distance:index+=1
        span=lengths[index]-lengths[index-1];t=(distance-lengths[index-1])/span if span else 0
        result.append(tuple(points[index-1][axis]+t*(points[index][axis]-points[index-1][axis]) for axis in [0,1]))
    return result

def generate(bundle):
    canonical={r['id'] for r in bundle['records']};eligible=set()
    for glyph in bundle['graph']['glyphs']:
        if glyph['rootNodeId'] not in canonical:continue
        for o in glyph['occurrences']:
            if o['id']!=glyph['rootOccurrenceId'] and o['element'] and not (o['partial'] or o['incompleteParts'] or o.get('selfElementSubset')):eligible.add(o['physicalNodeId'] or o['nodeId'])
    templates=[]
    for glyph in bundle['graph']['glyphs']:
        if any(s.get('transforms') for s in glyph['strokes']):raise ValueError('New SVG transforms need sampler review')
        lines=[sample_path(s['d']) for s in glyph['strokes']];points=[p for line in lines for p in line]
        min_x=min(x for x,y in points);max_x=max(x for x,y in points);min_y=min(y for x,y in points);max_y=max(y for x,y in points)
        scale=max(max_x-min_x,max_y-min_y);offset_x=(scale-(max_x-min_x))/2;offset_y=(scale-(max_y-min_y))/2
        sampled=[resample(line) for line in lines]
        raw=bytes(max(0,min(255,int(((p[axis]-(min_x if axis==0 else min_y)+(offset_x if axis==0 else offset_y))/scale)*255+.5))) for line in sampled for p in line for axis in [0,1])
        templates.append({'id':glyph['rootNodeId'],'glyphId':glyph['id'],'character':glyph['character'],'strokeCount':len(lines),'componentEligible':glyph['rootNodeId'] in eligible,'points':base64.b64encode(raw).decode('ascii'),'sha256':hashlib.sha256(raw).hexdigest()})
    return {'schemaVersion':1,'algorithm':'kanjivg-distance-v1','sourceId':'kanjivg','sourceCommit':bundle['sources']['kanjivg']['version'],'pointsPerStroke':POINTS,'subdivisionsPerCubic':SUBDIVISIONS,'quantization':255,'license':'CC-BY-SA-4.0 adaptations; KanjiVG source CC-BY-SA-3.0','note':'Approximate cubic arc sampling, normalized and quantized to 8-bit coordinates. Raw SVG paths and evidence remain in canonical data. Not human handwriting.','templates':templates}

def write(root,bundle):
    result=generate(bundle)
    (root/'data/recognition-templates.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
    return result

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1];write(root,json.loads((root/'data/kanji.json').read_text(encoding='utf8')))
