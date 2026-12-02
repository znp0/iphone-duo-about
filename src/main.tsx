import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import Scene from './Scene';
import { DEFAULT_QUIZ_SECONDS, QuizDuration, QuizTimer } from './QuizTiming';
import { contentDelay, flyoverTiming } from './choreography';
import {
  comparisons, comparisonStorage, differences, formatMillions, formatPercent, slides,
  sources, storagePrices, teamMembers, type Slide, type SourceId,
} from './data';
import './style.css';

const optionLetters = ['A', 'B', 'C', 'D'];
const priceTicks = [0, 20, 40, 60, 80];
const priceScale = priceTicks.at(-1)! * 1_000_000;
const number = (index: number) => String(index + 1).padStart(2, '0');
const questionIds = slides.filter(slide => slide.kind === 'quiz').map(slide => slide.id);
const endingHintDelayMs = 1000;
const endingPromptDelayMs = 3000;
const endingVideoTitle = 'CÁCH APPLE THU HÚT KHÁN GIẢ TRONG BUỔI RA MẮT';
const cinemaVideos = {
  rickroll: {
    title: 'Rick Astley — Never Gonna Give You Up',
    src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0',
  },
  apple: {
    title: 'Apple — WWDC 2015',
    src: 'https://www.youtube-nocookie.com/embed/_p8AsQhaVKI?start=574&autoplay=1&playsinline=1&rel=0',
  },
} as const;
type CinemaVideo = keyof typeof cinemaVideos;
type EndingSpot = 'phone' | 'listen';

function ControlIcon({ kind }: { kind: 'left' | 'right' | 'expand' | 'collapse' }) {
  const paths = {
    left: 'M19 12H5m6-6-6 6 6 6',
    right: 'M5 12h14m-6-6 6 6-6 6',
    expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    collapse: 'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5',
  };
  return (
    <svg className="control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={paths[kind]} />
    </svg>
  );
}

function SourceLink({ source, full = false }: { source: SourceId; full?: boolean }) {
  const item = sources[source];
  return (
    <a href={item.url} target="_blank" rel="noreferrer">
      {full ? item.title : item.label}
    </a>
  );
}

function SourceLine({ items, hidden = false }: { items: readonly SourceId[]; hidden?: boolean }) {
  return (
    <p className={hidden ? 'source-line pending' : 'source-line'} aria-hidden={hidden || undefined}>
      <span>Nguồn</span>
      {items.map(source => <SourceLink key={source} source={source} />)}
    </p>
  );
}

function PriceChart() {
  return (
    <figure className="price-chart" aria-label={`Giá tham chiếu của ${comparisons.length} mẫu máy gập ${comparisonStorage}`}>
      <figcaption>Giá tham chiếu · Triệu đồng</figcaption>
      {comparisons.map(({ name, price, source, featured }) => (
        <div className={featured ? 'price-row featured' : 'price-row'} key={name}>
          <div className="price-label">
            <strong>{name}</strong>
            <SourceLink source={source} />
          </div>
          <div className="price-track" aria-hidden="true">
            <span className="price-bar" style={{ width: `${price / priceScale * 100}%` }}>
              {formatMillions(price)}
            </span>
          </div>
          <span className="sr-only">{formatMillions(price)} triệu đồng</span>
        </div>
      ))}
      <div className="price-axis" aria-hidden="true">
        <div className="axis-ticks">
          {priceTicks.map(tick => (
            <span key={tick} style={{ left: `${tick * 1_000_000 / priceScale * 100}%` }}>{tick}</span>
          ))}
        </div>
      </div>
    </figure>
  );
}

function GapFigure({ gap }: { gap: typeof differences[number] }) {
  return (
    <div className="gap-figure">
      <strong>+{formatMillions(gap.difference)}</strong>
      <span className="unit">triệu đồng</span>
      <p>so với {gap.name} <b>+{formatPercent(gap.percent)}%</b></p>
    </div>
  );
}

function Points({ items }: { items: { title: string; text: string }[] }) {
  return (
    <dl className="points" style={{ '--point-count': items.length } as CSSProperties}>
      {items.map(({ title, text }) => (
        <div className="point" key={title}><dt>{title}</dt><dd>{text}</dd></div>
      ))}
    </dl>
  );
}

type QuizTiming = { seconds: number; onSecondsChange?: (seconds: number) => void; delay?: number };

function SlideBody({ slide, revealed, quizTiming, onNavigate }: { slide: Slide; revealed: boolean; quizTiming?: QuizTiming; onNavigate?: (id: string) => void }) {
  switch (slide.kind) {
    case 'agenda':
      return (
        <ol className="agenda-list">
          {slide.sections.map(({ title, text, target }, index) => {
            const content = <><span className="agenda-number" aria-hidden="true">{index + 1}</span><span className="agenda-text"><strong>{title}</strong><span>{text}</span></span></>;
            return (
              <li key={target}>
                {onNavigate ? <button type="button" className="agenda-entry" onClick={() => onNavigate(target)}>{content}</button> : <div className="agenda-entry">{content}</div>}
              </li>
            );
          })}
        </ol>
      );
    case 'game':
      return (
        <p className="intro">
          Mỗi câu có bốn lựa chọn. Lớp có{' '}
          <QuizDuration seconds={quizTiming?.seconds ?? DEFAULT_QUIZ_SECONDS} onChange={quizTiming?.onSecondsChange} />
          {' '}giây chọn A, B, C hoặc D. Người dẫn công bố đáp án và giải thích cách suy luận.
        </p>
      );
    case 'cover':
      return teamMembers.length > 0 ? <p className="members">{teamMembers.join(' · ')}</p> : null;
    case 'overview':
      return (
        <dl className="display-sizes">
          <div><dt>Màn hình ngoài</dt><dd>5,4 inch</dd></div>
          <div><dt>Màn hình trong</dt><dd>7,6 inch</dd></div>
        </dl>
      );
    case 'compare':
      return <PriceChart />;
    case 'differences':
      return <div className="gap-grid">{differences.map(gap => <GapFigure key={gap.name} gap={gap} />)}</div>;
    case 'points':
    case 'recap':
      return slide.points.length > 0 && <Points items={slide.points} />;
    case 'limits':
      return <div className="limit-grid"><GapFigure gap={differences[0]} /><Points items={slide.points} /></div>;
    case 'tiers':
      return (
        <dl className="tier-grid">
          {storagePrices.map(({ storage, price }) => (
            <div key={storage} className={storage === comparisonStorage ? 'comparison-tier' : undefined}>
              <dt>{storage}</dt>
              <dd><strong>{formatMillions(price)}</strong><span className="unit">triệu đồng</span></dd>
            </div>
          ))}
        </dl>
      );
    case 'rivals':
      return (
        <>
          <div className="rival-grid" aria-label="So sánh ưu đãi Apple, Samsung và OPPO">
            {['Apple', 'Samsung', 'OPPO'].map((brand, index) => (
              <section className="rival-brand" key={brand} aria-label={brand}>
                <h2>{brand}</h2>
                <dl className="rival-offers">
                  {slide.rows.map(({ policy, offers }) => (
                    <div className={`rival-offer${offers[index].highlight ? ' rival-highlight' : ''}`} key={policy}>
                      <dt>{policy}</dt>
                      <dd>{offers[index].text}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </>
      );
    case 'proposals':
      return (
        <table className="proposal-table">
          <thead><tr><th scope="col">Thay đổi</th><th scope="col">Lợi ích</th><th scope="col">Đánh đổi</th></tr></thead>
          <tbody>
            {slide.rows.map(item => (
              <tr key={item.change}>
                <th scope="row">{item.change}</th>
                <td data-label="Lợi ích">{item.benefit}</td>
                <td data-label="Đánh đổi">{item.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    case 'quiz': {
      const { options, correct, explanation } = slide.quiz;
      return (
        <>
          <ol className="options" type="A" aria-label="Các lựa chọn">
            {options.map((option, index) => (
              <li className={revealed && index === correct ? 'correct' : undefined} key={option}>
                <span aria-hidden="true">{optionLetters[index]}</span>{option}
              </li>
            ))}
          </ol>
          <div className="quiz-explanation" aria-live="polite">
            {revealed && <p><strong>Đáp án {optionLetters[correct]}.</strong> {explanation}</p>}
          </div>
        </>
      );
    }
    default:
      return null;
  }
}

const sourceGroups = [
  { title: 'Sản phẩm và giá', items: ['appleDuo', 'appleLaunch', 'appleStore', 'samsungFold', 'huawei', 'oppoRetail', 'appleBuy', 'iphone18Pro'] },
  { title: 'Chính sách mua hàng', items: ['tradeIn', 'financing', 'appleMusic'] },
] as const;

function SourcesPanel() {
  return (
    <aside className="sources-panel" aria-label="Nguồn tham khảo">
      <h2>Nguồn tham khảo</h2>
      {sourceGroups.map(group => (
        <div className="source-group" key={group.title}>
          <h3>{group.title}</h3>
          <ul>{group.items.map(source => <li key={source}><SourceLink source={source} full /></li>)}</ul>
        </div>
      ))}
    </aside>
  );
}

function EndingVideoTooltip({ id }: { id: string }) {
  return (
    <span id={id} className="ending-video-tooltip" role="tooltip">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3 13 8 5 13Z" fill="currentColor" /></svg>
      <span>{endingVideoTitle}</span>
    </span>
  );
}

function SlideContent({ slide, revealed, titleId, quizTiming, onEndingClick, endingVideoHint, onNavigate }: { slide: Slide; revealed: boolean; titleId?: string; quizTiming?: QuizTiming; onEndingClick?: () => void; endingVideoHint?: boolean; onNavigate?: (id: string) => void }) {
  const [beforeListen, afterListen] = slide.title.split('lắng nghe');
  return (
    <div className={`slide-content layout-${slide.layout} kind-${slide.kind}`}>
      <div className="slide-copy">
        <p className="chapter">{slide.chapter}</p>
        <h1 id={titleId}>
          {slide.kind === 'closing' && onEndingClick ? (
            <>{beforeListen}<button type="button" className="ending-listen" onClick={onEndingClick} aria-describedby={endingVideoHint ? 'ending-listen-video' : undefined}>
              lắng nghe
              {endingVideoHint && <EndingVideoTooltip id="ending-listen-video" />}
            </button>{afterListen}</>
          ) : slide.title}
          {slide.accent && <span className="title-accent">{slide.accent}</span>}
        </h1>
        {slide.intro && <p className="intro">{slide.intro}</p>}
        {slide.kind === 'quiz' && quizTiming?.delay !== undefined && (
          <QuizTimer key={slide.id} seconds={quizTiming.seconds} revealed={revealed} delay={quizTiming.delay} />
        )}
        <SlideBody slide={slide} revealed={revealed} quizTiming={quizTiming} onNavigate={onNavigate} />
        {slide.note && <p className="note">{slide.note}</p>}
        {slide.sources && <SourceLine items={slide.sources} hidden={slide.kind === 'quiz' && !revealed} />}
      </div>
      {slide.kind === 'closing' && <SourcesPanel />}
    </div>
  );
}

type Navigation = { index: number; previous: number | null; revealed: boolean; presentationAnswers: string[] };

function App() {
  const [{ index, previous, revealed, presentationAnswers }, setNavigation] = useState<Navigation>({
    index: 0,
    previous: null,
    revealed: false,
    presentationAnswers: [],
  });
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [fullscreen, setFullscreen] = useState(false);
  const [quizSeconds, setQuizSeconds] = useState(DEFAULT_QUIZ_SECONDS);
  const [sceneReady, setSceneReady] = useState(false);
  const [phoneCinema, setPhoneCinema] = useState<{ slot: number; ready: boolean; video: CinemaVideo } | null>(null);
  const [cinemaReturning, setCinemaReturning] = useState(false);
  const [endingPeek, setEndingPeek] = useState(false);
  const [endingPrompt, setEndingPrompt] = useState(false);
  const [easterEggSeen, setEasterEggSeen] = useState(false);
  const [endingVisits, setEndingVisits] = useState<EndingSpot[]>([]);
  const [hoveredPhone, setHoveredPhone] = useState<number | null>(null);
  const deck = useRef<HTMLElement>(null);
  const playerSurface = useRef<HTMLDivElement>(null);
  const cinemaDialog = useRef<HTMLDivElement>(null);
  const cinemaClose = useRef<HTMLButtonElement>(null);
  const cinemaPlayer = useRef<HTMLIFrameElement>(null);
  const openCinema = useCallback((slot: number, video: CinemaVideo = 'rickroll') => {
    setEasterEggSeen(true);
    setPhoneCinema(current => current ?? { slot, ready: false, video });
  }, []);
  const closeCinema = useCallback(() => {
    setCinemaReturning(true);
    setPhoneCinema(null);
  }, []);
  const cinemaReturned = useCallback(() => setCinemaReturning(false), []);
  const cinemaReady = useCallback(() => setPhoneCinema(current => current && !current.ready ? { ...current, ready: true } : current), []);
  const cinemaOpen = phoneCinema !== null;
  const cinemaBusy = cinemaOpen || cinemaReturning;
  const markSceneReady = useCallback(() => setSceneReady(true), []);
  const slide = slides[index];
  const chapterNumber = Number(slide.chapter.match(/^(\d+)\./)?.[1]);
  const agenda = slides.find(item => item.kind === 'agenda');
  const chapter = agenda?.kind === 'agenda' ? agenda.sections[chapterNumber - 1] : undefined;
  const headerLabel = slide.kind === 'game' || slide.kind === 'quiz'
    ? 'Câu hỏi tương tác'
    : chapter ? `${chapterNumber} · ${chapter.title}` : 'Nguyên lý Marketing · Nhóm 4';
  const from = previous === null ? null : slides[previous].id;
  const shouldReveal = slide.kind === 'quiz' && !revealed;
  const flyover = !reduced && from === 'value' && slide.id === 'premium';
  const presentationComplete = fullscreen && questionIds.length > 0 && questionIds.every(id => presentationAnswers.includes(id));
  const endingEligible = slide.kind === 'closing' || (slide.id === questionIds.at(-1) && revealed);
  const endingAttention = presentationComplete && !easterEggSeen;
  const remainingEndingSpot = endingVisits.length === 1 ? (endingVisits[0] === 'phone' ? 'listen' : 'phone') : null;
  const endingFollowup = presentationComplete && endingEligible && !cinemaBusy ? remainingEndingSpot : null;
  const showEndingPeek = endingEligible && ((endingAttention && endingPeek) || endingFollowup === 'phone');
  const sceneSlide = showEndingPeek ? 'ending-peek' : slide.id;
  const isClosing = slide.kind === 'closing';

  const openEndingCinema = useCallback((spot: EndingSpot) => {
    if (cinemaBusy) return;
    setEndingVisits(visits => visits.includes(spot) ? visits : [...visits, spot]);
    openCinema(0, spot === remainingEndingSpot ? 'apple' : 'rickroll');
  }, [cinemaBusy, remainingEndingSpot, openCinema]);

  const handlePhoneClick = useCallback((slot: number) => {
    if (cinemaBusy) return;
    if (presentationComplete && endingEligible && sceneSlide === 'ending-peek') openEndingCinema('phone');
    else openCinema(slot);
  }, [cinemaBusy, presentationComplete, endingEligible, sceneSlide, openEndingCinema, openCinema]);

  const handlePhoneHover = useCallback((slot: number | null) => {
    setHoveredPhone(endingFollowup === 'phone' ? slot : null);
  }, [endingFollowup]);

  useLayoutEffect(() => {
    if (!endingEligible || !endingAttention) {
      setEndingPeek(false);
      return;
    }
    // Start when the last answer is revealed, keeping the same deadline
    // if the presenter moves directly into the closing slide.
    const timeout = window.setTimeout(() => setEndingPeek(true), endingHintDelayMs);
    return () => window.clearTimeout(timeout);
  }, [endingEligible, endingAttention]);

  useEffect(() => {
    if (!isClosing || !endingAttention) {
      setEndingPrompt(false);
      return;
    }
    const timeout = window.setTimeout(() => setEndingPrompt(true), endingPromptDelayMs);
    return () => window.clearTimeout(timeout);
  }, [isClosing, endingAttention]);

  function goToSlide(id: string) {
    if (!sceneReady || cinemaBusy) return;
    const target = slides.findIndex(item => item.id === id);
    if (target < 0) return;
    setNavigation(state => state.index === target ? state : { ...state, index: target, previous: state.index, revealed: false });
  }

  function next() {
    if (!sceneReady || cinemaBusy) return;
    // Read at the actual reveal action, including keyboard navigation. Entering
    // fullscreen later must not count answers already revealed in preview.
    const presenting = Boolean(document.fullscreenElement);
    setNavigation(state => {
      const current = slides[state.index];
      if (current.kind === 'quiz' && !state.revealed) {
        return {
          ...state,
          revealed: true,
          presentationAnswers: presenting && !state.presentationAnswers.includes(current.id)
            ? [...state.presentationAnswers, current.id]
            : state.presentationAnswers,
        };
      }
      if (state.index >= slides.length - 1) return state;
      return { ...state, index: state.index + 1, previous: state.index, revealed: false };
    });
  }

  function back() {
    if (!sceneReady || cinemaBusy) return;
    setNavigation(state => state.index > 0
      ? { ...state, index: state.index - 1, previous: state.index, revealed: false }
      : state);
  }

  function first() {
    if (!sceneReady || cinemaBusy) return;
    setNavigation(state => state.index > 0
      ? { ...state, index: 0, previous: state.index, revealed: false, presentationAnswers: [] }
      : state);
  }

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    function update() { setReduced(preference.matches); }
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (!sceneReady) return;
      if (cinemaBusy) {
        if (cinemaOpen && event.key === 'Escape') { event.preventDefault(); closeCinema(); }
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (event.key === ' ' && event.target instanceof HTMLElement && event.target.closest('button, a')) return;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(event.key)) {
        event.preventDefault();
        // Holding the key must not skip the answer reveal.
        if (!event.repeat) next();
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) {
        event.preventDefault();
        if (!event.repeat) back();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sceneReady, cinemaOpen, cinemaBusy, closeCinema]);

  useEffect(() => {
    if (!cinemaBusy) return;
    const previousFocus = document.activeElement;
    cinemaDialog.current?.focus({ preventScroll: true });
    return () => { if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus(); };
  }, [cinemaBusy]);

  useEffect(() => {
    let wasFullscreen = Boolean(document.fullscreenElement);
    function update() {
      const isFullscreen = Boolean(document.fullscreenElement);
      setFullscreen(isFullscreen);
      if (isFullscreen !== wasFullscreen) {
        setNavigation(state => state.presentationAnswers.length ? { ...state, presentationAnswers: [] } : state);
        wasFullscreen = isFullscreen;
      }
    }
    update();
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // Some embedded browsers block fullscreen. Keep the presentation usable.
    }
  }

  return (
    <>
      <main
        ref={deck}
        className={`deck theme-${slide.layout}${flyover ? ' flyover' : ''}${sceneReady ? '' : ' is-preparing'}${cinemaOpen ? ' is-cinema' : ''}${cinemaReturning ? ' is-cinema-returning' : ''}${easterEggSeen ? ' ending-seen' : ''}`}
        data-slide={slide.id}
        data-scene={sceneSlide}
        inert={!sceneReady}
        aria-busy={!sceneReady}
        style={{
          '--flyover-background': `${flyoverTiming.backgroundAt}s`,
        } as CSSProperties}
      >
        <div className="glow" aria-hidden="true" />
        <Scene from={from} slide={sceneSlide} reduced={reduced} onReady={markSceneReady} activePhone={phoneCinema?.slot ?? null} onPhoneClick={handlePhoneClick} onPhoneHover={handlePhoneHover} onCinemaReady={cinemaReady} onCinemaReturned={cinemaReturned} eventSource={deck} playerSurface={playerSurface} endingPrompt={endingPrompt} />
        <div className="reading-shade" aria-hidden="true" />
        <header className="topbar" inert={cinemaBusy}>
          <button className="brand" onClick={first} aria-label="iPhone Duo · Về slide mở đầu">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M6 4h5.5C16.75 4 20 7 20 12s-3.25 8-8.5 8H6V4Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M10 7.5v9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".45" />
              </svg>
            </span>
            <span>iPhone Duo</span>
          </button>
          <span>{headerLabel}</span>
        </header>
        {flyover && previous !== null && (
          <section className="slide-frame outgoing-slide" aria-hidden="true" inert>
            <SlideContent slide={slides[previous]} revealed={false} />
          </section>
        )}
        <section
          key={slide.id}
          className={`slide-frame frame-${slide.layout}`}
          style={{ '--copy-delay': `${reduced ? 0 : contentDelay(from, slide.id)}s` } as CSSProperties}
          aria-labelledby="slide-title"
          inert={cinemaBusy}
        >
          <SlideContent
            slide={slide}
            revealed={revealed}
            titleId="slide-title"
            onEndingClick={presentationComplete ? () => openEndingCinema('listen') : undefined}
            endingVideoHint={endingFollowup === 'listen'}
            onNavigate={goToSlide}
            quizTiming={{ seconds: quizSeconds, onSecondsChange: setQuizSeconds, delay: reduced ? 0 : contentDelay(from, slide.id) + .35 }}
          />
        </section>
        <footer className="bottom-bar" inert={cinemaBusy}>
          <div className="position" role="status">
            <strong>{number(index)}</strong><span>/ {slides.length}</span>
            <div className="progress" aria-hidden="true">
              <div style={{ width: `${(index + 1) / slides.length * 100}%` }} />
            </div>
          </div>
          <div className="controls" aria-label="Điều hướng slide">
            {document.fullscreenEnabled && (
              <button onClick={toggleFullscreen} aria-label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}>
                <ControlIcon kind={fullscreen ? 'collapse' : 'expand'} />
              </button>
            )}
            <button onClick={back} disabled={index === 0} aria-label="Slide trước"><ControlIcon kind="left" /></button>
            <button
              className={shouldReveal ? 'show-answer' : undefined}
              onClick={next}
              disabled={index === slides.length - 1}
              aria-label={shouldReveal ? 'Hiện đáp án' : 'Slide tiếp theo'}
            >
              {shouldReveal ? 'Hiện đáp án' : <ControlIcon kind="right" />}
            </button>
          </div>
        </footer>
        {showEndingPeek && slide.kind === 'closing' && !cinemaOpen && (
          <button
            className={`ending-invitation${endingFollowup === 'phone' ? ' has-video-hint' : ''}${hoveredPhone === 0 ? ' is-phone-hovered' : ''}`}
            type="button"
            onClick={() => openEndingCinema('phone')}
            aria-label="One more thing… Mở điện thoại"
            aria-describedby={endingFollowup === 'phone' ? 'ending-phone-video' : undefined}
          >
            One more thing…
            {endingFollowup === 'phone' && <EndingVideoTooltip id="ending-phone-video" />}
          </button>
        )}
        {phoneCinema && (
          <>
            <div className="phone-cinema-scrim" onClick={closeCinema} />
            <div
              ref={cinemaDialog}
              className="phone-cinema"
              role="dialog"
              aria-modal="true"
              aria-label="Trình phát trên điện thoại"
              tabIndex={-1}
              onKeyDown={event => {
                if (event.key !== 'Tab' || event.target !== event.currentTarget) return;
                event.preventDefault();
                (event.shiftKey ? cinemaPlayer.current ?? cinemaClose.current : cinemaClose.current)?.focus();
              }}
            >
              <span className="sr-only" tabIndex={0} onFocus={() => (cinemaPlayer.current ?? cinemaClose.current)?.focus()} />
              <button ref={cinemaClose} className="phone-cinema-close" onClick={closeCinema} aria-label="Đóng video và quay lại slide">
                <span aria-hidden="true">×</span>
              </button>
              <div ref={playerSurface} className={`phone-cinema-screen${phoneCinema.ready ? ' is-ready' : ''}`}>
                {phoneCinema.ready && (
                  <iframe
                    ref={cinemaPlayer}
                    title={cinemaVideos[phoneCinema.video].title}
                    src={cinemaVideos[phoneCinema.video].src}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                )}
              </div>
              <span className="sr-only" tabIndex={0} onFocus={() => cinemaClose.current?.focus()} />
            </div>
          </>
        )}
      </main>
      {!sceneReady && (
        <div className="preparing" role="status" aria-live="polite">
          <div className="preparing-content">
            <span className="preparing-brand" aria-hidden="true">iPhone Duo</span>
            <p>Chuẩn bị bài thuyết trình</p>
            <div className="preparing-line" aria-hidden="true" />
          </div>
        </div>
      )}
      <div className="print-deck">
        {slides.map((item, i) => (
          <article className="print-slide" key={item.id}>
            <div className="print-page">{number(i)} / {slides.length}</div>
            <SlideContent slide={item} revealed quizTiming={{ seconds: quizSeconds }} />
          </article>
        ))}
      </div>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
