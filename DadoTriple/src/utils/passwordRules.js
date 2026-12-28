/**
 * Requisitos de la contraseña al registrarse.
 * Deben coincidir con `passwordRegex` en backend/src/controllers/authController.js.
 */
export const PASSWORD_RULES = [
  { id: 'length', label: 'Mínimo 8 caracteres',              test: p => p.length >= 8 },
  { id: 'upper',  label: 'Una letra mayúscula (A-Z)',        test: p => /[A-Z]/.test(p) },
  { id: 'lower',  label: 'Una letra minúscula (a-z)',        test: p => /[a-z]/.test(p) },
  { id: 'number', label: 'Un número (0-9)',                  test: p => /\d/.test(p) },
  { id: 'symbol', label: 'Un símbolo de estos: @ $ ! % * ? &', test: p => /[@$!%*?&]/.test(p) },
  {
    id: 'allowed',
    label: 'Sin espacios, tildes, ñ ni otros símbolos',
    test: p => /^[A-Za-z\d@$!%*?&]+$/.test(p),
  },
];

export const isPasswordValid = password => PASSWORD_RULES.every(r => r.test(password));
