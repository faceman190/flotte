import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *
leer(); arm,T=figur(['bart_vollbart_kurz']); 
for k,o in T.items(): print(k,[b.name for b in o.data.shape_keys.key_blocks][:60] if o.data.shape_keys else None)
