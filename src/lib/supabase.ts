import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(url, anon)

// Mesmo usuário fixo do bypass de auth em dev local (ver DEV_USER em
// src/app/app-client.tsx — mesma condição, id igual, sem duplicar o objeto
// inteiro pois lá também carrega `email` só usado pra exibição).
export const DEV_USER_ID = '00000000-0000-0000-0000-000000000000'
const IS_DEV_NO_LOGIN = process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_SHOW_LOGIN !== '1'

/** Id do usuário logado — cai pro usuário fixo de dev quando o login está desligado localmente. */
export async function getCurrentUserId(): Promise<string> {
  if (IS_DEV_NO_LOGIN) return DEV_USER_ID
  const { data } = await supabase.auth.getUser()
  return data.user?.id ?? DEV_USER_ID
}
