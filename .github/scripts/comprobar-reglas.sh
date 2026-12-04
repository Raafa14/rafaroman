#!/usr/bin/env bash
# Reglas del CLAUDE.md que se pueden comprobar sin navegador.
# Uso: bash .github/scripts/comprobar-reglas.sh   (desde la raíz del repo)
set -u
fallos=0
fallo() { echo "✗ $1"; fallos=$((fallos + 1)); }

# 1. Nada de estilos ni scripts dentro del HTML
#    (los datos estructurados JSON-LD no son código y sí se permiten)
if grep -rnE '\sstyle=|<style|\son[a-z]+=' --include=*.html . \
  || grep -rnE '<script(\s[^>]*)?>' --include=*.html . | grep -vE 'src=|type="application/ld\+json"' ; then
  fallo "Hay estilos o scripts dentro del HTML (style=, <style>, on...=, <script> con código)."
fi

# 2. Colores literales solo en css/tokens.css
if grep -nE '#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(' css/*.css | grep -v '^css/tokens.css:'; then
  fallo "Hay colores literales fuera de css/tokens.css."
fi

# 3. Nunca 100vh
if grep -rn '100vh' css/ ; then
  fallo "Se usa 100vh: usa svh o dvh."
fi

# 4. La misma versión ?v= en todos los recursos de todas las páginas y en los import de JS
versiones=$(grep -rhoE '\?v=[0-9A-Za-z-]+' --include=*.html --include=*.js . | sort -u)
if grep -nE 'from "\./[^"?]+\.js"' js/*.js; then
  fallo "Hay import sin ?v= (el navegador guardaría el módulo viejo en caché)."
fi
if [ -z "$versiones" ] || [ "$(printf '%s\n' "$versiones" | wc -l)" -ne 1 ]; then
  fallo "Los recursos llevan versiones ?v= distintas: $(echo $versiones)"
fi

# 5. El dominio propio sigue en su sitio
if [ "$(cat CNAME 2>/dev/null)" != "rafaroman.com" ]; then
  fallo "Falta CNAME o no dice rafaroman.com."
fi

if [ "$fallos" -gt 0 ]; then
  echo "$fallos comprobación(es) fallida(s)."
  exit 1
fi
echo "✓ Reglas del CLAUDE.md: todo en orden."
