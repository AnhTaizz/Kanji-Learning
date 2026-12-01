"""Lossless runtime packaging: object shapes are shared, canonical JSON stays readable."""
import collections
import json
ENCODING='object-tuples-strings-v2'
def encode(bundle):
    shapes=[];index={}
    counts=collections.Counter()
    def count(value):
        if isinstance(value,str):counts[value]+=1
        elif isinstance(value,list):
            for item in value:count(item)
        elif isinstance(value,dict):
            for item in value.values():count(item)
    count(bundle)
    strings=[s for s,n in counts.items() if (n-1)*len(json.dumps(s,ensure_ascii=False).encode('utf8'))>12*n+8]
    string_index={s:i for i,s in enumerate(strings)}
    def visit(value):
        if isinstance(value,str):return [-2,string_index[value]] if value in string_index else value
        if isinstance(value,dict):
            shape=tuple(value.keys())
            if shape not in index:index[shape]=len(shapes);shapes.append(list(shape))
            return [index[shape]]+[visit(v) for v in value.values()]
        if isinstance(value,list):return [-1]+[visit(v) for v in value]
        return value
    data=visit(bundle)
    return {'encoding':ENCODING,'shapes':shapes,'strings':strings,'data':data}
def decode(packed):
    if packed.get('encoding') not in [ENCODING,'object-tuples-v1']:return packed
    def visit(value):
        if not isinstance(value,list):return value
        if value[0]==-2:
            if len(value)!=2 or type(value[1]) is not int or value[1]<0 or value[1]>=len(packed.get('strings',[])):raise ValueError('Invalid string reference')
            return packed['strings'][value[1]]
        if value[0]==-1:return [visit(v) for v in value[1:]]
        keys=packed['shapes'][value[0]]
        if len(keys)!=len(value)-1:raise ValueError('Invalid object tuple')
        return {key:visit(v) for key,v in zip(keys,value[1:])}
    return visit(packed['data'])
