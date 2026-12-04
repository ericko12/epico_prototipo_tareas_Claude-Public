# Contactos por dirección: prototipo para revisión

Repositorio y publicación: `epico_prototipo_tareas_Claude-Public` → https://ericko12.github.io/epico_prototipo_tareas_Claude-Public/Modulo/clientes/

**Versión del 4-dic-2026 (escritorio)**, alineada con la spec SDD de `epico/epico-movil`, rama `spec-f1/1.0.0-contactos-por-direccion`: cambio 1 `2026-11-19-contactos-por-direccion` y cambio 2 `2026-11-20-contactos-persona-y-migracion`, los dos con gate P. «clar. N» son filas de `clarifications.md` del cambio 1; «clar. C2-N», del cambio 2. **Si el prototipo y la spec no coinciden, manda la spec.** Esta carpeta también vive como `mockup/` en esa rama.

## Recorrido

1. Clientes → buscar **529** → TRANSPORTES DEMO OCCIDENTE → Información general → Direcciones → el ícono de contactos (con su número) en la fila de una dirección. En celular es el botón «Contactos (n)».
2. En la cabecera del cliente, como en Epico: «CONTACTO ▾» elige el contacto (el principal dice «· PRINCIPAL») y muestra su teléfono y su correo; «Editar» abre los contactos del cliente.

El panel morado **«SIMULACIÓN · no es parte del producto»** cambia el permiso entre «Puede editar contactos», «Solo consulta» y «Crédito o campañas, sin cartera»; simula que Logística inactiva la dirección; muestra las últimas entradas de auditoría y restaura los ejemplos.

## Qué cubre

**Cambio 1**
- **Contactos de la dirección:** primero quien «Decide la compra» y después por nombre, sin buscador, filtros ni paginación (clar. 12). «Sin dirección asociada» aparte. Histórico aparte, del más reciente al más antiguo, con «Esta dirección no tiene contactos en su histórico.» si está vacío.
- **Asociar a esta dirección:** abre un buscador por nombre, sin distinguir mayúsculas ni acentos, entre los contactos del cliente que no están en la dirección, con dónde está cada uno; asocia sin confirmación. «Todos los contactos del cliente ya están en esta dirección.» y «No encontramos contactos con «…».» (clar. 15, 40, 45).
- **Formulario:** el de Epico (CLIENTE fijo, NOMBRE hasta 50, GRUPO al dar de alta, filas TELÉFONO / EXT. / CORREO), más DIRECCIÓN como contexto, **Área de contacto** obligatoria y **Decide la compra**. Cada fila exige teléfono de 10 dígitos y correo; la extensión, hasta 5. Bajo «Área de contacto», la ayuda «Selecciona una opción de la lista…» está siempre visible (clar. 6, 11, 16, 38, 43, 45, 54).
- **Grupo:** se elige al dar de alta, del catálogo del vendedor de la fila cliente–vendedor por la que se entró al Cliente (aquí, LUIS GALVÁN), también desde una Dirección; después se ve de solo lectura (clar. 43, 52 y 53).
- **Lista del cliente:** principal, luego quienes deciden la compra, luego los demás (clar. 40). Alta desde el cliente sin dirección (clar. 10). Eliminar solo aquí, nunca el principal (clar. 27 a 30).
- **Contactos heredados:** «Área: falta», «Correo: falta» y «Teléfono de 10 dígitos: falta» (Mario Esquivel, 8 dígitos); se consultan y lo piden al editar.
- **Inactivar asociación:** motivo de la lista; «Otro» pide texto de hasta 200; sin motivo, «Confirmar» deshabilitado (clar. 13, 40).
- **Dirección inactiva:** sus asociaciones pasan al histórico; si el cliente se queda sin direcciones activas, la lista del cliente lo dice y abre el histórico de cada dirección inactiva (clar. 8, 46).

**Cambio 2**
- **Aviso de coincidencias:** al dar de alta, si el teléfono o el correo ya existen en el cliente, aparece en el formulario con «Usar este contacto» (desde la dirección lo asocia; desde el cliente lo abre) y «Crear de todos modos», que pide motivo de hasta 200 (clar. C2-2 a C2-5, C2-19). Prueba: teléfono 3312345678.
- **Crédito o campañas:** ven nombre, teléfonos con extensión, correos, área y decisor de cualquier cliente, sin Grupo ni acciones; «Ver detalle» en la lista del cliente. Cada consulta (cliente, dirección y detalle) queda en la auditoría (clar. C2-7, C2-16, C2-18, C2-23).

## No incluido

- Alta de Cliente nuevo y de Premia Experto: no hay pantalla de alta de clientes en el prototipo.
- Asociación inicial al arranque, migración desde Salesforce: sin pantalla; las reglas están en la spec.
- **Versión móvil** (`diagnostico-mobile.html`, cliente 305): sigue en la versión del 20-nov, sin lo anterior.

Los datos se guardan en el navegador (`epico-tareas-contactos-v2`). «Restaurar ejemplos» vuelve a los datos iniciales.

## Verificación

- `node tests/contactos.test.cjs`: 25 verificaciones de las reglas.
- `tsc --noEmit` y `next build` sin errores.
- Recorrido en el navegador: asociar con buscador, aviso de coincidencias con motivo, inactivar, vista de Crédito con auditoría, orden de la lista del cliente y cliente sin direcciones activas; sin errores en consola.

## Controles como en Epico (4-dic-2026)

Revisión visual del BA contra producción. Los valores salen del código de Epico y viven en `features/contactos/infrastructure/ui/epicoUi.tsx`.

- **Cabecera del cliente:** igual que producción (`ContactHead`): ID y nombre; teléfono y correo en el cuadro azul con su selector; «Editar»; «Carga Masiva» y «Búsqueda de producto»; «CONTACTO ▾»; «Crear tarea» e «Iniciar visita». Sale «Diagnóstico de Cliente».
- **Contacto principal del Cliente:** chip morado «Contacto principal» con el ícono de verificado y borde izquierdo morado (`ColorPurple` / `ColorPurpleLight`). Sin texto de para qué se usa: las pantallas que llenan el correo (cotizaciones, estado de cuenta, ligas de pago) toman el principal de la fila cliente–vendedor, que puede ser otro.
- **Botones:** «Crear Contacto» con el «+» al final (`ContactForm`); acciones de tarjeta en texto negro con el ícono gris al final (`AddressesCards`); «Cerrar» gris y la X de `ModalGeneric`; «Eliminar contacto» confirma como `ModalDelete`, con el rojo de Epico; «Inactivar asociación», como `ModalGeneric` (Cancelar gris, Confirmar azul), según el diseño de Arquitectura (G5).
- **Chips:** esquinas de 4 px con colores de la paleta; los faltantes del contacto heredado, en naranja.
- **Acciones de cada dirección:** en escritorio, «Editar» igual que en Epico (texto con el lápiz) y, a su lado, Parque vehicular y Contactos como íconos con tooltip; Contactos lleva su número. Fila centrada en la tarjeta; en celular conservan el texto. «Tarea (simulación)» pasó al panel «Solo en el prototipo».
