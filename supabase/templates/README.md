# Plantillas de autenticación

Supabase envía estos correos; las plantillas del repositorio no se aplican automáticamente.

Para usar el código de seis dígitos con el diseño de la marca:

1. En Supabase, abre **Authentication → Email Templates → Reset Password**.
2. Usa el asunto `Código para cambiar tu contraseña | Arte en Madera`.
3. Copia el contenido de [password-recovery.html](./password-recovery.html) en la plantilla.
4. En **Authentication → URL Configuration → Redirect URLs**, permite `https://arte-en-madera.vercel.app/creaciones%20marcano/**`.

La plantilla usa `{{ .Token }}`. El frontend verifica el código con el tipo `recovery`; conserva la URL permitida para enlaces de recuperación anteriores y como destino alternativo.
