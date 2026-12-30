// Gera os SVGs 3D animados do README em ../assets.
// Uso: cd scripts && npm install && npm run gerar
//
// O GitHub bloqueia JavaScript e WebGL no README, então a cena é calculada aqui:
// projeção ortográfica de cada face -> matriz 2D -> @keyframes CSS dentro do SVG.
import * as fontkit from 'fontkit'
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// ───────────── Conteúdo (edite aqui) ─────────────
const NOME = ['GUSTAVO', 'GARCIA VÉRI']
const CARGO = 'Desenvolvedor Full Stack Júnior'
const RESUMO = 'C# .NET, Python, JavaScript, TypeScript e React.js'

const CAMADAS = [
  ['Interface', 'React.js, Next.js, TypeScript'],
  ['API', 'C# .NET, Node.js'],
  ['Dados', 'PostgreSQL, SQL Server, MySQL'],
]

// Do nível externo para o núcleo
const ARQUITETURA = [
  ['Infraestrutura', 'Banco de dados, serviços externos'],
  ['Apresentação', 'Controllers, endpoints'],
  ['Aplicação', 'Casos de uso'],
  ['Domínio', 'Entidades e regras de negócio (DDD)'],
]

// [rótulo, ícone no simple-icons]
const TECNOLOGIAS = [
  ['C#', 'csharp'], ['.NET', 'dotnet'], ['Python', 'python'], ['JavaScript', 'javascript'],
  ['TypeScript', 'typescript'], ['React', 'react'], ['Next.js', 'nextdotjs'], ['Node.js', 'nodedotjs'], ['Axios', 'axios'],
  ['PostgreSQL', 'postgresql'], ['SQL Server', 'microsoftsqlserver'], ['MySQL', 'mysql'],
  ['Docker', 'docker'], ['Git', 'git'], ['GitHub Actions', 'githubactions'], ['Azure DevOps', 'azuredevops'],
]

const BOTOES = [
  ['linkedin', 'LinkedIn', 'linkedin'],
  ['email', 'E-mail', 'gmail'],
  ['portfolio', 'Portfólio', 'janela'],
]

const TEMAS = {
  dark: {
    tinta: '#EDF2F1', suave: '#93A3A6', acento: '#FF6A2B', fundoLado: '#4A1907',
    topo: '#1D282D', ladoClaro: '#3A4C53', ladoEscuro: '#10181B', traco: '#43575F',
    bloco: '#5F767F', blocoLado: '#2C3B41', placa: '#1A2429', placaVerso: '#11191C', sombra: '#000000',
  },
  light: {
    tinta: '#141C1F', suave: '#53636A', acento: '#E54E0E', fundoLado: '#7A2A08',
    topo: '#F4F7F7', ladoClaro: '#C3CFD3', ladoEscuro: '#8A9BA1', traco: '#B4C2C7',
    bloco: '#6E838B', blocoLado: '#4B5D64', placa: '#F1F5F5', placaVerso: '#C9D4D7', sombra: '#5E7078',
  },
}

// ───────────── Utilidades ─────────────
const aqui = dirname(fileURLToPath(import.meta.url))
const saida = join(aqui, '..', 'assets')
const cache = join(aqui, '.cache')
mkdirSync(saida, { recursive: true })
mkdirSync(cache, { recursive: true })

async function baixar(url, nome) {
  const arq = join(cache, nome)
  if (!existsSync(arq)) {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status} em ${url}`)
    writeFileSync(arq, Buffer.from(await r.arrayBuffer()))
  }
  return readFileSync(arq)
}

const rad = (g) => (g * Math.PI) / 180
const n = (v) => String(+v.toFixed(3))
const matriz = (...m) => `matrix(${m.map(n).join(',')})`
const misturar = (a, b, t) => '#' + [1, 3, 5].map((i) => {
  const [x, y] = [a, b].map((c) => parseInt(c.slice(i, i + 2), 16))
  return Math.round(x + (y - x) * t).toString(16).padStart(2, '0')
}).join('')

// Amostra uma função do tempo (0..1) em N quadros.
function quadros(nome, N, f) {
  let s = `@keyframes ${nome}{`
  for (let i = 0; i <= N; i++) s += `${n((i / N) * 100)}%{${f(i / N)}}`
  return s + '}'
}

const fonte = fontkit.create(await baixar(
  'https://raw.githubusercontent.com/google/fonts/main/ofl/tektur/Tektur%5Bwdth%2Cwght%5D.ttf', 'Tektur.ttf'))
const pesos = {}
const peso = (w) => (pesos[w] ??= fonte.getVariation({ wght: w, wdth: 100 }))

// Texto -> contornos (SVG em <img> não carrega fontes externas).
function texto(str, tam, { w = 500, ancora = 'start', largura } = {}) {
  const run = peso(w).layout(str)
  if (largura) tam = (largura / run.advanceWidth) * 1000
  const k = tam / 1000
  const total = run.advanceWidth * k
  let x = ancora === 'middle' ? -total / 2 : 0
  let d = ''
  run.glyphs.forEach((g, i) => {
    d += g.path.scale(k, -k).translate(x, 0).toSVG().replace(/-?\d+\.\d+/g, (v) => String(+(+v).toFixed(2)))
    x += run.positions[i].xAdvance * k
  })
  return { d, largura: total, tam }
}

// 'janela' é desenhado aqui; os demais vêm do simple-icons
const icones = { janela: 'M2 3H22A2 2 0 0 1 24 5V19A2 2 0 0 1 22 21H2A2 2 0 0 1 0 19V5A2 2 0 0 1 2 3ZM2.5 9V18.5H21.5V9ZM3 5V7H5V5ZM7 5V7H9V5Z' }
for (const nome of new Set([...TECNOLOGIAS.map((t) => t[1]), ...BOTOES.map((b) => b[2])])) {
  if (icones[nome]) continue
  const svg = (await baixar(`https://cdn.jsdelivr.net/npm/simple-icons@11.0.0/icons/${nome}.svg`, `${nome}.svg`)).toString()
  icones[nome] = svg.match(/ d="([^"]+)"/)[1]
}

function svg(nome, tema, [w, h], titulo, css, defs, corpo) {
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${titulo}">`
    + `<title>${titulo}</title><style>${css}@media(prefers-reduced-motion:reduce){*{animation-play-state:paused!important}}</style>`
    + `<defs>${defs}</defs>${corpo}</svg>\n`
  writeFileSync(join(saida, `${nome}-${tema}.svg`), doc)
  console.log(`${nome}-${tema}.svg`.padEnd(28), (doc.length / 1024).toFixed(1) + ' KB')
}

// Sólido extrudado que oscila em torno do eixo vertical.
// Uma face em z vira matrix(cosφ, -senφ·senε, 0, cosε, z·senφ, z·cosφ·senε).
function extrusao({ id, camadas, passo, giro, inclinacao, varia, T, fase = 0 }) {
  const ang = (t) => [rad(giro * Math.sin(2 * Math.PI * t)), rad(inclinacao + varia * Math.cos(2 * Math.PI * t))]
  const desloc = (z) => (t) => {
    const [f, e] = ang(t)
    return `transform:translate(${n(z * Math.sin(f))}px,${n(z * Math.cos(f) * Math.sin(e))}px)`
  }
  const anim = (k) => `animation:${k} ${T}s linear ${-fase * T}s infinite`
  const css = quadros(`${id}m`, 48, (t) => {
    const [f, e] = ang(t)
    return `transform:${matriz(Math.cos(f), -Math.sin(f) * Math.sin(e), 0, Math.cos(e), 0, 0)}`
  }) + quadros(`${id}p`, 48, desloc(passo)) + quadros(`${id}b`, 48, desloc((-passo * (camadas - 1)) / 2))
    + `.${id}m{${anim(id + 'm')}}.${id}p{${anim(id + 'p')}}.${id}b{${anim(id + 'b')}}`
  const montar = (corpo, frente, corDe) => {
    let abre = `<g class="${id}b">`, fecha = '</g>'
    for (let i = 0; i < camadas; i++) {
      if (i) { abre += `<g class="${id}p">`; fecha += '</g>' }
      abre += `<g class="${id}m">${i === camadas - 1 ? frente : corpo(corDe(i / (camadas - 1)))}</g>`
    }
    return abre + fecha
  }
  return { css, montar }
}

// ───────────── 1. Hero: nome extrudado com anel orbital ─────────────
function hero(tema, c) {
  const W = 860, H = 420, larg = 610
  const l1 = texto(NOME[0], 0, { w: 900, largura: larg })
  const l2 = texto(NOME[1], 0, { w: 900, largura: larg })
  const cap = 0.7
  const vao = 40
  const alt = l1.tam * cap + vao + l2.tam * cap
  const y1 = -alt / 2 + l1.tam * cap
  const ex = extrusao({ id: 'n', camadas: 26, passo: 2.2, giro: 24, inclinacao: -15, varia: 7, T: 12, fase: 0.09 })
  const R = 405, achat = 0.36
  const css = ex.css
    + '@keyframes g{to{transform:rotate(360deg)}}.g1{animation:g 60s linear infinite}.g2{animation:g 9s linear infinite}'
  const defs = `<g id="nome"><path transform="translate(${n(-larg / 2)},${n(y1)})" d="${l1.d}"/><path transform="translate(${n(-larg / 2)},${n(alt / 2)})" d="${l2.d}"/></g>`
    + `<clipPath id="tras"><rect x="-430" y="-430" width="860" height="430"/></clipPath><clipPath id="frente"><rect x="-430" y="0" width="860" height="430"/></clipPath>`
    + `<g id="anel" transform="scale(1,${achat})" fill="none">`
    + `<circle r="${R - 14}" stroke="${c.traco}" stroke-width="1.5"/>`
    + `<g class="g1"><circle r="${R}" stroke="${c.suave}" stroke-width="12" stroke-dasharray="2 ${n((2 * Math.PI * R) / 180 - 2)}"/></g>`
    + `<g class="g2">` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      `<path d="M${n(R * Math.cos(rad(i * 7)))} ${n(R * Math.sin(rad(i * 7)))}A${R} ${R} 0 0 1 ${n(R * Math.cos(rad(i * 7 + 7.2)))} ${n(R * Math.sin(rad(i * 7 + 7.2)))}" stroke="${c.acento}" stroke-width="${n(3 + i * 1.6)}" opacity="${n((i + 1) / 8)}"/>`).join('')
    + `</g></g>`
  const cargo = texto(CARGO, 31, { w: 600, ancora: 'middle' })
  const resumo = texto(RESUMO, 21, { w: 400, ancora: 'middle' })
  const anel = (lado) => `<g transform="rotate(-7)"><g clip-path="url(#${lado})"><use href="#anel"/></g></g>`
  svg('hero', tema, [W, H], `${NOME.join(' ')}, ${CARGO}`, css, defs,
    `<g transform="translate(430,172)">${anel('tras')}`
    + ex.montar((cor) => `<use href="#nome" fill="${cor}"/>`, `<use href="#nome" fill="${c.tinta}"/>`, (t) => misturar(c.fundoLado, c.acento, t ** 1.3))
    + `${anel('frente')}</g>`
    + `<path transform="translate(430,366)" d="${cargo.d}" fill="${c.tinta}"/><path transform="translate(430,402)" d="${resumo.d}" fill="${c.suave}"/>`)
}

// ───────────── 2. Pilha: interface, API e dados ─────────────
function pilha(tema, c) {
  const W = 860, H = 560, cx = 215, cy = 285
  const E = rad(30), sE = Math.sin(E), cE = Math.cos(E)
  const a = 118, h = 24, T = 28
  const min = 104, max = 158, TB = 7
  const luz = (p) => 0.5 + 0.5 * Math.sin(p - rad(25)) // luz vinda da direita
  const css = quadros('lado', 72, (t) => {
    const p = 2 * Math.PI * t
    return `transform:${matriz(Math.cos(p), -Math.sin(p) * sE, 0, cE, a * Math.sin(p), a * Math.cos(p) * sE)};fill:${misturar(c.ladoEscuro, c.ladoClaro, luz(p))};opacity:${Math.cos(p) > -0.05 ? 1 : 0}`
  })
    + quadros('porta', 72, (t) => {
      const p = 2 * Math.PI * t
      return `transform:translate(${n(136 * Math.sin(p))}px,${n(136 * Math.cos(p) * sE)}px)`
    })
    + '@keyframes rot{to{transform:rotate(-360deg)}}'
    + `@keyframes sobe{from{transform:translateY(${-min}px)}to{transform:translateY(${-max}px)}}`
    + `@keyframes desce{from{transform:translateY(${min}px)}to{transform:translateY(${max}px)}}`
    + `@keyframes cabo{from{transform:scaleY(${n(min - h * cE)})}to{transform:scaleY(${n(max - h * cE)})}}`
    + '@keyframes pulso{from{transform:translateY(-.25px)}to{transform:translateY(1px)}}'
    + `.rot{animation:rot ${T}s linear infinite}.l{animation:lado ${T}s linear infinite}.o{animation:porta ${T}s linear infinite}`
    + ['sobe', 'desce', 'cabo'].map((k) => `.${k}{animation:${k} ${TB}s ease-in-out ${-TB * 0.8}s infinite alternate}`).join('')
    + '.pd{animation:pulso 1.8s linear infinite}.pu{animation:pulso 1.8s linear infinite reverse}'

  const plano = (y, corpo) => `<g transform="translate(0,${n(-y)}) scale(1,${n(sE)})"><g class="rot">${corpo}</g></g>`
  const relevo = (alt, corpoLado, corpoTopo) => {
    let s = ''
    for (let i = 1; i < alt; i += 1.5) s += plano(i, corpoLado)
    return s + plano(alt, corpoTopo)
  }
  const ret = (x, y, w, hh, f, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${r}" fill="${f}"/>`

  // Interface: janela com menu, destaque e cartões
  const ui = (f, d) => ret(-92, -92, 184, 24, f) + ret(-92, -56, 44, 148, f) + ret(-36, -56, 128, 72, d) + ret(-36, 28, 58, 64, f) + ret(34, 28, 58, 64, f)
  const uiDet = [0, 1, 2].map((i) => `<circle cx="${-80 + i * 14}" cy="-80" r="4" fill="${c.topo}"/>`).join('')
    + [0, 1, 2, 3].map((i) => ret(-84, -44 + i * 18, 28, 6, c.topo, 2)).join('')
    + ret(-24, -42, 70, 10, c.topo, 2) + ret(-24, -24, 46, 6, c.topo, 2) + ret(-24, -8, 34, 12, c.topo, 2)
  const uiCam = relevo(11, ui(c.blocoLado, misturar(c.fundoLado, c.acento, 0.45)), ui(c.bloco, c.acento) + uiDet)

  // API: processador com trilhas até as portas
  const trilhas = [0, 90, 180, 270].map((g) => `<g transform="rotate(${g})" fill="none" stroke="${c.bloco}" stroke-width="3.5">`
    + [-30, -10, 10, 30].map((p) => `<path d="M${p} 50V${72 + Math.abs(p) / 3}L${p * 2.2} ${96}V108"/>`).join('') + '</g>').join('')
  const chaves = texto('{ }', 62, { w: 700, ancora: 'middle' })
  const apiCam = plano(0, trilhas) + relevo(16, ret(-54, -54, 108, 108, c.blocoLado, 6),
    ret(-54, -54, 108, 108, c.bloco, 6) + ret(-44, -44, 88, 88, c.topo, 4) + `<path transform="translate(0,20)" d="${chaves.d}" fill="${c.acento}"/>`)

  // Dados: quatro cilindros
  const discos = (r, f) => [[-50, -50], [50, -50], [-50, 50], [50, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('')
  let dbCam = ''
  for (let i = 1; i < 36; i += 1.5) dbCam += plano(i, discos(36, i % 12 > 9 ? c.acento : c.blocoLado))
  dbCam += plano(36, discos(36, c.bloco) + discos(26, c.topo))

  const lados = [0, 1, 2, 3].map((i) => `<rect class="l" style="animation-delay:${-(i * T) / 4}s" x="${-a}" width="${2 * a}" height="${h}"/>`).join('')
  const laje = (conteudo) => lados + plano(0, `<rect x="${-a}" y="${-a}" width="${2 * a}" height="${2 * a}" fill="${c.topo}" stroke="${c.traco}" stroke-width="2"/>`) + conteudo
  const cabos = [0, 1, 2, 3].map((i) => `<g class="o" style="animation-delay:${-((i + 0.5) * T) / 4}s"><g class="cabo">`
    + `<rect x="-1" width="2" height="1" fill="${c.suave}"/><g clip-path="url(#fio)"><rect class="${i % 2 ? 'pu' : 'pd'}" style="animation-delay:${-i * 0.45}s" x="-3" width="6" height=".25" fill="${c.acento}"/></g></g></g>`).join('')
  const base = (cl, corpo) => (cl ? `<g class="${cl}">${corpo}</g>` : corpo)
  const cabosEm = (cl) => base(cl, `<g transform="translate(0,${n(h * cE)})">${cabos}</g>`)

  const rotulo = (cl, [t, s]) => base(cl, `<path d="M185 0H236" stroke="${c.suave}" stroke-width="1.5"/><circle cx="185" r="4" fill="${c.acento}"/>`
    + `<path transform="translate(250,4)" d="${texto(t, 38, { w: 700 }).d}" fill="${c.tinta}"/><path transform="translate(250,34)" d="${texto(s, 22, { w: 400 }).d}" fill="${c.suave}"/>`)

  svg('pilha', tema, [W, H], `Pilha full stack: ${CAMADAS.map(([t, s]) => `${t} (${s})`).join(', ')}`, css,
    `<clipPath id="fio"><rect x="-4" width="8" height="1"/></clipPath><radialGradient id="s"><stop offset=".3" stop-color="${c.sombra}" stop-opacity=".45"/><stop offset="1" stop-color="${c.sombra}" stop-opacity="0"/></radialGradient>`,
    `<g transform="translate(${cx},${cy})">`
    + `<g class="desce"><ellipse cy="26" rx="210" ry="92" fill="url(#s)"/>${laje(dbCam)}</g>${cabosEm('')}${laje(apiCam)}${cabosEm('sobe')}<g class="sobe">${laje(uiCam)}</g>`
    + rotulo('sobe', CAMADAS[0]) + rotulo('', CAMADAS[1]) + rotulo('desce', CAMADAS[2]) + '</g>')
}

// ───────────── 3. Carrossel de tecnologias ─────────────
function carrossel(tema, c) {
  const W = 860, H = 400, N = TECNOLOGIAS.length
  const E = rad(16), sE = Math.sin(E), cE = Math.cos(E)
  const R = 392, L = 142, A = 156, T = N * 3
  const face = (nome, raio) => quadros(nome, 104, (t) => {
    const p = 2 * Math.PI * t
    return `transform:${matriz(Math.cos(p), -Math.sin(p) * sE, 0, cE, raio * Math.sin(p), raio * Math.cos(p) * sE)}`
  })
  const css = face('fr', R) + face('fu', R - 16)
    + quadros('vis', 104, (t) => `opacity:${Math.cos(2 * Math.PI * t) > 0 ? 1 : 0}`)
    + quadros('sb', 52, (t) => `opacity:${n(0.8 * (1 - Math.max(0, Math.cos(2 * Math.PI * t))))}`)
    + quadros('br', 104, (t) => `opacity:${n(Math.max(0, 1 - Math.min(t, 1 - t) * N * 1.1))}`)
    + ['fr', 'fu', 'vis', 'sb', 'br'].map((k) => `.${k}{animation:${k} ${T}s linear infinite;animation-delay:inherit}`).join('')
    + 'g{animation-delay:inherit}'
  const caixa = (f, extra = '') => `<rect x="${-L / 2}" y="${-A / 2}" width="${L}" height="${A}" rx="10" fill="${f}" ${extra}/>`
  const itens = TECNOLOGIAS.map(([rot, ic], i) => ({
    atraso: `style="animation-delay:${n(-(i * T) / N)}s"`,
    arte: `<path transform="translate(-32,-52) scale(2.667)" d="${icones[ic]}"/><path transform="translate(0,52)" d="${texto(rot, rot.length > 11 ? 17 : 21, { w: 600, ancora: 'middle' }).d}"/>`,
  }))
  const tras = itens.map((it) => `<g ${it.atraso}><g class="fr">${caixa(c.placaVerso, `stroke="${c.traco}" stroke-width="1.5"`)}</g></g>`).join('')
  const frente = itens.map((it, i) => `<g ${it.atraso}><g class="vis"><g class="fu">${caixa(misturar(c.fundoLado, c.acento, 0.6))}</g>`
    + `<g class="fr">${caixa(c.placa, `stroke="${c.traco}" stroke-width="1.5"`)}<use href="#t${i}" fill="${c.tinta}"/>`
    + `<g class="br"><use href="#t${i}" fill="${c.acento}"/>${caixa('none', `stroke="${c.acento}" stroke-width="2.5"`)}</g>`
    + `<g class="sb">${caixa(c.placaVerso)}</g></g></g></g>`).join('')
  svg('tecnologias', tema, [W, H], `Tecnologias: ${TECNOLOGIAS.map((t) => t[0]).join(', ')}`, css,
    itens.map((it, i) => `<g id="t${i}">${it.arte}</g>`).join(''),
    `<g transform="translate(430,196)">${tras}${frente}</g>`)
}

// ───────────── 4. Clean Architecture: níveis concêntricos ─────────────
function arquitetura(tema, c) {
  const W = 860, H = 440, sE = 0.42, h = 34, vao = 58
  const raios = [200, 150, 102, 56]
  const css = '@keyframes gira{to{transform:rotate(360deg)}}.gira{animation:gira 40s linear infinite}'
    + '@keyframes sobe{from{transform:translateY(0)}to{transform:translateY(-14px)}}.nv{animation:sobe 5s ease-in-out -4s infinite alternate}'
    + '@keyframes entra{0%{transform:translateX(0);opacity:0}25%,75%{opacity:1}100%{transform:translateX(-34px);opacity:0}}.entra{animation:entra 2.4s ease-in infinite}'
  const nivel = (r, i) => {
    const nucleo = i === raios.length - 1
    const ry = r * sE
    const lado = nucleo ? misturar(c.fundoLado, c.acento, 0.45) : 'url(#lado)'
    let s = '<path d="M' + -r + ' 0V' + h + 'A' + r + ' ' + n(ry) + ' 0 0 0 ' + r + ' ' + h + 'V0Z" fill="' + lado + '"/>'
    s += '<g transform="scale(1,' + sE + ')"><circle r="' + r + '" fill="' + (nucleo ? c.acento : c.topo) + '" stroke="' + (nucleo ? c.acento : c.traco) + '" stroke-width="2"/><g class="gira">'
    if (nucleo) s += '<circle r="34" fill="none" stroke="' + c.topo + '" stroke-width="6" stroke-dasharray="26.7 26.7"/>'
    else {
      s += '<circle r="' + (r - 9) + '" fill="none" stroke="' + c.bloco + '" stroke-width="8" stroke-dasharray="3 ' + n((2 * Math.PI * (r - 9)) / 48 - 3) + '"/>'
      // dependências apontam para dentro
      for (let k = 0; k < 6; k++) s += '<g transform="rotate(' + (k * 60 + i * 30) + ') translate(' + (r - 14) + ',0)"><path class="entra" style="animation-delay:' + n(-k * 0.4) + 's" d="M0-7L-12 0L0 7Z" fill="' + c.acento + '"/></g>'
    }
    return s + '</g></g>'
  }
  const rotulo = (r, [t, s]) => '<path d="M' + (r + 8) + ' 8H250" stroke="' + c.suave + '" stroke-width="1.5"/><circle cx="' + (r + 8) + '" cy="8" r="4" fill="' + c.acento + '"/>'
    + '<path transform="translate(264,8)" d="' + texto(t, 30, { w: 700 }).d + '" fill="' + c.tinta + '"/><path transform="translate(264,33)" d="' + texto(s, 19, { w: 400 }).d + '" fill="' + c.suave + '"/>'
  let corpo = ''
  raios.forEach((r, i) => { corpo += (i ? '<g class="nv"><g transform="translate(0,' + -vao + ')">' : '<g>') + nivel(r, i) + rotulo(r, ARQUITETURA[i]) })
  corpo += '</g>' + '</g></g>'.repeat(raios.length - 1)
  svg('arquitetura', tema, [W, H], 'Clean Architecture com DDD: ' + ARQUITETURA.map((a) => a[0]).join(', '), css,
    '<linearGradient id="lado"><stop stop-color="' + c.ladoEscuro + '"/><stop offset=".75" stop-color="' + c.ladoClaro + '"/><stop offset="1" stop-color="' + c.ladoEscuro + '"/></linearGradient>',
    '<g transform="translate(226,290)">' + corpo + '</g>')
}

// ───────────── 5. Infraestrutura: caminho de uma requisição ─────────────
function infra(tema, c) {
  const W = 860, H = 430, sE = 0.5, cE = 0.866, T = 16, N = 6, TP = 6
  const pontos = { cliente: [90, 200], limite: [300, 200], balanceador: [520, 200] }
  const servidores = [[755, 85], [755, 200], [755, 315]]
  const caixa = (k, a) => quadros(k, 72, (t) => {
    const p = 2 * Math.PI * t
    return 'transform:' + matriz(Math.cos(p), -Math.sin(p) * sE, 0, cE, a * Math.sin(p), a * Math.cos(p) * sE)
      + ';fill:' + misturar(c.ladoEscuro, c.ladoClaro, 0.5 + 0.5 * Math.sin(p - rad(25))) + ';opacity:' + (Math.cos(p) > -0.05 ? 1 : 0)
  }) + '.' + k + '{animation:' + k + ' ' + T + 's linear infinite}'
  const rota = (s) => [pontos.cliente, pontos.limite, pontos.balanceador, s]
  const css = caixa('cx', 40) + caixa('sv', 34)
    + '@keyframes rot{to{transform:rotate(-360deg)}}.rot{animation:rot ' + T + 's linear infinite}'
    + servidores.map((s, i) => '@keyframes r' + i + '{' + rota(s).map(([x, y], k) => n(k * 100 / 3) + '%{transform:translate(' + x + 'px,' + y + 'px)}').join('') + '}.r' + i + '{animation:r' + i + ' ' + TP + 's linear infinite}').join('')
    + '@keyframes nega{0%{transform:translate(90px,200px);opacity:1}33.3%{transform:translate(262px,200px);opacity:1}50%{transform:translate(215px,105px);opacity:0}100%{transform:translate(215px,105px);opacity:0}}.nega{animation:nega ' + TP + 's linear infinite}'
  const no = ([x, y], k, a, alt, tampa) => {
    const topo = -(alt * cE) / 2
    return '<g transform="translate(' + x + ',' + n(y + topo) + ')">'
      + [0, 1, 2, 3].map((i) => '<rect class="' + k + '" style="animation-delay:' + -(i * T) / 4 + 's" x="' + -a + '" width="' + 2 * a + '" height="' + alt + '"/>').join('')
      + '<g transform="scale(1,' + sE + ')"><g class="rot"><rect x="' + -a + '" y="' + -a + '" width="' + 2 * a + '" height="' + 2 * a + '" fill="' + c.topo + '" stroke="' + c.traco + '" stroke-width="2"/>' + tampa + '</g></g></g>'
  }
  const traco = (d) => '<path d="' + d + '" fill="none" stroke="' + c.acento + '" stroke-width="6"/>'
  const nome = (t, x, y, cor = c.tinta, tam = 23) => '<path transform="translate(' + x + ',' + y + ')" d="' + texto(t, tam, { w: 600, ancora: 'middle' }).d + '" fill="' + cor + '"/>'
  const linhas = servidores.map(([x, y]) => 'M520 200L' + x + ' ' + y).join('')
  const pulsos = servidores.map((_, i) => [0, 1].map((j) => '<circle class="r' + i + '" style="animation-delay:' + n(-(i + j * 3) * TP / N) + 's" r="6" fill="' + c.acento + '"/>').join('')).join('')
    + [0.5, 3.5].map((k) => '<circle class="nega" style="animation-delay:' + n(-k * TP / N) + 's" r="6" fill="' + c.suave + '"/>').join('')
  svg('infra', tema, [W, H], 'Requisições passam pelo rate limit e o load balancer as distribui entre as instâncias', css, '',
    '<path d="M90 200H520' + linhas + '" fill="none" stroke="' + c.traco + '" stroke-width="2"/>' + pulsos
    + no(pontos.cliente, 'cx', 40, 26, traco('M-22-14H22V14H-22Z'))
    + no(pontos.limite, 'cx', 40, 74, traco('M-24-20H24L6 4V24H-6V4Z'))
    + no(pontos.balanceador, 'cx', 40, 74, traco('M0 26V0M0 0L-22-24M0 0V-26M0 0L22-24'))
    + servidores.map((s) => no(s, 'sv', 34, 50, traco('M-18-10H18M-18 10H18'))).join('')
    + nome('Cliente', 90, 280) + nome('Rate Limit', 300, 280) + nome('Load Balancer', 520, 280) + nome('Instâncias', 755, 400) + nome('429: excesso recusado', 215, 90, c.suave, 20))
}

// ───────────── 6. Botões ─────────────
function botao(tema, c, [arq, rot, ic], i) {
  const W = 270, H = 96, L = 226, A = 60
  const ex = extrusao({ id: 'b', camadas: 14, passo: 1.6, giro: 20, inclinacao: -20, varia: 6, T: 8, fase: 0.12 + i * 0.12 })
  const t = texto(rot, 26, { w: 600 })
  const x0 = -(28 + 12 + t.largura) / 2
  const caixa = (f, e = '') => `<rect x="${-L / 2}" y="${-A / 2}" width="${L}" height="${A}" rx="8" fill="${f}" ${e}/>`
  svg(`botao-${arq}`, tema, [W, H], rot, ex.css, '',
    `<g transform="translate(135,48)">` + ex.montar((cor) => caixa(cor),
      caixa(c.placa, `stroke="${c.acento}" stroke-width="1.5"`)
      + `<path transform="translate(${n(x0)},-14) scale(1.1667)" fill-rule="evenodd" d="${icones[ic]}" fill="${c.acento}"/><path transform="translate(${n(x0 + 40)},9)" d="${t.d}" fill="${c.tinta}"/>`,
      (k) => misturar(c.fundoLado, c.acento, k ** 1.3)) + '</g>')
}

for (const [tema, c] of Object.entries(TEMAS)) {
  hero(tema, c)
  pilha(tema, c)
  carrossel(tema, c)
  arquitetura(tema, c)
  infra(tema, c)
  BOTOES.forEach((b, i) => botao(tema, c, b, i))
}
