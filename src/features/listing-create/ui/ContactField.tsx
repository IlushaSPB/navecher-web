import { FormGroup } from './FormGroup'
import s from './form.module.css'

// ContactField — как с владелицей свяжутся: её Telegram не правится здесь, только показывается.
export function ContactField({ username }: { username: string }) {
  return (
    <FormGroup
      label="Telegram для связи"
      hint={username ? 'Покажем только после того, как вы подтвердите запрос.' : undefined}
    >
      <div className={s.contact}>{username ? `@${username}` : 'Свяжемся через бота'}</div>
    </FormGroup>
  )
}
