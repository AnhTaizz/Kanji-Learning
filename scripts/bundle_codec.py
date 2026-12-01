"""Lossless runtime packaging: object shapes are shared, canonical JSON stays readable."""
ENCODING='object-tuples-v1'
def encode(bundle):
    shapes=[];index={}
    def visit(value):
        if isinstance(value,dict):
            shape=tuple(value.keys())
            if shape not in index:index[shape]=len(shapes);shapes.append(list(shape))
            return [index[shape]]+[visit(v) for v in value.values()]
        if isinstance(value,list):return [-1]+[visit(v) for v in value]
        return value
    data=visit(bundle)
    return {'encoding':ENCODING,'shapes':shapes,'data':data}
def decode(packed):
    if packed.get('encoding')!=ENCODING:return packed
    def visit(value):
        if not isinstance(value,list):return value
        if value[0]==-1:return [visit(v) for v in value[1:]]
        keys=packed['shapes'][value[0]]
        if len(keys)!=len(value)-1:raise ValueError('Invalid object tuple')
        return {key:visit(v) for key,v in zip(keys,value[1:])}
    return visit(packed['data'])
