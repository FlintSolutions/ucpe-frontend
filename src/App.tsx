import { useEffect, useState } from "react"
import Navbar from "./component/Navbar"
import Hero from "./home/hero"
import Section2 from "./home/section2"
import Section3 from "./home/section3"
import Section4 from "./home/section4"

function App() {
  const [zoom, setZoom] = useState(1)

  useEffect(() => {
    const BASE_WIDTH = 1912

    const updateZoom = () => {
      setZoom(window.innerWidth / BASE_WIDTH)
    }

    updateZoom()
    window.addEventListener("resize", updateZoom)

    document.body.style.margin = "0"
    document.body.style.padding = "0"
    document.body.style.overflowX = "hidden"
    document.documentElement.style.overflowX = "hidden"

  }, [])

  return (
    <>
      <div
        className="bg-[#FAFAFA]"
        style={{
          width: "1920px",
          zoom: zoom,
          transformOrigin: "top left",
        }}
      >
        <Navbar />
        <Hero />
        <Section2 />
        <Section3 />
        <Section4 />
      </div>
    </>
  )
}

export default App