import { NavLink, Route, Routes, Link } from 'react-router-dom'
import { Board } from './pages/Board'
import { VaultPage } from './pages/VaultPage'
import { Portfolio } from './pages/Portfolio'
import { MerchantDesk } from './pages/MerchantDesk'
import { Registry } from './pages/Registry'
import { FaucetButton, Logo, WalletButton } from './components/ui'
import { useChain } from './lib/chain'
import { fmtUsd } from './lib/format'
import { explorerAddress, PROGRAM_ID } from './lib/program'

export default function App() {
  const { usdc, canSign } = useChain()
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="wordmark" aria-label="PoolX home">
            <Logo /> PoolX
          </Link>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>
              Vaults
            </NavLink>
            <NavLink to="/portfolio">Portfolio</NavLink>
            <NavLink to="/merchant">
              <span className="hide-sm-inline">Merchant desk</span>
              <span className="show-sm-inline">Merchant</span>
            </NavLink>
            <NavLink to="/registry">Registry</NavLink>
          </nav>
          <div className="topbar-right">
            <span className="net-tag">Devnet</span>
            {canSign && usdc !== null && <span className="wallet-bal">{fmtUsd(usdc)} USDC</span>}
            {canSign && (
              <span className="hide-sm">
                <FaucetButton />
              </span>
            )}
            <WalletButton />
          </div>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Board />} />
          <Route path="/vault/:address" element={<VaultPage />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/merchant" element={<MerchantDesk />} />
          <Route path="/registry" element={<Registry />} />
          <Route
            path="*"
            element={
              <div className="page">
                <div className="empty">
                  <h2>That page isn't here</h2>
                  <Link className="btn" to="/">
                    Back to vaults
                  </Link>
                </div>
              </div>
            }
          />
        </Routes>
      </main>
      <footer className="footer">
        <span>Solana devnet demo · test USDC, no real money</span>
        <a href={explorerAddress(PROGRAM_ID.toBase58())} target="_blank" rel="noreferrer">
          Program on Explorer
        </a>
      </footer>
    </>
  )
}
