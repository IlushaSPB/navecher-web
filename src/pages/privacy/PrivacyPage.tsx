import { Eyebrow, HeaderBack, Panel, Screen, TaskHeader } from '@/shared/ui'
import { POLICY, POLICY_DATE, POLICY_INTRO, type PolicySection } from './policy'
import s from './PrivacyPage.module.css'

function Section({ section }: { section: PolicySection }) {
  return (
    <section className={s.section}>
      <Eyebrow as="h2">{section.title}</Eyebrow>
      {section.points.map((p) => (
        <p key={p}>{p}</p>
      ))}
    </section>
  )
}

// PrivacyPage — политика обработки персональных данных (152-ФЗ): что храним, зачем, где, сколько и как удалить.
export function PrivacyPage() {
  return (
    <Screen className={s.page}>
      <TaskHeader title="Персональные данные" start={<HeaderBack />} />
      <Panel className={s.intro}>{POLICY_INTRO}</Panel>
      {POLICY.map((section) => (
        <Section key={section.title} section={section} />
      ))}
      <p className={s.date}>Редакция от {POLICY_DATE}</p>
    </Screen>
  )
}
