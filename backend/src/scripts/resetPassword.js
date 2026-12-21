require('dotenv').config();

const bcrypt = require('bcrypt');
const { connect } = require('../db/repository');

/**
 * Restablece la contraseña de un jugador.
 *
 * Uso:
 *   node src/scripts/resetPassword.js <email> <nuevaContraseña>
 *
 * La nueva contraseña debe cumplir los mismos requisitos que el registro:
 * mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo (@$!%*?&).
 *
 * La contraseña se pasa como argumento y NO se almacena en ningún archivo;
 * solo se guarda su hash bcrypt en la base de datos.
 */

const SALT_ROUNDS = 10;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

async function main() {
  const [, , email, newPassword] = process.argv;

  if (!email || !newPassword) {
    console.error('Uso: node src/scripts/resetPassword.js <email> <nuevaContraseña>');
    process.exit(1);
  }

  if (!passwordRegex.test(newPassword)) {
    console.error('❌ La contraseña no cumple los requisitos: mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo (@$!%*?&).');
    process.exit(1);
  }

  const db = await connect();
  const player = await db.collection('players').findOne({ email });

  if (!player) {
    console.error(`❌ No existe ningún jugador con el correo: ${email}`);
    process.exit(1);
  }

  const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await db.collection('players').updateOne(
    { email },
    { $set: { password: hashedPassword } }
  );

  console.log(`✅ Contraseña restablecida para ${player.name} <${email}>.`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Error al restablecer la contraseña:', err.message);
  process.exit(1);
});
