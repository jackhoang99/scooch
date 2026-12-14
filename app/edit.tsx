import { router } from 'expo-router'
import { ProfileForm } from '../src/ProfileForm'

export default function Edit() {
  return <ProfileForm onBack={() => router.back()} onSaved={() => router.back()} />
}
