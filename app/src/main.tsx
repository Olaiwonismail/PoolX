import { StrictMode, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import type { Adapter } from '@solana/wallet-adapter-base'
import { BrowserRouter } from 'react-router-dom'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui'
import '@solana/wallet-adapter-react-ui/styles.css'
import './index.css'
import App from './App.tsx'
import { RPC_URL } from './lib/program'
import { ChainProvider } from './lib/chain'
import { ToastProvider } from './lib/toast'

// Wallets that implement Wallet Standard (Phantom, Solflare, Backpack...) are detected automatically.
// In dev builds you can opt in to a throwaway test wallet (see src/dev/burner.ts); production never loads it.
function Wallets({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<Adapter[]>([])
  useEffect(() => {
    if (import.meta.env.DEV && localStorage.getItem('poolx-burner') === '1') {
      void import('./dev/burner').then((m) => setWallets([new m.DevBurnerWalletAdapter()]))
    }
  }, [])
  return (
    <WalletProvider wallets={wallets} autoConnect>
      {children}
    </WalletProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConnectionProvider endpoint={RPC_URL} config={{ commitment: 'confirmed' }}>
      <Wallets>
        <WalletModalProvider>
          <ChainProvider>
            <ToastProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </ToastProvider>
          </ChainProvider>
        </WalletModalProvider>
      </Wallets>
    </ConnectionProvider>
  </StrictMode>,
)
