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
// static cuts (no variable font): Chrome embeds them as real TrueType fonts in
// the PDF instead of Type 3, which applicant tracking systems read more reliably
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/400-italic.css'
import '@fontsource/source-sans-3/500.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/source-sans-3/600-italic.css'
import '@fontsource/source-sans-3/700.css'
import '@fontsource/source-sans-3/700-italic.css'
import '@fontsource-variable/ibm-plex-sans'
import '@fontsource-variable/montserrat'
import '@fontsource-variable/raleway'
import '@fontsource-variable/merriweather'
import '@fontsource-variable/lora'
import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/400-italic.css'
import '@fontsource/eb-garamond/500.css'
import '@fontsource/eb-garamond/600.css'
import '@fontsource/eb-garamond/600-italic.css'
import '@fontsource/eb-garamond/700.css'
import '@fontsource/eb-garamond/700-italic.css'
import '@fontsource-variable/playfair-display'
import '@fontsource-variable/fira-code'
import './app.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
