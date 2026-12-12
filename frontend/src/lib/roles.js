export const ROLE_LABELS = {
  superadmin: 'Superadministrador',
  admin: 'Administrador',
  developer: 'Desenvolvedor',
  merchant: 'Comerciante',
};

export function getRoleLabel(role) {
  if (!role) return 'Utilizador';
  return ROLE_LABELS[role] || role;
}
