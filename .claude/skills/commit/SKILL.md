---
name: commit
description: Crea un commit en formato Conventional Commits (en español) con los cambios que ya están en staging; usar solo cuando el usuario escribe /commit.
disable-model-invocation: true
---

# Commit

1. Lee los cambios en staging con `git diff --staged` (y `git diff --staged --name-only` para la lista de archivos).
2. Si no hay nada en staging, avisa al usuario y detente. Nunca ejecutes `git add` por tu cuenta.
3. Si los cambios incluyen un archivo `.env` (cualquier `.env*`) o algo que parezca una credencial (claves de API, tokens, contraseñas, `SUPABASE_SERVICE_ROLE_KEY`, claves privadas, JWT), detente y avisa al usuario indicando el archivo. No hagas el commit.
4. Escribe el mensaje en formato Conventional Commits con uno de estos tipos: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`. En español y con un máximo de 72 caracteres en total. Ejemplo: `feat: permitir al admin ajustar cantidades del carrito`.
5. Muestra el mensaje al usuario y haz el commit con `git commit -m "<mensaje>"`. Nunca hagas `git push`.
