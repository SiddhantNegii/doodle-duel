const path = require('path')

module.exports = {
  content: [path.join(__dirname, 'src/**/*.{js,jsx}')],
  theme: {
    extend: {
      colors: {
        ink: '#0B0614',
        night: '#161120',
        violet: '#2A0E4F',
        panel: '#231D2C',
        'panel-hi': '#2E2737',
        haze: '#EADEF4',
        magenta: '#FF2E88',
        teal: '#00E0C6',
        gold: '#FFC531',
        lime: '#B6FF3B',
        blood: '#E5243B',
        paper: '#FFF6E5'
      },
      fontFamily: {
        display: ['var(--font-display)', 'Impact', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        'hard-sm': '2px 2px 0 #0B0614',
        hard: '4px 4px 0 #0B0614',
        'hard-md': '6px 6px 0 #0B0614',
        'hard-lg': '8px 8px 0 #0B0614'
      },
      keyframes: {
        rise: { from: { opacity: 0, transform: 'translateY(14px)' } },
        pop: { '0%': { opacity: 0, transform: 'scale(.6)' }, '70%': { transform: 'scale(1.06)' } },
        slam: { '0%': { opacity: 0, transform: 'scale(2.4) rotate(-8deg)' }, '60%': { opacity: 1, transform: 'scale(.94) rotate(-2deg)' } },
        'slide-in': { from: { opacity: 0, transform: 'translateX(18px)' } },
        grow: { from: { transform: 'scaleY(0)' } },
        flash: { '0%': { opacity: 0.9 }, to: { opacity: 0 } },
        shake: { '25%': { transform: 'translate(-2px, 1px) rotate(-1deg)' }, '75%': { transform: 'translate(2px, -1px) rotate(1deg)' } },
        drift: { to: { transform: 'translate3d(-60px, 30px, 0)' } },
        blink: { '50%': { opacity: 0.25 } },
        spark: { '0%, 100%': { transform: 'scale(1) rotate(0deg)' }, '50%': { transform: 'scale(1.35) rotate(25deg)' } },
        burst: { '0%': { transform: 'scale(0) rotate(-20deg)', opacity: 1 }, '60%': { transform: 'scale(1.15) rotate(6deg)', opacity: 1 }, '100%': { transform: 'scale(1.3) rotate(10deg)', opacity: 0 } },
        shockwave: { '0%': { transform: 'scale(0.2)', opacity: 1 }, '100%': { transform: 'scale(3)', opacity: 0 } },
        whiteout: { '0%': { opacity: 1 }, '100%': { opacity: 0 } },
        quake: { '0%, 100%': { transform: 'translate(0, 0)' }, '20%': { transform: 'translate(-8px, 5px)' }, '40%': { transform: 'translate(7px, -6px)' }, '60%': { transform: 'translate(-5px, -3px)' }, '80%': { transform: 'translate(4px, 4px)' } },
        debris: { '0%': { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 }, '100%': { transform: 'translate(var(--dx), var(--dy)) rotate(var(--spin))', opacity: 0 } }
      },
      animation: {
        rise: 'rise .45s cubic-bezier(.2,.8,.2,1) both',
        pop: 'pop .4s cubic-bezier(.2,.8,.2,1) both',
        slam: 'slam .55s cubic-bezier(.2,.8,.2,1) both',
        'slide-in': 'slide-in .3s cubic-bezier(.2,.8,.2,1) both',
        grow: 'grow .7s cubic-bezier(.2,.8,.2,1) both',
        flash: 'flash .9s ease-out both',
        shake: 'shake .25s linear infinite',
        drift: 'drift 18s ease-in-out infinite alternate',
        blink: 'blink 1.2s ease-in-out infinite',
        spark: 'spark .18s ease-in-out infinite',
        burst: 'burst .9s cubic-bezier(.2,.8,.2,1) both',
        shockwave: 'shockwave .8s ease-out both',
        whiteout: 'whiteout .45s ease-out both',
        quake: 'quake .45s linear both',
        debris: 'debris .9s cubic-bezier(.2,.8,.2,1) both'
      }
    }
  }
}
