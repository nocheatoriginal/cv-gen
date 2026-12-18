import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/open-sans'
import '@fontsource-variable/open-sans/wght-italic.css'
import '@fontsource-variable/noto-sans'
import '@fontsource-variable/inter'
import '@fontsource-variable/roboto'
import '@fontsource/lato/400.css'
import '@fontsource/lato/400-italic.css'
import '@fontsource/lato/700.css'
import '@fontsource-variable/source-sans-3'
import '@fontsource-variable/ibm-plex-sans'
import '@fontsource-variable/montserrat'
import '@fontsource-variable/raleway'
import '@fontsource-variable/merriweather'
import '@fontsource-variable/lora'
import '@fontsource-variable/eb-garamond'
import '@fontsource-variable/playfair-display'
import '@fontsource-variable/fira-code'
import './app.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
