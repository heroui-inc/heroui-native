// `RendererContext` comes from our nitro-ui-renderer patch. Import it from this file only: in an app without the
// patch the build stops here, and its error prints the import below with the command that fixes it. A plain
// `export … from` would report every file that uses it instead.
import { RendererContext as PatchedRendererContext } from 'nitro-ui-renderer'; // Not patched? Run `bunx heroui-nitro init`, then rebuild the app.

export const RendererContext = PatchedRendererContext;
