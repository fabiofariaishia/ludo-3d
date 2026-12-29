"""Reduz os PNGs das capturas a uma paleta de 256 cores. Uso: python scripts/compactar-capturas.py [prefixos]"""
import sys
from pathlib import Path
from PIL import Image

pasta = Path(__file__).resolve().parent.parent / 'docs' / 'telas'
for arquivo in pasta.glob('*.png'):
    if len(sys.argv) > 1 and not arquivo.name.startswith(tuple(sys.argv[1:])):
        continue
    imagem = Image.open(arquivo)
    if imagem.mode != 'P':
        imagem.convert('RGB').quantize(colors=256, method=Image.Quantize.MEDIANCUT).save(arquivo, optimize=True)
