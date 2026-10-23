import { Anton, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { GameProvider } from '@/contexts/gamecontext'
import Backdrop from '@/components/backdrop'
import SoundToggle from '@/components/soundtoggle'

const display = Anton({ weight: '400', subsets: ['latin'], variable: '--font-display' })
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans' })

export const metadata = {
  title: 'Doodlebomb',
  description: 'Draw fast before the bomb goes off. A real-time multiplayer drawing and guessing game.'
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <Backdrop />
        <GameProvider>{children}</GameProvider>
        <SoundToggle floating />
      </body>
    </html>
  )
}
