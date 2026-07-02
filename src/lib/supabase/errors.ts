const MENSAJES: Record<string, string> = {
  "Invalid login credentials": "Email o contraseña incorrectos.",
  "Email not confirmed": "Tenés que confirmar tu email antes de iniciar sesión.",
  "User already registered": "Ya existe una cuenta con ese email.",
  "Password should be at least 6 characters.":
    "La contraseña debe tener al menos 6 caracteres.",
};

export function traducirErrorAuth(message: string): string {
  return MENSAJES[message] ?? message;
}
