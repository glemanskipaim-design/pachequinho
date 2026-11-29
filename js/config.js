// Nuvem (Supabase): contas, ranking e progresso sincronizado. Vazio = app só local, sem a aba de amigos funcionando.
// Os dois valores ficam em Supabase → Project Settings → API. A chave publishable/anon é pública de propósito:
// quem protege os dados é o RLS do supabase/schema.sql.
export const SUPABASE_URL = 'https://dpiweztvlwcrcshebaup.supabase.co';
export const SUPABASE_CHAVE = 'sb_publishable__6cZWaT1JLQavZZ2BLje4A_AvtsSote';

// Login é @usuario + senha. Por baixo, o Supabase Auth guarda um e-mail técnico <usuario>@<DOMINIO_LOGIN>;
// nenhum e-mail é enviado (a confirmação de e-mail fica desligada no projeto).
export const DOMINIO_LOGIN = 'pachequinho.app';
