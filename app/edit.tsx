import { router, useLocalSearchParams } from 'expo-router'
import { ProfileForm } from '../src/ProfileForm'

/** Edit your profile: all of it, or with `step` just the page that was asked for. */
export default function Edit() {
  const { step } = useLocalSearchParams<{ step?: string }>()
  return <ProfileForm only={step ? Number(step) : undefined} onBack={() => router.back()} onSaved={() => router.back()} />
}
