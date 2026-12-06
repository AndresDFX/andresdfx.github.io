"""Escribe en articulos/index.html la lista simple de artículos (la que se ve sin JavaScript) a partir de
data/articulos.json, que es la única fuente. Con JavaScript, la página arma el estante con los
mismos datos, así que agregar un artículo es agregar una entrada al JSON; este script solo pone al
día la versión sin JS.

Uso:  python herramientas/articulos.py
"""
import html
import io
import json
import pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
         "septiembre", "octubre", "noviembre", "diciembre"]
TIPOS = {"academico": "Académico · DOI", "aws": "AWS Builder Center"}
INICIO, FIN = "<!-- articulos:lista -->", "<!-- /articulos:lista -->"


def fecha(f):
    anio, mes = f.split("-")[:2]
    nombre = MESES[int(mes) - 1]
    return f"{nombre[0].upper()}{nombre[1:]} de {anio}"


def item(d):
    e = html.escape
    clase = "etiqueta etiqueta--aws" if d["tipo"] == "aws" else "etiqueta"
    meta = " · ".join([*d.get("temas", [])] if d["tipo"] == "aws" else [d["medio"]]) + f" · {fecha(d['fecha'])}"
    lang = f' lang="{d["idioma"]}"' if d.get("idioma") and d["idioma"] != "es" else ""
    enlace = f"DOI {e(d['doi'])}" if d.get("doi") else "Leer en builder.aws.com" if d["tipo"] == "aws" else "Leer el artículo"
    return (f'        <li><a href="{e(d["url"])}" target="_blank" rel="noopener">'
            f'<span class="{clase}">{e(TIPOS[d["tipo"]])}</span>'
            f'<span class="articulo__tema">{e(meta)}</span>'
            f'<strong{lang}>{e(d["titulo"])}</strong>'
            f'<span class="publicacion__doi">{enlace} <span aria-hidden="true">↗</span></span></a></li>')


def main():
    datos = json.loads((RAIZ / "data" / "articulos.json").read_text(encoding="utf-8"))
    pagina = RAIZ / "articulos" / "index.html"
    texto = io.open(pagina, encoding="utf-8").read()
    a, b = texto.index(INICIO) + len(INICIO), texto.index(FIN)
    lista = "\n      <ul class=\"publicaciones\">\n" + "\n".join(item(d) for d in datos) + "\n      </ul>\n      "
    io.open(pagina, "w", encoding="utf-8", newline="\n").write(texto[:a] + lista + texto[b:])
    print(f"{len(datos)} artículos escritos en la lista sin JS")


if __name__ == "__main__":
    main()
