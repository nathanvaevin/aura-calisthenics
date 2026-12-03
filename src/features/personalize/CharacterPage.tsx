import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { lockScroll } from '@/ui/scrollLock'
import { CharacterStudio } from './CharacterStudio'

/**
 * The athlete's Character Studio on its own, reached from the profile at any time. It has the whole screen: the
 * character stands in all of it and what there is to choose lies over it (see `CharacterStudio`), so the app's own
 * navigation is left outside, and a way back is at its top.
 */
export default function CharacterPage() {
  const navigate = useNavigate()
  // Nothing behind it scrolls: a finger dragged across the character turns it.
  useEffect(() => lockScroll(), [])
  return (
    <div className="fixed inset-0 z-20 bg-(--stage)" data-character-page>
      <CharacterStudio onBack={() => navigate('/profile')} onTheme={() => navigate('/personalize?step=theme')} />
    </div>
  )
}
