#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (960x540) do ARA 673.

Cena: jardim/horta regado por dados — canteiros de terra com mudas
(altura proporcional aos valores reais da demo), plaquinhas de
madeira com nome/valor e o regador despejando a atualização. No GIF,
o regador atravessa a cena pingando e as mudas crescem em 14 quadros.
Só PIL + fontes DejaVu do sistema; determinístico.
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ASSETS = os.path.join(RAIZ, "assets")
W, H = 960, 540

SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_R = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"


def fonte(caminho, tamanho):
    return ImageFont.truetype(caminho, tamanho)


# (nome, valor final da demo, unidade, cor da muda) — 8 mudas em cena
MUDAS = [
    ("tomate_kg", 18.5, "kg", (74, 124, 58)),
    ("alface_kg", 9.2, "kg", (93, 148, 72)),
    ("cenoura_kg", 7.3, "kg", (201, 123, 45)),
    ("total_horta", 35, "kg", (74, 124, 58)),
    ("laranja_kg", 22.4, "kg", (201, 123, 45)),
    ("banana_kg", 15.6, "kg", (216, 176, 58)),
    ("total_geral", 73, "kg", (74, 124, 58)),
    ("chuva_mm", 12.8, "mm", (58, 107, 140)),
]
MAXIMO = 100.0


def fmt(n):
    return ("%g" % n).replace(".", ",")


def muda(d, x, solo, valor, cor, crescimento):
    altura = int((26 + (valor / MAXIMO) * 150) * crescimento)
    topo = solo - altura
    d.line([x, solo, x, topo], fill=cor, width=5)
    for lado, frac in ((-1, 0.45), (1, 0.65)):
        cy = solo - int(altura * frac)
        d.ellipse([x + lado * 26 - 15, cy - 8, x + lado * 26 + 15, cy + 8], fill=cor)
    d.ellipse([x - 9, topo - 9, x + 9, topo + 9], fill=(232, 161, 58),
              outline=(201, 123, 45), width=3)
    d.text((x, topo - 24), fmt(valor), font=fonte(MONO_B, 15),
           fill=(51, 64, 31), anchor="mm")


def regador(d, cx, cy, inclinacao):
    """Regador simplificado: corpo, bico com crivo, alças."""
    dx = int(math.sin(inclinacao) * 30)
    d.polygon([(cx - 52, cy + 26), (cx - 96, cy - 22 + dx // 2),
               (cx - 82, cy - 34 + dx // 2), (cx - 38, cy + 6)],
              fill=(122, 139, 111), outline=(76, 90, 68))
    d.ellipse([cx - 104, cy - 44 + dx // 2, cx - 76, cy - 16 + dx // 2],
              fill=(147, 164, 135), outline=(76, 90, 68), width=3)
    d.rounded_rectangle([cx - 46, cy - 34, cx + 44, cy + 48], radius=8,
                        fill=(143, 163, 130), outline=(76, 90, 68), width=3)
    d.rectangle([cx - 46, cy - 4, cx + 44, cy + 8], fill=(107, 125, 96))
    d.arc([cx + 26, cy - 30, cx + 84, cy + 34], start=-80, end=90,
          fill=(76, 90, 68), width=7)
    d.arc([cx - 34, cy - 66, cx + 34, cy - 6], start=180, end=360,
          fill=(76, 90, 68), width=7)
    d.ellipse([cx - 12, cy + 16, cx + 12, cy + 40], fill=(232, 161, 58),
              outline=(201, 123, 45), width=3)


def cena(quadro=13, total=14):
    img = Image.new("RGB", (W, H), (238, 240, 216))
    d = ImageDraw.Draw(img)
    for x in range(0, W, 64):  # cerca de ripas ao fundo
        d.rectangle([x + 6, 118, x + 30, 300], fill=(214, 196, 160),
                    outline=(188, 168, 128))
    d.rectangle([0, 168, W, 182], fill=(198, 176, 138))
    # placa de madeira do título
    d.rounded_rectangle([W // 2 - 320, 22, W // 2 + 320, 104], radius=8,
                        fill=(169, 124, 70), outline=(125, 90, 46), width=4)
    d.text((W // 2, 52), "ARA 673 · Planilha Viva", font=fonte(SERIF, 31),
           fill=(255, 248, 230), anchor="mm")
    d.text((W // 2, 84), "um jardim regado por dados — cada célula é uma muda",
           font=fonte(SERIF_R, 16), fill=(255, 240, 210), anchor="mm")

    t = quadro / max(total - 1, 1)
    crescimento = 0.35 + 0.65 * t
    solo = 428
    # canteiro de terra com moldura
    d.rounded_rectangle([36, solo, W - 36, 496], radius=10, fill=(110, 79, 46),
                        outline=(138, 109, 59), width=7)
    for i in range(60):
        x = 52 + (i * 149) % (W - 104)
        y = solo + 14 + (i * 37) % 44
        d.ellipse([x, y, x + 6, y + 4], fill=(84, 60, 34))

    passo = (W - 160) // len(MUDAS)
    for i, (nome, valor, unidade, cor) in enumerate(MUDAS):
        x = 96 + i * passo
        muda(d, x, solo + 6, valor, cor, crescimento)
        # plaquinha de madeira espetada
        d.rectangle([x - 3, solo + 8, x + 3, solo + 22], fill=(138, 109, 59))
        d.rounded_rectangle([x - 52, solo + 20, x + 52, solo + 58], radius=4,
                            fill=(201, 168, 106), outline=(138, 109, 59), width=2)
        d.text((x, solo + 32), nome, font=fonte(MONO, 11.5),
               fill=(74, 58, 30), anchor="mm")
        d.text((x, solo + 49), f"{fmt(valor)} {unidade}",
               font=fonte(MONO_B, 13), fill=(74, 58, 30), anchor="mm")

    d.rounded_rectangle([52, solo - 36, 252, solo - 6], radius=5,
                        fill=(169, 124, 70), outline=(125, 90, 46), width=3)
    d.text((152, solo - 21), "canteiro da demo",
           font=fonte(SERIF, 15), fill=(255, 248, 230), anchor="mm")
    # regador atravessa pingando sobre as mudas
    rx = int(150 + t * (W - 300))
    ry = 196 - int(18 * math.sin(t * math.pi))
    regador(d, rx, ry, t)
    if 0 < quadro < total - 1:
        for k in range(9):
            gx = rx - 96 - (k % 3) * 22
            gy = ry + 6 + ((quadro * 17 + k * 29) % 120)
            d.ellipse([gx - 4, gy, gx + 4, gy + 11], fill=(58, 107, 140))

    d.text((W // 2, 518),
           "14 células · 5 fórmulas · 4 regas · total_geral 73 kg = 73% da meta · demo simulada, offline",
           font=fonte(MONO, 13), fill=(107, 98, 72), anchor="mm")
    return img


def main():
    os.makedirs(ASSETS, exist_ok=True)
    cena(13).save(os.path.join(ASSETS, "print.png"))
    quadros = [cena(i) for i in range(14)]
    quadros[0].save(
        os.path.join(ASSETS, "demo.gif"),
        save_all=True,
        append_images=quadros[1:],
        duration=150,
        loop=0,
    )
    print("assets/print.png e assets/demo.gif (960x540, 14 quadros) gerados")


if __name__ == "__main__":
    main()
