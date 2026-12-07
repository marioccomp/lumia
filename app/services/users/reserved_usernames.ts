export const RESERVED_USERNAMES = [
  'admin',
  'ajuda',
  'api',
  'assets',
  'busca',
  'canal',
  'configuracoes',
  'dataset',
  'datasets',
  'exercicios',
  'explorar',
  'health',
  'login',
  'logout',
  'notificacoes',
  'perfil',
  'public',
  'signup',
  'uploads',
  'videos',
]

export const USERNAME_ROUTE_PATTERN = new RegExp(
  `^(?!(?:${RESERVED_USERNAMES.join('|')})$)[a-zA-Z0-9_]+$`
)
