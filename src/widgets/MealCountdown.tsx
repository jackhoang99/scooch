import { HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui'
import { activityBackgroundTint, font, foregroundStyle, frame, lineLimit, monospacedDigit, padding, progressViewStyle, resizable, tint } from '@expo/ui/swift-ui/modifiers'
import { createLiveActivity } from 'expo-widgets'
import type { LiveActivityEnvironment } from 'expo-widgets'

/** What the lock screen shows for a meal you have a seat at. Words come in the phone's app language. */
export type MealCountdownProps = {
  title: string
  place: string
  /** When the meal starts, in milliseconds. */
  at: number
  /** When the countdown began, for the bar that fills up to the meal. */
  from: number
  /** The title and place on one line, for under the bar. */
  line: string
  /** "Starts in" before the meal, "Started" once it has. */
  label: string
  /** Who has checked in, like "3/5 here". */
  here: string
  /** The last minute has come: show seconds. */
  secs: boolean
  /** The Scooch logo, copied where the lock screen can read it. Empty if that failed. */
  logo: string
}

/**
 * The lock-screen and Dynamic Island countdown. It runs on the phone's widget
 * side, so everything it needs is declared inside: no hooks, no outside values.
 */
function MealCountdown(props: MealCountdownProps, environment: LiveActivityEnvironment) {
  'widget'
  const ink = '#101A3A'
  const sun = environment.isLuminanceReduced ? '#FFFFFF' : '#FFC928'
  const soft = '#FFFFFFB3'
  const start = new Date(props.at)
  // Hours and minutes until the last minute, then seconds. The app redraws it a minute
  // before when it's open; it also goes stale then, for when iOS redraws by itself.
  const last = props.secs || !!environment.isStale || props.at - Date.now() <= 60000
  const clock = (size: number) =>
    last ? (
      <Text timerInterval={{ lower: new Date(Math.min(Date.now(), props.at)), upper: start }} countsDown modifiers={[font({ size, weight: 'bold', design: 'rounded' }), monospacedDigit(), foregroundStyle(sun), lineLimit(1)]} />
    ) : (
      <Text date={start} dateStyle="hoursMinutes" modifiers={[font({ size, weight: 'bold', design: 'rounded' }), monospacedDigit(), foregroundStyle(sun), lineLimit(1)]} />
    )
  // The Scooch frog on its own, no container: Apple asks for a logo mark, not the app icon.
  const logo = (size: number) =>
    props.logo ? <Image uiImage={props.logo} modifiers={[resizable(), frame({ width: size, height: size })]} /> : <Image systemName="fork.knife" size={size * 0.7} color={sun} />
  // Fills up from when the countdown began until the meal, on its own, like a delivery's progress.
  const span = { lower: new Date(Math.min(props.from, props.at - 60000)), upper: start }
  const bar = <ProgressView timerInterval={span} countsDown={false} modifiers={[progressViewStyle('linear'), tint(sun)]} />
  const ring = (size: number) => <ProgressView timerInterval={span} countsDown={false} modifiers={[progressViewStyle('circular'), tint(sun), frame({ width: size, height: size })]} />
  return {
    banner: (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 14 }), activityBackgroundTint(ink)]}>
        <HStack spacing={10}>
          <VStack alignment="leading" spacing={0}>
            <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(soft), lineLimit(1)]}>{props.label}</Text>
            {clock(24)}
          </VStack>
          <Spacer />
          {logo(44)}
        </HStack>
        {bar}
        <HStack spacing={6}>
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle('#FFFFFF'), lineLimit(1)]}>{props.line}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(sun), lineLimit(1)]}>{props.here}</Text>
        </HStack>
      </VStack>
    ),
    compactLeading: logo(24),
    compactTrailing: ring(20),
    minimal: ring(20),
    expandedLeading: <VStack modifiers={[padding({ leading: 4 })]}>{logo(40)}</VStack>,
    expandedCenter: (
      <VStack spacing={0}>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(soft), lineLimit(1)]}>{props.label}</Text>
        {clock(20)}
      </VStack>
    ),
    expandedTrailing: <VStack modifiers={[padding({ trailing: 4 })]}>{ring(28)}</VStack>,
    expandedBottom: (
      <VStack alignment="leading" spacing={6}>
        {bar}
        <HStack>
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), lineLimit(1)]}>{props.line}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(sun), lineLimit(1)]}>{props.here}</Text>
        </HStack>
      </VStack>
    ),
  }
}

export default createLiveActivity('MealCountdown', MealCountdown)
