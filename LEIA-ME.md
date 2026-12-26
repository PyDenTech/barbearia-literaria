# Site e agenda da Barbairos

Duas versões do mesmo código:

| | Proposta (o link que se mostra) | Site oficial |
|---|---|---|
| Como se gera | `node build.mjs` cria `site/` | `node servidor/servidor.mjs` |
| Onde ficam as marcações | No aparelho de quem está a ver, com clientes inventados | Numa base de dados, `dados/agenda.db` |
| Chegam à barbearia? | Não | Sim, aparecem no painel |

As regras (horas livres, marcações, contas) estão num só ficheiro, `src/nucleo.js`, usado pelas duas.

## Experimentar o site oficial neste computador

Precisa do Node 22.13 ou mais recente (recomendado: 24). Não há nada para instalar.

```bash
node servidor/servidor.mjs
```

- Site: http://localhost:8080/
- Painel: http://localhost:8080/painel.html

Na primeira vez aparece no terminal o código do dono. Só aparece essa vez. Se se perder, parar o servidor e correr:

```bash
node servidor/codigo.mjs
```

Para começar com a agenda vazia, apagar a pasta `dados/`. Isso apaga as marcações para sempre.

## A demonstração no GitHub Pages

https://pydentech.github.io/barbearia-literaria/ sai do ramo `gh-pages`, que só tem a demonstração. Para atualizar:

```bash
bash tools/paginas.sh
```

## A demonstração em barbearialiteraria.pydentech.com

São só ficheiros (a pasta `site/`), servidos pelo nginx. Não precisa de Node nem de base de dados no servidor.

1. No Route 53, criar um registo A `barbearialiteraria` com o IP público do EC2.
2. No servidor:

```bash
git clone https://github.com/PyDenTech/barbearia-literaria.git
```

```bash
sudo bash barbearia-literaria/implantar/instalar.sh
```

3. HTTPS, depois de o DNS responder:

```bash
sudo certbot --nginx -d barbearialiteraria.pydentech.com --redirect
```

O `instalar.sh` copia `site/` para `/var/www/barbearialiteraria` e acrescenta um ficheiro próprio ao nginx. Não mexe nos outros sites e, se a configuração do nginx não passar no teste, desfaz o que fez.

Para atualizar, neste computador:

```bash
node build.mjs https://barbearialiteraria.pydentech.com/
```

Depois commit e push e, no servidor, dentro da pasta, `git pull` e outra vez `sudo bash implantar/instalar.sh`.

## O painel

- **Agenda**: o dia, uma coluna por barbeiro. Tocar num espaço vazio marca; tocar numa marcação abre Chegou, Concluir, Faltou, mudar hora, WhatsApp e telefone. O botão "+ Marcar" também serve para quem entra sem marcação e para reservar tempo (almoço, férias, doença).
- **Clientes**: visitas, notas, carimbos e quem não vem há semanas e aceitou ser avisado.
- **Contas**: dia, semana e mês, por barbeiro e por forma de pagamento. Só o dono vê. É controlo interno, não substitui o programa de faturação.
- **Loja**: horário, feriados, equipa, serviços, preços e regras. O que se muda aqui muda logo no site.

Há dois códigos: o do dono abre tudo; o da equipa (criado em Loja) abre só Agenda e Clientes.

## Pôr no ar

1. Um servidor pequeno com Node e disco que não se apaga (um VPS serve). Alojamento só para páginas não chega.
2. Endereço próprio em `siteUrl`, em `src/dados.json`.
3. HTTPS à frente (Caddy ou nginx) a encaminhar para a porta 8080, com o endereço do visitante em `X-Forwarded-For`. Depois arrancar com:

```bash
HTTPS=1 PROXY=1 node servidor/servidor.mjs
```

4. Fazer o servidor arrancar sozinho (systemd ou equivalente).
5. Cópias: o servidor guarda uma por dia em `dados/copias/`, das últimas 14. Enviar essa pasta para outro sítio todos os dias. Para repor: parar o servidor, apagar `agenda.db-wal` e `agenda.db-shm`, copiar uma das cópias para `dados/agenda.db` e só depois arrancar.
6. Confirmar com a loja preços, durações, equipa, folgas e horário. Os que lá estão são suposições a partir do Google.
7. Assinar com a loja um acordo de tratamento de dados (artigo 28.º do RGPD): os dados são da loja e quem aloja trata-os por conta dela. O texto de privacidade é uma proposta e deve ser revisto por eles.
8. Combinar por escrito quem paga o alojamento e quem responde se o site parar.

## O que ainda não existe

- Cobrança online por MB WAY ou cartão. Precisa da conta de pagamentos da loja. Hoje regista-se como a pessoa pagou.
- Lembretes automáticos. A agenda deixa a mensagem escrita e abre o WhatsApp, mas é um toque por cliente.
- Aviso no telemóvel com o painel fechado. Com o painel aberto, as marcações novas aparecem sozinhas em segundos.
- Confirmação de que o telemóvel escrito é mesmo da pessoa. Há limites contra abusos, mas não um código por SMS.

## Ficheiros

- `src/dados.json`: contactos, livros, avaliações e a configuração inicial da loja. Depois do primeiro arranque, horários, equipa, serviços e preços mudam-se no painel.
- `src/textos.mjs`: textos em português e inglês.
- `src/fotos/`: qualquer fotografia colocada aqui aparece numa galeria na secção "A casa".
- `tools/imagens.sh`: converte os renders do Blender (`render/`) nas imagens do site.

## Testes

```bash
node --test "testes/*.test.mjs"
```
