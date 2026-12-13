import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/Auth.jsx'
import { SiteProvider } from './context/Site.jsx'
import { AcessibilidadeProvider } from './context/Acessibilidade.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AcessibilidadeProvider>
        <AuthProvider>
          <SiteProvider>
            <App />
          </SiteProvider>
        </AuthProvider>
      </AcessibilidadeProvider>
    </BrowserRouter>
  </StrictMode>,
)
