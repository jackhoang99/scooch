import { forwardRef } from 'react'
import type { ComponentRef } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import { Pop } from './motion'
import { useStore } from './store'
import { c, display, sheet } from './theme'
import { T } from './ui'

/**
 * Six boxes, one per digit, over one real (nearly invisible) text box, so the
 * phone can fill the code straight from Mail or Messages.
 */
export const CodeBoxes = forwardRef<ComponentRef<typeof TextInput>, { code: string; onChange: (code: string) => void; busy?: boolean }>(function CodeBoxes({ code, onChange, busy }, box) {
  const { t } = useStore()
  const focus = () => (box && typeof box === 'object' ? box.current?.focus() : undefined)
  return (
    <Pressable onPress={focus} accessibilityRole="none" style={s.boxes}>
      {Array.from({ length: 6 }, (_, i) => (
        <View key={i} style={[s.digit, i === code.length && s.digitOn, code[i] !== undefined && { backgroundColor: c.white }]}>
          {code[i] !== undefined ? <Pop when={code[i]}><T style={s.num}>{code[i]}</T></Pop> : null}
        </View>
      ))}
      <TextInput
        ref={box}
        value={code}
        onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={6}
        autoFocus
        editable={!busy}
        accessibilityLabel={t('Mã 6 số', '6-digit code')}
        style={s.hidden}
      />
    </Pressable>
  )
})

const s = sheet(() => ({
  boxes: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginVertical: 6 },
  digit: { width: 48, height: 60, borderRadius: 16, backgroundColor: c.well, borderWidth: 2, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  digitOn: { borderColor: c.ink },
  num: { fontFamily: display, fontSize: 28, lineHeight: 34 },
  hidden: { position: 'absolute', width: '100%', height: '100%', opacity: 0.01 },
}))
