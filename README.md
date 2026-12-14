# IDE-IA — Aether AI IDE

Proyecto personal de entorno de desarrollo con asistencia de IA local. La aplicación combina un editor de código en el navegador, explorador de ficheros, búsqueda, terminal integrada y un sistema de agentes especializados para apoyar tareas de desarrollo.

## Tecnologías

- TypeScript, React y Vite en el cliente.
- Editor Monaco.
- Node.js y Express en el servidor (`server.ts` y `server/`).
- Integración con modelos locales mediante Ollama o LM Studio, según la configuración del proyecto.

## Funcionalidades del proyecto

- Explorador de ficheros y pestañas de edición.
- Búsqueda global y reemplazo en el espacio de trabajo.
- Editor con resaltado de sintaxis y guardado con `Ctrl + S`.
- Panel de agentes de IA con roles especializados (arquitectura, programación, refactorización, pruebas, depuración, documentación y optimización).
- Terminal integrada para ejecutar comandos en el entorno del proyecto.
- Configuración de proveedores de IA locales.

## Estructura del repositorio

- `src/`: interfaz del IDE.
- `server/` y `server.ts`: servidor y lógica de agentes.
- `package.json`: dependencias y scripts del proyecto.
- `vite.config.ts`: configuración de Vite.
- `.env.example`: ejemplo de variables de entorno.

## Ejecución en local

```bash
npm install
npm run dev
```

Después abre `http://localhost:3000` en el navegador. Para compilar:

```bash
npm run build
```

Para usar modelos locales, configura el proveedor correspondiente en los ajustes del IDE (por ejemplo, Ollama o LM Studio) siguiendo el ejemplo de `.env.example`.

## Autor

Ian Fuentes Bastida — [GitHub](https://github.com/ianfb37)
