# SVG → HTML

Convierte archivos SVG en páginas HTML standalone con zoom y navegación integrados.

## Qué hace

- Carga un `.svg` (arrastrando, abriendo archivo, o pegando el código)
- Genera un `.html` listo para abrir en cualquier navegador, sin instalar nada
- El HTML resultante incluye zoom, arrastre y pellizco táctil — funciona offline

## Cómo se usa

**Arrancar:**
```
npx vite
```
Luego abrir `http://localhost:5173`

**Flujo:**
1. **Editor** — arrastra tu `.svg` a la ventana, o haz clic en "Abrir archivo"
2. Pon un título y elige el color de fondo si quieres
3. **Preview** — comprueba cómo se ve (zoom con rueda, arrastre)
4. Pulsa **Descargar .html** — ese archivo ya puedes abrirlo directamente en el navegador

## Controles del HTML generado

| Acción | Cómo |
|---|---|
| Zoom | Rueda del ratón |
| Mover | Click y arrastrar |
| Zoom en móvil | Pellizco con dos dedos |
| Ajustar a pantalla | Botón ⤢ o tecla `F` |
| Tamaño real | Botón 1:1 o tecla `0` |
| Zoom teclado | `+` / `-` |
