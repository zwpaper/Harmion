import { useEffect } from 'react'

const useChangeThemeColor = () => {
  useEffect(() => {
    const themeColor = document.querySelector("meta[name='theme-color']")
    themeColor?.setAttribute('content', '#08090d')
  }, [])
}

export default useChangeThemeColor
