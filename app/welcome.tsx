import { SOURCE_URL } from "../lib/wages";

export default function Welcome({ onEnter, opening, error }: { onEnter: () => void; opening: boolean; error: boolean }) {
  return <main className="shell welcome-shell">
    <header className="masthead welcome-masthead">
      <div className="brand">SEATTLE <span>/</span> WAGE ATLAS</div>
      <a className="welcome-source" href={SOURCE_URL} target="_blank" rel="noreferrer">City source <span aria-hidden="true">↗</span></a>
    </header>
    <section className="welcome-story" aria-labelledby="welcome-title">
      <div className="welcome-copy">
        <p className="eyebrow">A CLOSER LOOK AT CITY PAY</p>
        <h1 id="welcome-title">What’s behind<br /><em>Seattle’s</em><br />hourly rates?</h1>
        <p className="welcome-description">Explore how hourly pay differs across city departments and job titles. Start with the big picture, then look closer.</p>
        <button className="welcome-enter" type="button" onClick={onEnter} disabled={opening} aria-busy={opening}>{opening ? "Opening dashboard…" : error ? "Try again" : "Explore Seattle’s pay"} <span aria-hidden="true">→</span></button>
        <p className="welcome-assurance" role="status">{opening ? "Preparing the latest city data…" : <>Public city data <span aria-hidden="true">·</span> No sign-in required</>}</p>
        {error && <p className="welcome-load-error" role="alert">We couldn’t load the city’s latest data. Please try again.</p>}
      </div>
      <div className="welcome-landmark" aria-hidden="true">
        <div className="welcome-needle" />
        <span>SEATTLE, WASHINGTON</span>
      </div>
    </section>
    <div className="welcome-bottom">
      <p>One city. Four ways to look closer.</p>
      <ol className="welcome-steps" aria-label="Inside the dashboard">
        <li><span>01</span> Compare departments</li>
        <li><span>02</span> Explore job titles</li>
        <li><span>03</span> Look beyond averages</li>
        <li><span>04</span> Find exceptions</li>
      </ol>
    </div>
  </main>;
}
