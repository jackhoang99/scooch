import { Alert, Linking } from 'react-native'

/** Open a link, a map or the phone's dialler. If nothing on this phone can, show what it was so it can be used by hand. */
export const openLink = (url: string) =>
  void Linking.openURL(url).catch(() => Alert.alert('Không mở được · Can’t open this', url.replace(/^(tel|mailto):/, '')))
