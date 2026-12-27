import { router, useLocalSearchParams } from 'expo-router'
import { ProfileForm } from '../src/ProfileForm'

/** Edit your profile: all of it, with `step` just the page that was asked for, or with `from` that page and the ones after it. */
export default function Edit() {
  const { step, from, tab } = useLocalSearchParams<{ step?: string; from?: string; tab?: string }>()
  // Opened straight from a link, there's no page behind it.
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/you'))
  return <ProfileForm only={step ? Number(step) : undefined} from={from ? Number(from) : undefined} scenes={tab === 'scene'} onBack={leave} onSaved={leave} />
}
