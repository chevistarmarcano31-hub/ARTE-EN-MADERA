# Plantillas de autenticación

Para actualizar los correos, copia cada archivo en su plantilla correspondiente dentro del panel de Supabase:

1. En Supabase, abre **Authentication → Email Templates → Reset Password**. Usa el asunto `Código para cambiar tu contraseña | Arte en Madera` y copia [password-recovery.html](./password-recovery.html).
2. En **Authentication → Email Templates → Confirm signup**, usa el asunto `Confirme su correo electrónico | Arte en Madera` y copia [email-confirmation.html](./email-confirmation.html).
3. Pulsa **Save** en cada plantilla.
4. En **Authentication → URL Configuration → Redirect URLs**, permite `https://arte-en-madera.vercel.app/creaciones%20marcano/**`.

La plantilla de recuperación usa `{{ .Token }}` y el frontend verifica ese código con el tipo `recovery`. La confirmación de cuenta usa `{{ .ConfirmationURL }}`. Los cambios de plantilla se guardan en el proyecto Supabase y no se publican con un push a GitHub o Vercel.
