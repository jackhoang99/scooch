import 'react-native-svg'

// The icon package passes className, which its own types forgot to allow.
declare module 'react-native-svg' {
  interface SvgProps {
    className?: string
  }
}
