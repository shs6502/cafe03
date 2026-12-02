import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'

const stocks = [
  { symbol: 'AAPL', name: 'Apple' },
  { symbol: 'MSFT', name: 'Microsoft' },
  { symbol: 'TSLA', name: 'Tesla' },
  { symbol: 'META', name: 'Meta' },
] as const

type StockSymbol = (typeof stocks)[number]['symbol']

type FinnhubQuote = {
  c: number
  d: number
  dp: number
  pc: number
}

type QuoteState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; quote: FinnhubQuote; fetchedAt: Date }

const isFinnhubQuote = (value: unknown): value is FinnhubQuote => {
  if (typeof value !== 'object' || value === null) return false

  const quote = value as Record<string, unknown>
  return ['c', 'd', 'dp', 'pc'].every(
    (field) => typeof quote[field] === 'number' && Number.isFinite(quote[field]),
  )
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

const menuItems = [
  {
    number: '01',
    name: '로즈마리 크림 라떼',
    description: '은은한 허브 향과 벨벳처럼 부드러운 크림',
    price: '8,500',
    image:
      'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=85',
    alt: '크림을 올린 아이스 커피',
  },
  {
    number: '02',
    name: '다크 초콜릿 모카',
    description: '깊은 에스프레소에 녹아든 다크 초콜릿',
    price: '9,000',
    image:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=85',
    alt: '따뜻한 카페 모카',
  },
  {
    number: '03',
    name: '바닐라 빈 마들렌',
    description: '마다가스카르 바닐라를 넣어 구운 작은 디저트',
    price: '4,500',
    image:
      'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=85',
    alt: '갓 구운 페이스트리',
  },
  {
    number: '04',
    name: '얼그레이 밀크티',
    description: '베르가못 향을 담은 진한 홍차와 부드러운 우유',
    price: '7,500',
    image:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85',
    alt: '따뜻한 차와 커피가 놓인 테이블',
  },
  {
    number: '05',
    name: '플로럴 플랫 화이트',
    description: '더블 리스트레토와 고운 밀크폼의 조화',
    price: '7,500',
    image:
      'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=900&q=85',
    alt: '섬세한 라테 아트가 담긴 플랫 화이트',
  },
  {
    number: '06',
    name: '솔티드 카라멜 라떼',
    description: '수제 카라멜과 소금 한 꼬집을 더한 라떼',
    price: '8,000',
    image:
      'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=85',
    alt: '따뜻한 라떼 한 잔',
  },
  {
    number: '07',
    name: '자몽 로즈마리 에이드',
    description: '산뜻한 자몽과 향긋한 로즈마리를 담은 에이드',
    price: '8,500',
    image:
      'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85',
    alt: '과일과 허브를 곁들인 시원한 음료',
  },
  {
    number: '08',
    name: '캐모마일 블렌드 티',
    description: '은은한 꽃향으로 하루를 포근하게 마무리하는 차',
    price: '7,000',
    image:
      'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85',
    alt: '따뜻하게 우려낸 허브티',
  },
]

function App() {
  const apiKey = import.meta.env.VITE_FINNHUB_API_KEY?.trim()
  const requestController = useRef<AbortController | null>(null)
  const [quotes, setQuotes] = useState<Record<StockSymbol, QuoteState>>({
    AAPL: { status: 'loading' },
    MSFT: { status: 'loading' },
    TSLA: { status: 'loading' },
    META: { status: 'loading' },
  })

  const refreshQuotes = useCallback(() => {
    requestController.current?.abort()

    if (!apiKey) {
      const message = '.env.local에 VITE_FINNHUB_API_KEY를 설정해 주세요.'
      setQuotes({
        AAPL: { status: 'error', message },
        MSFT: { status: 'error', message },
        TSLA: { status: 'error', message },
        META: { status: 'error', message },
      })
      return
    }

    const controller = new AbortController()
    requestController.current = controller
    setQuotes({
      AAPL: { status: 'loading' },
      MSFT: { status: 'loading' },
      TSLA: { status: 'loading' },
      META: { status: 'loading' },
    })

    stocks.forEach(async ({ symbol }) => {
      try {
        const query = new URLSearchParams({ symbol, token: apiKey })
        const response = await fetch(
          `https://finnhub.io/api/v1/quote?${query.toString()}`,
          { signal: controller.signal },
        )

        if (!response.ok) {
          const message = response.status === 401 || response.status === 403
            ? 'API 키 또는 Finnhub 권한을 확인해 주세요.'
            : response.status === 429
              ? '요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.'
              : `주가 정보를 불러오지 못했습니다. (HTTP ${response.status})`
          throw new Error(message)
        }

        const payload: unknown = await response.json()
        if (!isFinnhubQuote(payload) || payload.c <= 0) {
          throw new Error('유효한 시세 정보를 받지 못했습니다.')
        }

        setQuotes((current) => ({
          ...current,
          [symbol]: { status: 'ready', quote: payload, fetchedAt: new Date() },
        }))
      } catch (error) {
        if (controller.signal.aborted) return

        setQuotes((current) => ({
          ...current,
          [symbol]: {
            status: 'error',
            message: error instanceof Error
              ? error.message
              : '네트워크 오류로 주가를 불러오지 못했습니다.',
          },
        }))
      }
    })
  }, [apiKey])

  useEffect(() => {
    refreshQuotes()
    return () => requestController.current?.abort()
  }, [refreshQuotes])

  return (
    <div className="site-shell">
      <div className="announcement">
        <span className="announcement-star" aria-hidden="true">✳</span>
        오후의 여유를 위한 한 잔, 매일 오전 10시부터
        <span className="announcement-star" aria-hidden="true">✳</span>
      </div>

      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="벨루티 카페 홈">
          <span className="wordmark-ornament" aria-hidden="true">❧</span>
          <span className="wordmark-name">BELLE ÉPOQUE</span>
          <span className="wordmark-subtitle">CAFÉ · SEOUL</span>
        </a>
        <nav className="main-nav" aria-label="주요 메뉴">
          <a href="#story">우리의 이야기</a>
          <a href="#menu">메뉴</a>
          <a href="#space">공간</a>
          <a href="#visit">방문 안내</a>
        </nav>
        <a className="header-reservation" href="#visit">
          자리 예약 <span aria-hidden="true">↗</span>
        </a>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <p className="eyebrow"><span /> A LITTLE PAUSE IN THE CITY</p>
            <h1>
              시간이 천천히
              <br />
              흐르는 곳,
              <br />
              <em>벨 에포크.</em>
            </h1>
            <p className="hero-description">
              오래된 유럽의 살롱처럼, 익숙한 하루에
              <br className="desktop-break" /> 우아한 쉼표를 놓아드립니다.
            </p>
            <a className="gold-button" href="#menu">
              우리의 메뉴 만나기 <span aria-hidden="true">→</span>
            </a>
            <div className="hero-note">
              <span className="note-line" />
              <span>EST. 2024 · SEONGSU-DONG</span>
            </div>
          </div>

          <div className="hero-visual" role="img" aria-label="따뜻한 햇살이 비치는 유럽풍 카페 테이블">
            <div className="hero-image" />
            <div className="hero-frame" />
            <div className="hero-seal">
              <span className="seal-top">BELLE ÉPOQUE</span>
              <span className="seal-flower" aria-hidden="true">✳</span>
              <span className="seal-bottom">SLOW DOWN · SAVOR</span>
            </div>
            <p className="image-caption">A moment, just for you.</p>
          </div>
          <span className="hero-side-note">A SALON FOR THE SENSES</span>
        </section>

        <section className="intro-section" id="story">
          <p className="eyebrow centered-eyebrow">NOT JUST A COFFEE, A CEREMONY</p>
          <h2>작은 순간을, <em>아름답게.</em></h2>
          <p className="intro-copy">
            손으로 고른 원두, 천천히 우려낸 차, 그리고 갓 구운 디저트.
            <br className="desktop-break" />
            벨 에포크는 당신의 평범한 오후가 오래 기억되기를 바랍니다.
          </p>
          <div className="flourish-divider" aria-hidden="true"><span>❧</span></div>
        </section>

        <section className="menu-section" id="menu">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FROM OUR SALON</p>
              <h2>오늘의 <em>작은 사치</em></h2>
            </div>
            <a className="text-link" href="#visit">전체 메뉴 보기 <span aria-hidden="true">↗</span></a>
          </div>
          <div className="menu-grid">
            {menuItems.map((item) => (
              <article className="menu-card" key={item.number}>
                <div className="menu-image-wrap">
                  <img src={item.image} alt={item.alt} loading="lazy" />
                  <span className="menu-number">{item.number}</span>
                </div>
                <div className="menu-card-copy">
                  <div className="menu-title-line">
                    <h3>{item.name}</h3>
                    <span className="menu-price">{item.price}</span>
                  </div>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
          <section className="market-strip" aria-labelledby="market-title">
            <div className="market-heading">
              <div>
                <p className="eyebrow">A GLIMPSE AT THE MARKET</p>
                <h3 id="market-title">오늘의 <em>미국 주식</em></h3>
              </div>
              <button
                className="market-refresh"
                type="button"
                onClick={refreshQuotes}
                disabled={Object.values(quotes).some((quote) => quote.status === 'loading')}
              >
                다시 불러오기 <span aria-hidden="true">↻</span>
              </button>
            </div>
            <div className="market-grid" aria-live="polite">
              {stocks.map(({ symbol, name }) => {
                const state = quotes[symbol]
                return (
                  <article className="market-card" key={symbol}>
                    <div className="market-company">
                      <span className="market-monogram" aria-hidden="true">
                        {symbol.slice(0, 1)}
                      </span>
                      <div>
                        <h4>{name}</h4>
                        <span className="market-symbol">{symbol} · NASDAQ</span>
                      </div>
                    </div>
                    {state.status === 'loading' && (
                      <p className="market-message">시세를 불러오는 중입니다…</p>
                    )}
                    {state.status === 'error' && (
                      <p className="market-message market-error" role="status">{state.message}</p>
                    )}
                    {state.status === 'ready' && (
                      <div className="market-quote">
                        <strong>{currencyFormatter.format(state.quote.c)}</strong>
                        <span className={state.quote.d >= 0 ? 'market-change positive' : 'market-change negative'}>
                          {state.quote.d >= 0 ? '▲' : '▼'}{' '}
                          {currencyFormatter.format(Math.abs(state.quote.d))} (
                          {state.quote.dp.toFixed(2)}%)
                        </span>
                        <span className="market-updated">
                          조회 {state.fetchedAt.toLocaleTimeString('ko-KR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </section>
        </section>

        <section className="space-section" id="space">
          <div className="space-image" role="img" aria-label="햇빛이 드는 고풍스러운 카페 내부" />
          <div className="space-copy">
            <p className="eyebrow">A PLACE TO LINGER</p>
            <h2>서두르지 않아도<br /><em>괜찮은 오후.</em></h2>
            <p>
              오래된 나무의 온기와 창가에 번지는 오후의 빛.
              혼자만의 시간도, 다정한 대화도 편안히 머물 수 있도록
              정성껏 준비했습니다.
            </p>
            <a className="text-link" href="#visit">공간 둘러보기 <span aria-hidden="true">→</span></a>
          </div>
        </section>

        <section className="visit-section" id="visit">
          <span className="visit-ornament" aria-hidden="true">✳</span>
          <p className="eyebrow centered-eyebrow">WE’LL SAVE YOU A SEAT</p>
          <h2>당신의 오후를<br /><em>기다리고 있을게요.</em></h2>
          <div className="visit-details">
            <p><span>ADDRESS</span>서울 성동구 서울숲길 24, 2층</p>
            <p><span>HOURS</span>매일 10:00 – 21:00 · 라스트 오더 20:30</p>
          </div>
          <a className="gold-button" href="https://map.kakao.com/?q=서울숲길%2024">
            오시는 길 <span aria-hidden="true">↗</span>
          </a>
        </section>
      </main>

      <footer className="site-footer">
        <a className="footer-wordmark" href="#home">BELLE ÉPOQUE</a>
        <p>고요한 취향이 머무는 곳 · 서울 성수</p>
        <div className="footer-bottom">
          <span>© 2024 BELLE ÉPOQUE CAFÉ. ALL RIGHTS RESERVED.</span>
          <div><a href="#visit">INSTAGRAM</a><a href="#visit">CONTACT</a></div>
        </div>
      </footer>
    </div>
  )
}

export default App
