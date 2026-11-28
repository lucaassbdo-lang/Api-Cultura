"""Monta o site a partir dos arquivos desta pasta.
Uso (dentro de fonte/):  npm install  &&  python3 build.py
Gera ../index.html (minificado), ../mesa-livre.html e ../palco.html."""
import os, subprocess
d = os.path.dirname(os.path.abspath(__file__)) + '/'
raiz = os.path.dirname(os.path.dirname(d + 'x')) + '/'
raiz = os.path.abspath(d + '..') + '/'
rd = lambda f: open(d + f, encoding='utf-8').read()
wr = lambda p, t: open(p, 'w', encoding='utf-8').write(t)

app = rd('app.js').rstrip()
assert app.endswith('}')
js = (rd('data.js') + '\n' + rd('motor.js') + '\n' + rd('mesa.js') + '\n' + app[:-1] + '\n'
      + ''.join(rd(f) + '\n' for f in ['extra.js', 'extra2.js', 'extra3.js', 'extra4.js', 'extra5.js', 'extra6.js', 'calc.js']) + '\n}')
wr(d + '_dev.html', rd('shell.html').replace('/*CSS*/', rd('style.css')).replace('/*JS*/', js))
wr(raiz + 'mesa-livre.html', rd('mesa-livre.src.html').replace('/*MESA*/', rd('mesa.js')))
wr(raiz + 'palco.html', rd('palco.src.html').replace('/*MESA*/', rd('mesa.js')))
subprocess.run(['node', d + 'minificar.mjs'], check=True)
