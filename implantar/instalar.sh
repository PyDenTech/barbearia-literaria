#!/usr/bin/env bash
# Instala ou atualiza a demonstração no nginx deste servidor. Uso: sudo bash implantar/instalar.sh
set -euo pipefail
DOMINIO=barbearialiteraria.pydentech.com
DESTINO=/var/www/barbearialiteraria
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

[ "$(id -u)" -eq 0 ] || { echo "Corra com sudo: sudo bash implantar/instalar.sh"; exit 1; }
command -v nginx >/dev/null || { echo "O nginx não está instalado neste servidor."; exit 1; }
[ -f "$AQUI/site/index.html" ] || { echo "Falta a pasta site/. Clone o repositório inteiro."; exit 1; }

# Debian/Ubuntu usam sites-available; Amazon Linux e outros usam conf.d
if [ -d /etc/nginx/sites-available ] && [ -d /etc/nginx/sites-enabled ]; then
  CONF="/etc/nginx/sites-available/$DOMINIO"; LIGA="/etc/nginx/sites-enabled/$DOMINIO"
else
  CONF="/etc/nginx/conf.d/$DOMINIO.conf"; LIGA=""
fi
if [ ! -e "$CONF" ] && grep -rqsF "$DOMINIO" /etc/nginx; then
  echo "Já há uma configuração para $DOMINIO noutro ficheiro do nginx. Não mexi em nada:"; grep -rlsF "$DOMINIO" /etc/nginx; exit 1
fi
nginx -t 2>/dev/null || { echo "O nginx deste servidor já tem um erro, anterior a isto. Veja com: sudo nginx -t"; exit 1; }

# os ficheiros novos entram de uma vez, sem deixar o site a meio
NOVO="$(mktemp -d /var/www/.barbearialiteraria.XXXXXX 2>/dev/null || { mkdir -p /var/www && mktemp -d /var/www/.barbearialiteraria.XXXXXX; })"
cp -R "$AQUI/site/." "$NOVO/"
chown -R root:root "$NOVO"; find "$NOVO" -type d -exec chmod 755 {} +; find "$NOVO" -type f -exec chmod 644 {} +
rm -rf "$DESTINO.anterior"; if [ -d "$DESTINO" ]; then mv "$DESTINO" "$DESTINO.anterior"; fi
mv "$NOVO" "$DESTINO"
if command -v restorecon >/dev/null; then restorecon -R "$DESTINO" || true; fi

# a configuração só se escreve da primeira vez: depois o certbot acrescenta-lhe o HTTPS
CRIOU=""
if [ ! -e "$CONF" ]; then cp "$AQUI/implantar/nginx.conf" "$CONF"; chmod 644 "$CONF"; CRIOU=1; fi
if [ -n "$LIGA" ] && [ ! -e "$LIGA" ]; then ln -s "$CONF" "$LIGA"; fi
if ! nginx -t; then
  if [ -n "$CRIOU" ]; then rm -f "$CONF"; if [ -n "$LIGA" ]; then rm -f "$LIGA"; fi; fi
  echo "A configuração não passou no teste. Retirei-a e os outros sites continuam como estavam."; exit 1
fi
if command -v systemctl >/dev/null; then systemctl reload nginx; else nginx -s reload; fi

echo "Pronto: ficheiros em $DESTINO, configuração em $CONF"
if grep -q "listen .*443" "$CONF"; then echo "Aberto em https://$DOMINIO/"
elif ! getent hosts "$DOMINIO" >/dev/null; then echo "Falta o DNS: crie no Route 53 o registo A $DOMINIO com o IP público deste servidor."
else echo "Falta o HTTPS: sudo certbot --nginx -d $DOMINIO --redirect"; fi
