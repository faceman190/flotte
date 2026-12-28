import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *
leer(); arm,T=figur(['frisur_undercut','brauen_dicht']); studio()
arm.show_in_front=False
for w in (0,90,180): bild(HIER+'/aus/k%d.jpg'%w,w,samples=32)
