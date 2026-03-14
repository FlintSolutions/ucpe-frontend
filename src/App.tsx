import { useEffect, useRef, useState } from "react"
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import Navbar from "./component/Navbar"
import Hero from "./home/hero"
import Section2 from "./home/section2"
import Section3 from "./home/section3"
import Section4 from "./home/section4"
import Footer from "./home/Footer";

const MOBILE_BREAKPOINT = 768
const BASE_WIDTH = 1440

function AppInner() {
  const { t } = useTheme()
  const [zoom, setZoom] = useState(1)
  const [isMobile, setIsMobile] = useState(false)
  const [introVisible, setIntroVisible] = useState(true)
  const [introFading, setIntroFading] = useState(false)
  const innerRef = useRef<HTMLDivElement>(null)
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined)

  useEffect(() => {
    document.body.style.margin = "0"
    document.body.style.padding = "0"
    document.body.style.overflowX = "hidden"
    document.documentElement.style.overflowX = "hidden"
    document.body.style.maxWidth = "100vw"
    document.documentElement.style.maxWidth = "100vw"

    const update = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT
      setIsMobile(mobile)
      const newZoom = mobile ? 1 : window.innerWidth / BASE_WIDTH
      setZoom(newZoom)
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isMobile) { setScaledHeight(undefined); return }
    const el = innerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      setScaledHeight(el.scrollHeight * zoom)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [zoom, isMobile])

  useEffect(() => {
    const fadeTimer = setTimeout(() => setIntroFading(true), 300)
    const removeTimer = setTimeout(() => setIntroVisible(false), 1000)
    return () => { clearTimeout(fadeTimer); clearTimeout(removeTimer) }
  }, [])

  return (
    <>
      {introVisible && (
        <div style={{
          position: "fixed", inset: 0,
          backgroundColor: "#000000",
          zIndex: 9999,
          opacity: introFading ? 0 : 1,
          transition: introFading ? "opacity 0.7s ease" : "none",
          pointerEvents: introFading ? "none" : "all",
        }} />
      )}

      <div style={{
        height: scaledHeight,
        backgroundColor: t.bg,
        transition: "background-color 0.3s ease",
        overflowY: "hidden",
        overflowX: "hidden",
        maxWidth: "100vw",
      }}>
        <div
          ref={innerRef}
          style={{
            width: isMobile ? "100%" : `${BASE_WIDTH}px`,
            zoom: isMobile ? 1 : zoom,
            transformOrigin: "top left",
            backgroundColor: t.bg,
            transition: "background-color 0.3s ease",
          }}
        >
          <Navbar />
          <Hero />
          <Section2 />
          <Section3 />
          <Section4 />
          <Footer />
        </div>
      </div>
    </>
  )
}

function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  )
}

export default App