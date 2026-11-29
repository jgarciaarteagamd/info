# Manual de imagen corporativa — brand.jgarciaarteaga.pro

Página privada con todo lo que forma la imagen de las tres webs y de los perfiles profesionales:
logotipos para descargar (SVG, PNG y sin fondo), colores para copiar, tipografía, piezas de diseño
(esquinas cortadas, botones, bordes, brillos, sombras, cursor), fondos de pantalla, portadas de
redes, firma de correo, formas del nombre y textos de presentación, perfiles, correos, dominios y
datos de contacto. Un botón descarga todo en un zip.

Pide usuario y contraseña en cada visita (el navegador los recuerda).

## De dónde sale cada cosa

El manual no copia la marca: la lee al generarse, así que cuando cambia en atlas-ent, cambia aquí.

| Qué | De dónde |
|---|---|
| Logotipos, isotipo, banners de redes, firma de correo | `../brand/` |
| Icono web, cursor, holograma, imagen para compartir, cuadro de la firma | `../public/` |
| Colores, fuentes, escala de tamaños, `.button`, `.cut`, `.chip`, `.label` | `../src/styles/global.css` |
| El isotipo de la cabecera y del recortado, su degradado | `../src/data/mark.js` |
| Nombre y textos, perfiles, correos, dominios, contacto, para qué sirve cada color | `data.mjs` |

- `data.mjs`: lo único que se edita a mano. **El repositorio es público**: lo que se escriba ahí se ve en GitHub aunque la página pida contraseña. Solo van datos que ya están en las webs.
- `build.mjs`: genera `dist/` (la página, los archivos y el zip).
- `src/manual.css`, `src/manual.js`: el aspecto del manual; copiar al portapapeles, PNG sin fondo y fondos de pantalla (se dibujan en el navegador).
- `netlify/edge-functions/auth.js`: la contraseña.

## Publicarlo en brand.jgarciaarteaga.pro

1. Fusionar la rama en `main`.
2. Netlify → *Add new project* → *Import an existing project* → GitHub → **atlas-ent**.
   En *Base directory* escribir `brand-site`. Lo demás (orden de build, carpeta `dist`) se lee de `brand-site/netlify.toml`.
3. *Project configuration → Environment variables → Add a variable*, dos veces, marcando *Contains secret values*:
   - `BRAND_USER`: el usuario que quieras.
   - `BRAND_PASSWORD`: una contraseña larga (por ejemplo, cuatro o cinco palabras sueltas).

   Después, *Deploys → Trigger deploy → Deploy project* para que la tome. Sin estas dos variables la página no se abre a nadie.
4. *Domain management → Add a domain* → `brand.jgarciaarteaga.pro`. Con Netlify DNS el registro se crea solo; si no, en el proveedor del dominio un `CNAME` de `brand` a la dirección `….netlify.app` del proyecto.
5. Abrir `https://brand.jgarciaarteaga.pro`: el navegador pide usuario y contraseña.

La contraseña protege todo: la página, cada archivo, el zip y también las direcciones `….netlify.app` y las vistas previas de Netlify.
La página lleva `noindex` y `robots.txt` cerrado para que no aparezca en buscadores.

Para cambiar la contraseña: se edita `BRAND_PASSWORD` en Netlify y se vuelve a desplegar.

Cada cambio en `main` de atlas-ent vuelve a generar el manual, así que un logotipo nuevo en `brand/` aparece aquí solo.

## Desarrollo

```
npm install
npm run build      # genera dist/
npm run preview    # genera y sirve en http://localhost:4400 (sin contraseña)
```
