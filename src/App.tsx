import logo from './assets/ELENNA.png'
import './App.css'

function App() {
  return (
    <main className="page">
      <img src={logo} className="logo" alt="Elenna" width="520" height="300" />

      <p className="eyebrow">Piel &amp; Lino</p>
      <h1 className="headline">Próximamente</h1>
      <p className="lede">
        Estamos curtiendo, tejiendo y cosiendo con calma.
        Página en desarrollo — muy pronto en <strong>elenna.com.mx</strong>.
      </p>

      <div className="rule" />

      <div className="categories">
        <span>Bolsas de piel</span>
        <span className="dot">·</span>
        <span>Ropa de lino boho</span>
      </div>

      <a
        className="insta"
        href="https://instagram.com/elenna.com.mx"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="5"></rect>
          <circle cx="12" cy="12" r="4.2"></circle>
          <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none"></circle>
        </svg>
        @elenna.com.mx
      </a>

      <p className="foot">elenna.com.mx — hecho a mano, hecho para durar</p>
    </main>
  )
}

export default App
