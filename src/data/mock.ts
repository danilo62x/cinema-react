import type { Combo, Customer, Genre, Movie, Room, Session, Theater, Ticket } from './types'

// Conjuntos Unsplash curados (IDs já verificados no monorepo).
const IMG: Record<string, string[]> = {
  poster: [
    '1489599849927-2ee91cede3ba',
    '1440404653325-ab127d49abc1',
    '1517604931442-7e0c8ed2963c',
    '1536440136628-849c177e76a1',
    '1594909122845-11baa439b7bf',
    '1478720568477-152d9b164e26',
    '1485846234645-a62644f84728',
    '1512149673953-1e251807ec7c',
    '1574267432553-4b4628081c31',
    '1596727147705-61a532a659bd',
    '1626814026160-2237a95fc5a0',
    '1542204165-65bf26472b9b',
  ],
  room: [
    '1595769816263-9b910be24d5f',
    '1503095396549-807759245b35',
    '1524985069026-dd778a71c7b4',
    '1517400508447-f8dd518b86db',
  ],
  snack: [
    '1578849278619-e73505e9610f',
    '1585647347483-22b66260dfff',
    '1505686994434-e3cc5abf1330',
    '1600891964092-4316c288032e',
    '1541599468348-e96984315921',
    '1571091718767-18b5b1457add',
  ],
  people: [
    '1500648767791-00dcc994a43e',
    '1494790108377-be9c29b29330',
    '1507003211169-0a1dd7228f2d',
    '1438761681033-6461ffad8d80',
    '1633332755192-727a05c4013d',
    '1573496359142-b8d87734a5a2',
  ],
}

function imgHash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

function imgCategory(seed: string): string {
  const s = seed.toLowerCase()
  if (/avatar|cliente|people|person|profile|user/.test(s)) return 'people'
  if (/combo|pipoca|snack|bomboniere|refri|doce/.test(s)) return 'snack'
  if (/sala|room|projec|tela|hall|foyer/.test(s)) return 'room'
  return 'poster'
}

function unsplash(id: string, w: number, h: number): string {
  return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`
}

/** URL determinística por semente — cartazes, cenas, combos e avatares. */
export function cnImage(seed: string, w = 960, h = 640): string {
  const ids = IMG[imgCategory(seed)]
  return unsplash(ids[imgHash('cn-' + seed) % ids.length], w, h)
}

const av = (seed: string) => unsplash(IMG.people[imgHash('cn-av-' + seed) % IMG.people.length], 120, 120)

// ---- Datas relativas ao momento em que a semente é criada ---------------
// A grade cobre de ontem a +6 dias, então "hoje", "amanhã" e "sessões que já
// passaram" continuam corretos em qualquer dia da demonstração.

let BASE = Date.now()

const minutes = (n: number) => n * 60_000
const days = (n: number) => n * 86_400_000

/** Meia-noite do dia com deslocamento em dias a partir de hoje. */
function dayStart(offsetDays: number): Date {
  const d = new Date(BASE + days(offsetDays))
  d.setHours(0, 0, 0, 0)
  return d
}

/** ISO de um horário de sessão: dia +offset, às HH:MM. */
function slot(offsetDays: number, hour: number, min = 0): string {
  const d = dayStart(offsetDays)
  d.setHours(hour, min, 0, 0)
  return d.toISOString()
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// ---- Gêneros ------------------------------------------------------------

export const GENRES: Genre[] = [
  { id: 1, slug: 'acao', name: 'Ação', icon: 'zap', color: '#f04438' },
  { id: 2, slug: 'animacao', name: 'Animação', icon: 'smile', color: '#f79009' },
  { id: 3, slug: 'comedia', name: 'Comédia', icon: 'sun', color: '#12b76a' },
  { id: 4, slug: 'drama', name: 'Drama', icon: 'book', color: '#465fff' },
  { id: 5, slug: 'terror', name: 'Terror', icon: 'moon', color: '#7a5af8' },
  { id: 6, slug: 'ficcao', name: 'Ficção científica', icon: 'cpu', color: '#0ba5ec' },
  { id: 7, slug: 'documentario', name: 'Documentário', icon: 'camera', color: '#667085' },
  { id: 8, slug: 'suspense', name: 'Suspense', icon: 'eye', color: '#b54708' },
]

// ---- Cinemas da rede ----------------------------------------------------

export const THEATERS: Theater[] = [
  {
    id: 1,
    slug: 'centro',
    name: 'Sessão Centro',
    city: 'São Paulo — SP',
    address: 'Rua Barão de Itapetininga, 255 — República',
  },
  {
    id: 2,
    slug: 'parque-sul',
    name: 'Sessão Parque Sul',
    city: 'São Paulo — SP',
    address: 'Av. das Nações Unidas, 4200 — Shopping Parque Sul, piso 3',
  },
  {
    id: 3,
    slug: 'litoral',
    name: 'Sessão Litoral',
    city: 'Santos — SP',
    address: 'Av. Ana Costa, 780 — Gonzaga',
  },
]

// ---- Salas --------------------------------------------------------------
//
// `aisleAfter` desenha o corredor: em uma sala de 16 poltronas por fileira com
// [4, 12], a grade sai 4 + 8 + 4. Os assentos PCD ficam na fileira de acesso,
// com o acompanhante ao lado.

const ROW_LABELS = 'ABCDEFGHIJKLMNOP'.split('')

function rows(n: number): string[] {
  return ROW_LABELS.slice(0, n)
}

export const ROOMS: Room[] = [
  {
    id: 1,
    theaterId: 1,
    name: 'Sala 1',
    kind: '2D',
    rows: rows(10),
    seatsPerRow: 16,
    aisleAfter: [4, 12],
    special: [
      { seat: 'F1', kind: 'pcd' },
      { seat: 'F2', kind: 'acompanhante' },
      { seat: 'F16', kind: 'obeso' },
    ],
    blocked: ['A1', 'A16'],
    cleanupMin: 20,
  },
  {
    id: 2,
    theaterId: 1,
    name: 'Sala 2',
    kind: '3D',
    rows: rows(11),
    seatsPerRow: 18,
    aisleAfter: [5, 13],
    special: [
      { seat: 'G1', kind: 'pcd' },
      { seat: 'G2', kind: 'acompanhante' },
      { seat: 'G17', kind: 'obeso' },
      { seat: 'G18', kind: 'obeso' },
    ],
    blocked: [],
    cleanupMin: 25,
  },
  {
    id: 3,
    theaterId: 1,
    name: 'Sala 3 — IMAX',
    kind: 'IMAX',
    rows: rows(14),
    seatsPerRow: 22,
    aisleAfter: [6, 16],
    special: [
      { seat: 'H1', kind: 'pcd' },
      { seat: 'H2', kind: 'acompanhante' },
      { seat: 'H21', kind: 'acompanhante' },
      { seat: 'H22', kind: 'pcd' },
    ],
    blocked: ['N11', 'N12'],
    cleanupMin: 30,
  },
  {
    id: 4,
    theaterId: 2,
    name: 'Sala 1',
    kind: '2D',
    rows: rows(9),
    seatsPerRow: 14,
    aisleAfter: [4, 10],
    special: [
      { seat: 'E1', kind: 'pcd' },
      { seat: 'E2', kind: 'acompanhante' },
    ],
    blocked: [],
    cleanupMin: 20,
  },
  {
    id: 5,
    theaterId: 2,
    name: 'Sala 2',
    kind: '2D',
    rows: rows(10),
    seatsPerRow: 16,
    aisleAfter: [4, 12],
    special: [
      { seat: 'F1', kind: 'pcd' },
      { seat: 'F2', kind: 'acompanhante' },
    ],
    blocked: ['J8'],
    cleanupMin: 20,
  },
  {
    id: 6,
    theaterId: 2,
    name: 'Sala 3 — VIP',
    kind: 'VIP',
    rows: rows(6),
    seatsPerRow: 10,
    aisleAfter: [5],
    special: [
      { seat: 'C1', kind: 'pcd' },
      { seat: 'C2', kind: 'acompanhante' },
    ],
    blocked: [],
    cleanupMin: 35,
  },
  {
    id: 7,
    theaterId: 3,
    name: 'Sala 1',
    kind: '2D',
    rows: rows(9),
    seatsPerRow: 14,
    aisleAfter: [4, 10],
    special: [
      { seat: 'E1', kind: 'pcd' },
      { seat: 'E2', kind: 'acompanhante' },
      { seat: 'E14', kind: 'obeso' },
    ],
    blocked: [],
    cleanupMin: 20,
  },
  {
    id: 8,
    theaterId: 3,
    name: 'Sala 2 — 3D',
    kind: '3D',
    rows: rows(10),
    seatsPerRow: 16,
    aisleAfter: [4, 12],
    special: [
      { seat: 'F1', kind: 'pcd' },
      { seat: 'F2', kind: 'acompanhante' },
    ],
    blocked: ['B7', 'B8', 'B9'],
    cleanupMin: 25,
  },
]

// ---- Filmes -------------------------------------------------------------

function buildMovies(): Movie[] {
  return [
  {
    id: 1,
    slug: 'o-ultimo-farol',
    title: 'O Último Farol',
    originalTitle: 'The Last Lighthouse',
    synopsis:
      'Em uma ilha que o mapa esqueceu, o faroleiro Aurélio mantém acesa a luz que ninguém mais vem ver. Quando um naufrágio traz à praia uma mulher sem memória e uma mala cheia de cartas endereçadas a ele, o velho descobre que a solidão que escolheu tinha um remetente. Um drama sobre culpa, maré e o que a gente decide guardar.',
    cast: ['Nelson Ourives', 'Clara Baptista', 'Iracema Vaz', 'Otávio Rangel'],
    director: 'Helena Cordeiro',
    distributor: 'Maré Filmes',
    durationMin: 128,
    rating: '12',
    genreIds: [4, 8],
    status: 'em-cartaz',
    releaseAt: new Date(BASE - days(11)).toISOString(),
    posterSeed: 'poster-farol',
    backdropSeed: 'poster-farol-back',
    score: 8.4,
  },
  {
    id: 2,
    slug: 'protocolo-carvao',
    title: 'Protocolo Carvão',
    originalTitle: 'Coal Protocol',
    synopsis:
      'Uma engenheira de segurança descobre que a usina onde trabalha nunca foi desligada — só reprogramada. Entre auditorias forjadas e um turno da noite que não consta em lugar nenhum, ela tem seis horas para provar o que viu antes que o sistema a apague junto com os registros.',
    cast: ['Bianca Toledo', 'Rui Marchetti', 'Samuel Antunes'],
    director: 'Diogo Lacerda',
    distributor: 'Vértice Distribuidora',
    durationMin: 116,
    rating: '14',
    genreIds: [1, 8],
    status: 'em-cartaz',
    releaseAt: new Date(BASE - days(4)).toISOString(),
    posterSeed: 'poster-carvao',
    backdropSeed: 'poster-carvao-back',
    score: 7.6,
  },
  {
    id: 3,
    slug: 'a-cidade-que-dorme-em-pe',
    title: 'A Cidade Que Dorme em Pé',
    originalTitle: 'A Cidade Que Dorme em Pé',
    synopsis:
      'Três motoristas de aplicativo cruzam a madrugada de uma capital que nunca fecha. Cada corrida é uma história inteira: o passageiro que voltou para o próprio velório, a noiva que desistiu no meio do viaduto, o menino que só queria ver o mar. Uma comédia dramática sobre a cidade vista pelo retrovisor.',
    cast: ['Wagner Peçanha', 'Lourdes Ipiranga', 'Kiko Vasques', 'Tereza Nunes'],
    director: 'Marina Sampaio',
    distributor: 'Jangada Filmes',
    durationMin: 104,
    rating: '12',
    genreIds: [3, 4],
    status: 'em-cartaz',
    releaseAt: new Date(BASE - days(18)).toISOString(),
    posterSeed: 'poster-cidade',
    backdropSeed: 'poster-cidade-back',
    score: 8.1,
  },
  {
    id: 4,
    slug: 'bicho-do-mato',
    title: 'Bicho do Mato',
    originalTitle: 'Bicho do Mato',
    synopsis:
      'Tiúba é um tamanduá desastrado que se perdeu do bando e foi parar no quintal de uma escola rural. Para voltar ao cerrado, ele vai precisar da ajuda de uma turma do quinto ano, de um cachorro que se acha onça e de um mapa desenhado com giz de cera.',
    cast: ['Vozes: Paulinho Curió', 'Dona Marieta', 'Zeca Bragança'],
    director: 'Rafael Pontes',
    distributor: 'Cerrado Animation',
    durationMin: 92,
    rating: 'L',
    genreIds: [2, 3],
    status: 'em-cartaz',
    releaseAt: new Date(BASE - days(25)).toISOString(),
    posterSeed: 'poster-bicho',
    backdropSeed: 'poster-bicho-back',
    score: 7.9,
  },
  {
    id: 5,
    slug: 'orbita-morta',
    title: 'Órbita Morta',
    originalTitle: 'Dead Orbit',
    synopsis:
      'A tripulação da estação Caiçara acorda de um sono de dezoito meses e encontra a Terra sem responder. Enquanto o oxigênio dura, seis pessoas precisam decidir se descem para um planeta em silêncio ou se continuam girando em volta de uma resposta que talvez nunca venha.',
    cast: ['Adriana Yoshida', 'Caio Bettencourt', 'Nilza Farias', 'Ivan Krieger'],
    director: 'Sofia Vasconcelos',
    distributor: 'Órion Pictures BR',
    durationMin: 141,
    rating: '14',
    genreIds: [6, 8],
    status: 'em-cartaz',
    releaseAt: new Date(BASE - days(7)).toISOString(),
    posterSeed: 'poster-orbita',
    backdropSeed: 'poster-orbita-back',
    score: 8.8,
  },
  {
    id: 6,
    slug: 'a-casa-do-meio-dia',
    title: 'A Casa do Meio-Dia',
    originalTitle: 'The Noon House',
    synopsis:
      'A família Aguiar herda um casarão no interior onde os relógios param sempre ao meio-dia. O que começa como piada de mudança vira contagem regressiva quando descobrem que alguém — ou alguma coisa — está aproveitando o minuto em que o tempo não anda.',
    cast: ['Renata Bulhões', 'Téo Machado', 'Anselmo Braga'],
    director: 'Gustavo Peixoto',
    distributor: 'Vértice Distribuidora',
    durationMin: 98,
    rating: '16',
    genreIds: [5, 8],
    status: 'em-cartaz',
    releaseAt: new Date(BASE - days(2)).toISOString(),
    posterSeed: 'poster-casa',
    backdropSeed: 'poster-casa-back',
    score: 6.9,
  },
  {
    id: 7,
    slug: 'meu-chefe-e-um-golfinho',
    title: 'Meu Chefe É um Golfinho',
    originalTitle: 'My Boss Is a Dolphin',
    synopsis:
      'Depois de um acidente com um aparelho de tradução animal, o gerente regional mais temido da empresa acorda no corpo de um golfinho do aquário municipal. Para reverter, ele vai precisar da estagiária que demitiu na sexta-feira — a única pessoa que ainda o entende.',
    cast: ['Dedé Villanova', 'Cacá Prado', 'Isabel Sacramento'],
    director: 'Bruno Tavares',
    distributor: 'Jangada Filmes',
    durationMin: 101,
    rating: '10',
    genreIds: [3],
    status: 'em-cartaz',
    releaseAt: new Date(BASE - days(14)).toISOString(),
    posterSeed: 'poster-golfinho',
    backdropSeed: 'poster-golfinho-back',
    score: 6.2,
  },
  {
    id: 8,
    slug: 'linha-de-corte',
    title: 'Linha de Corte',
    originalTitle: 'Linha de Corte',
    synopsis:
      'Documentário rodado durante quatro safras com os cortadores de cana do vale do Paranapanema. Sem narração: só o som do facão, o rádio de pilha e as conversas de quem levanta às três da manhã há trinta anos.',
    cast: [],
    director: 'Ana Lúcia Ferrão',
    distributor: 'Maré Filmes',
    durationMin: 87,
    rating: '12',
    genreIds: [7],
    status: 'em-cartaz',
    releaseAt: new Date(BASE - days(21)).toISOString(),
    posterSeed: 'poster-corte',
    backdropSeed: 'poster-corte-back',
    score: 9.1,
  },
  {
    id: 9,
    slug: 'tempestade-classe-5',
    title: 'Tempestade Classe 5',
    originalTitle: 'Category Five',
    synopsis:
      'Um caçador de tempestades aposentado volta ao trabalho quando o furacão que matou seu irmão dá sinais de repetir a rota, vinte anos depois. Ação de catástrofe com a maior sequência de tornado já filmada em IMAX.',
    cast: ['Duda Marinho', 'Sergei Almendra', 'Yasmin Cordovil'],
    director: 'Ted Kowalski',
    distributor: 'Órion Pictures BR',
    durationMin: 119,
    rating: '12',
    genreIds: [1, 6],
    status: 'em-breve',
    releaseAt: new Date(BASE + days(3)).toISOString(),
    posterSeed: 'poster-tempestade',
    backdropSeed: 'poster-tempestade-back',
    score: 7.2,
  },
  {
    id: 10,
    slug: 'carta-para-o-inverno',
    title: 'Carta para o Inverno',
    originalTitle: 'Letter to Winter',
    synopsis:
      'Uma professora aposentada começa a responder as cartas que encontra dentro dos livros doados à biblioteca municipal. Uma delas é de 1974 e ainda espera resposta.',
    cast: ['Lúcia Amarante', 'Bento Siqueira'],
    director: 'Helena Cordeiro',
    distributor: 'Maré Filmes',
    durationMin: 111,
    rating: '10',
    genreIds: [4],
    status: 'em-breve',
    releaseAt: new Date(BASE + days(10)).toISOString(),
    posterSeed: 'poster-carta',
    backdropSeed: 'poster-carta-back',
    score: 8.0,
  },
  {
    id: 11,
    slug: 'nucleo-zero',
    title: 'Núcleo Zero',
    originalTitle: 'Zero Core',
    synopsis:
      'Continuação direta de Órbita Morta. O que a tripulação encontrou lá embaixo tem nome, e o nome está em todos os manuais que ninguém leu.',
    cast: ['Adriana Yoshida', 'Caio Bettencourt'],
    director: 'Sofia Vasconcelos',
    distributor: 'Órion Pictures BR',
    durationMin: 135,
    rating: '14',
    genreIds: [6, 1],
    status: 'em-breve',
    releaseAt: new Date(BASE + days(24)).toISOString(),
    posterSeed: 'poster-nucleo',
    backdropSeed: 'poster-nucleo-back',
    score: 0,
  },
  {
    id: 12,
    slug: 'sambaqui',
    title: 'Sambaqui',
    originalTitle: 'Sambaqui',
    synopsis:
      'Arqueóloga volta ao litoral onde cresceu para escavar um sítio de cinco mil anos e encontra a própria família enterrada na disputa pela terra.',
    cast: ['Joana Belchior', 'Ubiratã Melo'],
    director: 'Marina Sampaio',
    distributor: 'Jangada Filmes',
    durationMin: 123,
    rating: '14',
    genreIds: [4, 8],
    status: 'encerrado',
    releaseAt: new Date(BASE - days(70)).toISOString(),
    posterSeed: 'poster-sambaqui',
    backdropSeed: 'poster-sambaqui-back',
    score: 8.6,
  },
  ]
}

// ---- Combos da bomboniere ----------------------------------------------

export const COMBOS: Combo[] = [
  {
    id: 1,
    name: 'Combo Solo',
    description: 'Pipoca média salgada + refrigerante 500 ml',
    price: 32,
    priceOriginal: 38,
    seed: 'combo-solo',
  },
  {
    id: 2,
    name: 'Combo Casal',
    description: 'Pipoca grande + 2 refrigerantes 500 ml',
    price: 48,
    priceOriginal: 57,
    seed: 'combo-casal',
  },
  {
    id: 3,
    name: 'Combo Família',
    description: '2 pipocas grandes + 4 refrigerantes + 2 chocolates',
    price: 89,
    priceOriginal: 108,
    seed: 'combo-familia',
  },
  {
    id: 4,
    name: 'Combo Doce',
    description: 'Pipoca caramelizada + suco natural 400 ml',
    price: 36,
    priceOriginal: null,
    seed: 'combo-doce',
  },
  {
    id: 5,
    name: 'Combo Matinê',
    description: 'Pipoca pequena + suco de caixinha — só até as 15h',
    price: 22,
    priceOriginal: 27,
    seed: 'combo-matine',
  },
  {
    id: 6,
    name: 'Combo VIP',
    description: 'Pipoca trufada + espumante 187 ml, servido na poltrona',
    price: 74,
    priceOriginal: null,
    seed: 'combo-vip',
  },
]

// ---- Clientes -----------------------------------------------------------

const CUSTOMER_NAMES = [
  'Ana Beatriz Rocha', 'Carlos Eduardo Lima', 'Mariana Prado', 'Rafael Nogueira',
  'Juliana Castro', 'Bruno Sampaio', 'Patrícia Amaral', 'Diego Fontana',
  'Letícia Bandeira', 'Marcos Vinícius Reis', 'Camila Duarte', 'Thiago Salles',
  'Fernanda Guedes', 'Rodrigo Bastos', 'Larissa Pontes', 'André Coutinho',
  'Vanessa Tavares', 'Gustavo Ribeiro', 'Priscila Monteiro', 'Leonardo Braga',
  'Isabela Cardoso', 'Felipe Andrade', 'Renata Vilela', 'Otávio Meireles',
  'Débora Falcão', 'Henrique Bittencourt', 'Aline Serrano', 'Vitor Hugo Paiva',
  'Natália Queiroz', 'Eduardo Mendonça', 'Sabrina Leal', 'Paulo Ricardo Neves',
  'Cristiane Moraes', 'Alexandre Pimenta', 'Bruna Carvalho', 'Danilo Estevão',
  'Michele Aragão', 'Ricardo Sanches', 'Tatiane Borges', 'Wesley Camargo',
]

function buildCustomers(): Customer[] {
  return CUSTOMER_NAMES.map((name, i) => {
    const r = rng(imgHash('cust-' + name))
    const first = name.split(' ')[0].toLowerCase()
    const last = name.split(' ').slice(-1)[0].toLowerCase()
    return {
      id: i + 1,
      name,
      email: `${first}.${last}@exemplo.com.br`,
      avatar: av(name),
      document: `***.${100 + Math.floor(r() * 800)}.${100 + Math.floor(r() * 800)}-**`,
      joinedAt: new Date(BASE - days(30 + Math.floor(r() * 700))).toISOString(),
      points: Math.floor(r() * 1800),
    }
  })
}

/** Cliente que representa o visitante logado na demonstração. */
export const VISITOR_ID = 1

// ---- Grade de sessões ---------------------------------------------------
//
// A grade cobre de ontem (-1) a +6 dias. Cada sala recebe de 3 a 5 sessões por
// dia, em horários que já respeitam duração do filme + limpeza — a mesma regra
// que `findConflict` cobra do gerente no editor.

/** Horários de início candidatos, na ordem em que a sala abre. */
const START_HOURS = [13, 15, 17, 19, 21]

/** Programação da rede: quais filmes rodam em qual sala. */
const ROOM_PROGRAM: Record<number, number[]> = {
  1: [3, 7, 1],
  2: [2, 5, 6],
  3: [5, 9, 2],
  4: [4, 3, 8],
  5: [1, 6, 7],
  6: [5, 1],
  7: [4, 7, 3],
  8: [2, 6, 5],
}

const PRICE_TABLE: Record<string, { full: number; half: number }> = {
  '2D': { full: 34, half: 17 },
  '3D': { full: 44, half: 22 },
  IMAX: { full: 58, half: 29 },
  VIP: { full: 72, half: 36 },
}

function buildSessions(movies: Movie[]): Session[] {
  const out: Session[] = []
  let id = 1

  for (let d = -1; d <= 6; d++) {
    for (const room of ROOMS) {
      const program = ROOM_PROGRAM[room.id]
      const r = rng(imgHash(`sess-${room.id}-${d}`))
      // Fim de semana ganha uma sessão a mais; a sala VIP roda menos.
      const weekday = dayStart(d).getDay()
      const isWeekend = weekday === 0 || weekday === 6
      const count = room.kind === 'VIP' ? (isWeekend ? 4 : 3) : isWeekend ? 5 : 4

      let cursorMs = 0
      for (let i = 0; i < count; i++) {
        const movieId = program[i % program.length]
        const movie = movies.find((m) => m.id === movieId)!
        // Filme "em breve" só entra na grade a partir da estreia.
        if (new Date(movie.releaseAt).getTime() > dayStart(d).getTime() + days(1)) continue

        const hour = START_HOURS[i % START_HOURS.length]
        const minute = i % 2 === 0 ? 0 : 30
        let startsAt = new Date(slot(d, hour, minute)).getTime()
        // Empurra para depois do fim da sessão anterior desta sala.
        if (startsAt < cursorMs) startsAt = cursorMs
        cursorMs = startsAt + minutes(movie.durationMin + room.cleanupMin)

        const price = PRICE_TABLE[room.kind]
        out.push({
          id: id++,
          movieId,
          roomId: room.id,
          startsAt: new Date(startsAt).toISOString(),
          format: room.kind,
          // Animação e livre saem dubladas; o resto alterna.
          audio:
            movie.rating === 'L' || movie.genreIds.includes(2)
              ? 'dublado'
              : r() < 0.45
                ? 'dublado'
                : 'legendado',
          priceFull: price.full,
          priceHalf: price.half,
        })
      }
    }
  }
  return out
}

// ---- Ingressos ----------------------------------------------------------
//
// A ocupação segue o horário: matinê fraca, 19h e 21h cheias, fim de semana
// acima da semana. Sessão que ainda não aconteceu está no meio da venda, então
// aparece com menos gente que uma já encerrada.

function occupancyTarget(session: Session, r: () => number): number {
  const d = new Date(session.startsAt)
  const hour = d.getHours()
  const weekday = d.getDay()
  const isWeekend = weekday === 0 || weekday === 6

  let base: number
  if (hour < 15) base = 0.14
  else if (hour < 17) base = 0.26
  else if (hour < 20) base = 0.52
  else base = 0.68

  if (isWeekend) base += 0.14
  if (session.format === 'IMAX') base += 0.08
  if (session.format === 'VIP') base -= 0.06
  if (d.getTime() > BASE) base *= 0.62

  return Math.max(0.03, Math.min(0.94, base + (r() - 0.5) * 0.16))
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function ticketCode(n: number): string {
  let out = ''
  let v = imgHash('code-' + n)
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[v % CODE_ALPHABET.length]
    v = Math.floor(v / CODE_ALPHABET.length) + 7
  }
  return `SSA-${out}`
}

const CHANNELS: Ticket['channel'][] = ['site', 'app', 'bilheteria', 'totem']

function buildTickets(sessions: Session[], customers: Customer[]): Ticket[] {
  const out: Ticket[] = []
  let id = 1

  for (const session of sessions) {
    const room = ROOMS.find((x) => x.id === session.roomId)!
    const r = rng(imgHash(`tick-${session.id}`))

    const usable: string[] = []
    for (const row of room.rows) {
      for (let n = 1; n <= room.seatsPerRow; n++) {
        const code = `${row}${n}`
        if (!room.blocked.includes(code)) usable.push(code)
      }
    }

    const target = Math.round(usable.length * occupancyTarget(session, r))
    // A plateia enche do meio para as bordas — é o que dá cara de mapa real.
    const midRow = Math.floor(room.rows.length / 2)
    const order = usable
      .map((code) => {
        const rowIdx = room.rows.indexOf(code[0])
        const num = parseInt(code.slice(1), 10)
        const rowScore = Math.abs(rowIdx - midRow)
        const colScore = Math.abs(num - (room.seatsPerRow + 1) / 2) / 2
        return { code, weight: rowScore + colScore + r() * 2.5 }
      })
      .sort((a, b) => a.weight - b.weight)
      .map((x) => x.code)

    const started = new Date(session.startsAt).getTime() < BASE
    let halfSold = 0
    const halfCap = Math.floor(usable.length * 0.4)

    for (let i = 0; i < target; i++) {
      const seat = order[i]
      const wantsHalf = r() < 0.34 && halfSold < halfCap
      if (wantsHalf) halfSold++
      const canceled = r() < 0.035
      const status: Ticket['status'] = canceled ? 'cancelado' : started ? 'usado' : 'valido'

      out.push({
        id,
        code: ticketCode(id),
        sessionId: session.id,
        seat,
        kind: wantsHalf ? 'meia' : 'inteira',
        price: wantsHalf ? session.priceHalf : session.priceFull,
        customerId: 1 + Math.floor(r() * customers.length),
        channel: CHANNELS[Math.floor(r() * CHANNELS.length)],
        status,
        boughtAt: new Date(
          new Date(session.startsAt).getTime() - minutes(30 + Math.floor(r() * 4000))
        ).toISOString(),
      })
      id++
    }
  }

  return out
}

// ---- Semente ------------------------------------------------------------

export interface SeedData {
  genres: Genre[]
  theaters: Theater[]
  rooms: Room[]
  movies: Movie[]
  sessions: Session[]
  tickets: Ticket[]
  customers: Customer[]
  combos: Combo[]
}

/**
 * Reconstrói a semente inteira com as datas ancoradas em "agora".
 *
 * A grade de sessões é relativa: se a demonstração ficar guardada no navegador
 * por muito tempo, todas as sessões já teriam acontecido e o site abriria sem
 * nada em cartaz. O store chama isto de novo quando a semente envelhece.
 */
export function seedData(): SeedData {
  BASE = Date.now()
  const movies = buildMovies()
  const customers = buildCustomers()
  const sessions = buildSessions(movies)
  const tickets = buildTickets(sessions, customers)
  return {
    genres: GENRES,
    theaters: THEATERS,
    rooms: ROOMS,
    movies,
    sessions,
    tickets,
    customers,
    combos: COMBOS,
  }
}
