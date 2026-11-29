/**
 * @file Bilingual internationalization engine (`es` / `en`) for MentView.
 * Attached to `window.MentView.i18n`. Dependencies: none (reads `mentview_ui_prefs_v1`).
 */

window.MentView = window.MentView || {};

(function (MentView) {
  'use strict';

  var PREFS_STORAGE_KEY = 'mentview_ui_prefs_v1';
  var SUPPORTED_LANGS = ['es', 'en'];
  var DEFAULT_LANG = 'es';

  var AI_PROMPT_ES = [
    'Actúa como un arquitecto de conocimiento experto. Transforma el tema o fuentes que te daré al final en un archivo JSON estrictamente válido para **MentView (schemaVersion 1.0)**.',
    '',
    '### Reglas de salida',
    '1. Responde ÚNICAMENTE con un bloque de código JSON válido (sin texto antes ni después, sin comentarios `//`, sin comas finales).',
    '2. Usa la estructura plana de diccionario `maps` con `rootMapId`. Si un concepto es amplio y merece desglosarse, crea un sub-mapa dedicado dentro de `maps` y enlázalo mediante `subMapId` en el nodo correspondiente (PROHIBIDO crear ciclos: ningún sub-mapa puede apuntar a sí mismo ni a un ancestro).',
    '3. Elige el `layout` más adecuado para cada mapa:',
    '   - `"freeform"` para mapas conceptuales, jerárquicos o mentales.',
    '   - `"columns"` para procesos secuenciales, flujos o arquitecturas por capas (definidas en `groups`).',
    '4. Puedes omitir `x` e `y` (o dejarlos en `null`) si el mapa es grande: MentView los auto-ordenará automáticamente al importar.',
    '5. Si el mismo concepto aparece en dos mapas distintos, asígnale el mismo `"conceptKey"` (slug en minúsculas, ej. `"protocolo-http"`) para generar referencias cruzadas automáticas.',
    '6. Dentro de `sections[].content` usa Markdown ligero claro (`**negritas**`, listas `- `, bloques de código y citas `>`). Usa `tone` según semántica: `"default"`, `"info"`, `"accent"`, `"warning"` o `"danger"`.',
    '7. Incluye `scenarios` solo si el tema tiene flujos prácticos o recorridos paso a paso que ayuden a entenderlo; de lo contrario deja `"scenarios": []`.',
    '',
    '### Esquema JSON exacto',
    '{',
    '  "schemaVersion": "1.0",',
    '  "app": "MentView",',
    '  "meta": {',
    '    "title": "Nombre del tema",',
    '    "description": "Resumen breve del espacio de estudio"',
    '  },',
    '  "rootMapId": "map-root",',
    '  "maps": {',
    '    "map-root": {',
    '      "id": "map-root",',
    '      "title": "Título del mapa raíz",',
    '      "layout": "freeform",',
    '      "edgeRouting": "orthogonal",',
    '      "groups": [',
    '        { "id": "g-1", "name": "Categoría o Fase 1", "color": "#2f855a" }',
    '      ],',
    '      "nodes": [',
    '        {',
    '          "id": "n-1",',
    '          "title": "Nombre del concepto",',
    '          "summary": "Síntesis clara de 1 o 2 líneas visible en la tarjeta.",',
    '          "groupId": "g-1",',
    '          "color": null,',
    '          "tags": ["Tag1", "Tag2"],',
    '          "conceptKey": null,',
    '          "subMapId": null,',
    '          "sections": [',
    '            {',
    '              "id": "s-1",',
    '              "title": "Concepto clave",',
    '              "tone": "default",',
    '              "open": true,',
    '              "content": "Explicación concisa en **Markdown ligero**."',
    '            },',
    '            {',
    '              "id": "s-2",',
    '              "title": "Errores comunes / Precauciones",',
    '              "tone": "danger",',
    '              "open": false,',
    '              "content": "- Error 1\\n- Error 2"',
    '            }',
    '          ]',
    '        }',
    '      ],',
    '      "edges": [',
    '        { "id": "e-1", "from": "n-1", "to": "n-2", "label": "Relación breve", "style": "solid" }',
    '      ],',
    '      "scenarios": []',
    '    }',
    '  }',
    '}',
    '',
    '### Tema / Fuentes a mapear:',
    '[PEGA AQUÍ EL TEMA, RESUMEN O APUNTES]'
  ].join('\n');

  var AI_PROMPT_EN = [
    'Act as an expert knowledge architect. Transform the topic or study sources provided at the end into a strictly valid JSON file for **MentView (schemaVersion 1.0)**.',
    '',
    '### Output Rules',
    '1. Reply ONLY with a valid JSON code block (no text before or after, no `//` comments, no trailing commas).',
    '2. Use the flat `maps` dictionary structure with `rootMapId`. When a concept deserves deeper breakdown, create a dedicated sub-map inside `maps` and link it via `subMapId` on the parent node (NO cycles allowed: a sub-map must never point to itself or any ancestor).',
    '3. Pick the best `layout` for each map:',
    '   - `"freeform"` for conceptual, hierarchical, or mind maps.',
    '   - `"columns"` for sequential processes, workflows, or layered architectures (defined in `groups`).',
    '4. You may omit `x` and `y` (or leave them `null`) for large maps: MentView will auto-layout them on import.',
    '5. When the same concept appears in two different maps, assign the same `"conceptKey"` (lowercase slug, e.g. `"http-protocol"`) to generate automatic cross-references.',
    '6. Inside `sections[].content`, use clean lightweight Markdown (`**bold**`, `- ` lists, code blocks, and `>` quotes). Use semantic `tone` values: `"default"`, `"info"`, `"accent"`, `"warning"`, or `"danger"`.',
    '7. Include `scenarios` only when the topic benefits from practical step-by-step walkthroughs; otherwise set `"scenarios": []`.',
    '',
    '### Exact JSON Schema',
    '{',
    '  "schemaVersion": "1.0",',
    '  "app": "MentView",',
    '  "meta": {',
    '    "title": "Topic name",',
    '    "description": "Short summary of this study workspace"',
    '  },',
    '  "rootMapId": "map-root",',
    '  "maps": {',
    '    "map-root": {',
    '      "id": "map-root",',
    '      "title": "Root map title",',
    '      "layout": "freeform",',
    '      "edgeRouting": "orthogonal",',
    '      "groups": [',
    '        { "id": "g-1", "name": "Category or Phase 1", "color": "#2f855a" }',
    '      ],',
    '      "nodes": [',
    '        {',
    '          "id": "n-1",',
    '          "title": "Concept name",',
    '          "summary": "Clear 1-2 line synthesis shown on the card.",',
    '          "groupId": "g-1",',
    '          "color": null,',
    '          "tags": ["Tag1", "Tag2"],',
    '          "conceptKey": null,',
    '          "subMapId": null,',
    '          "sections": [',
    '            {',
    '              "id": "s-1",',
    '              "title": "Core concept",',
    '              "tone": "default",',
    '              "open": true,',
    '              "content": "Concise explanation in **lightweight Markdown**."',
    '            },',
    '            {',
    '              "id": "s-2",',
    '              "title": "Common pitfalls / Warnings",',
    '              "tone": "danger",',
    '              "open": false,',
    '              "content": "- Pitfall 1\\n- Pitfall 2"',
    '            }',
    '          ]',
    '        }',
    '      ],',
    '      "edges": [',
    '        { "id": "e-1", "from": "n-1", "to": "n-2", "label": "Short relation", "style": "solid" }',
    '      ],',
    '      "scenarios": []',
    '    }',
    '  }',
    '}',
    '',
    '### Topic / Sources to map:',
    '[PASTE YOUR TOPIC, SUMMARY, OR NOTES HERE]'
  ].join('\n');

  var DICTIONARIES = {
    es: {
      'app.pageTitle': 'MentView — Visualizador Interactivo de Mapas Conceptuales',

      'storage.initializing': 'Inicializando…',
      'storage.saving': 'Guardando…',
      'storage.saved': 'Guardado localmente',
      'storage.memoryOnly': 'Solo en memoria',

      'topbar.saveStatusTitle': 'Estado de guardado local',
      'topbar.addNode': 'Nodo',
      'topbar.addNodeTitle': 'Crear un nuevo concepto en el centro visible',
      'topbar.connect': 'Conectar',
      'topbar.connectTitle': 'Modo Conectar: haz clic en origen y destino',
      'topbar.layoutGroupAria': 'Modo de distribución del mapa',
      'topbar.layoutFreeform': 'Libre',
      'topbar.layoutFreeformTitle': 'Mapa conceptual libre',
      'topbar.layoutColumns': 'Columnas',
      'topbar.layoutColumnsTitle': 'Columnas por grupos',
      'topbar.routingGroupAria': 'Estilo de enrutamiento de flechas',
      'topbar.routeOrthogonal': '90°',
      'topbar.routeOrthogonalTitle': 'Conexiones ortogonales a 90°',
      'topbar.routeCurved': 'Curva',
      'topbar.routeCurvedTitle': 'Conexiones curvas orgánicas',
      'topbar.edgesOnDemand': 'Bajo demanda',
      'topbar.edgesOnDemandTitle': 'Aristas bajo demanda: atenúa conexiones en reposo y resalta entrantes/salientes al interactuar',
      'topbar.layoutMenu': 'Ordenar',
      'topbar.layoutMenuTitle': 'Auto-ordenar o gestionar la distribución inicial del mapa',
      'topbar.layoutMenuSection': 'Distribución del mapa',
      'topbar.autoArrange': 'Auto-ordenar ahora',
      'topbar.restoreInitialLayout': 'Restaurar distribución inicial',
      'topbar.setCurrentAsInitial': 'Fijar distribución actual como inicial',
      'topbar.noInitialLayoutToast': 'Este mapa aún no tiene una distribución inicial fijada.',
      'topbar.autoArrangedToast': 'Mapa auto-ordenado.',
      'topbar.restoredLayoutToast': 'Distribución inicial restaurada.',
      'topbar.savedInitialLayoutToast': 'Distribución actual guardada como inicial.',
      'topbar.undoTitle': 'Deshacer (Ctrl+Z)',
      'topbar.undoAria': 'Deshacer',
      'topbar.redoTitle': 'Rehacer (Ctrl+Y)',
      'topbar.redoAria': 'Rehacer',
      'topbar.undoToast': 'Cambio deshecho.',
      'topbar.redoToast': 'Cambio rehecho.',
      'topbar.tags': 'Tags',
      'topbar.tagsTitle': 'Filtrar nodos por etiquetas',
      'topbar.tagsMenuTitle': 'Filtrar por etiqueta',
      'topbar.tagsClear': 'Limpiar filtros',
      'topbar.tagsEmpty': 'No hay etiquetas en este mapa.',
      'topbar.search': 'Buscar',
      'topbar.searchTitle': 'Buscar conceptos en todos los mapas (Ctrl+K)',
      'topbar.import': 'Importar',
      'topbar.importTitle': 'Importar o pegar JSON y guía de formato para IA',
      'topbar.export': 'Exportar',
      'topbar.exportTitle': 'Exportar espacio JSON, rama actual o apuntes Markdown',
      'topbar.langShort': 'ES',
      'topbar.langToggleTitle': 'Cambiar idioma (Español / English)',
      'topbar.langToggleAria': 'Cambiar idioma',
      'topbar.themeToggleTitle': 'Cambiar entre tema claro y oscuro',
      'topbar.themeToggleAria': 'Cambiar tema',
      'topbar.langSwitchedToast': 'Idioma cambiado a Español.',

      'subbar.navAria': 'Navegación de sub-mapas y filtros',
      'subbar.activeTagsPrefix': 'Filtros:',
      'subbar.clearTagsBtn': 'Quitar filtros',

      'canvas.viewportAria': 'Lienzo interactivo de mapa conceptual',
      'canvas.edgesAria': 'Conexiones entre conceptos',
      'canvas.emptyTitle': 'Este mapa está vacío',
      'canvas.emptyBody': 'Agrega tu primer concepto o importa un archivo JSON para comenzar a estructurar ideas aquí.',
      'canvas.emptyCta': '+ Crear primer nodo',
      'canvas.connectPickSource': 'Modo Conectar: haz clic en el nodo origen',
      'canvas.connectPickTarget': 'Origen: "{title}". Ahora haz clic en el nodo destino',
      'canvas.connectCancel': 'Cancelar (Esc)',
      'canvas.connectModalTitle': 'Nueva conexión',
      'canvas.connectRoutePreview': '{from} → {to}',
      'canvas.connectLabelField': 'Etiqueta de relación',
      'canvas.connectLabelPlaceholder': 'Ej. Depende de, Envía datos, Extiende...',
      'canvas.connectStyleField': 'Estilo de línea',
      'canvas.connectStyleSolid': 'Sólida',
      'canvas.connectStyleDashed': 'Discontinua',
      'canvas.connectStyleDotted': 'Punteada',
      'canvas.connectCreateBtn': 'Crear conexión',
      'canvas.connectDefaultLabel': 'Relación',
      'canvas.connectCreatedToast': 'Conexión creada.',
      'canvas.connectSelfError': 'No puedes conectar un nodo consigo mismo.',
      'canvas.quickConnectTitle': 'Conectar desde este nodo',
      'canvas.cameraControlsAria': 'Controles de cámara del lienzo',
      'canvas.zoomOutTitle': 'Alejar (-)',
      'canvas.zoomLevelTitle': 'Nivel de zoom actual',
      'canvas.zoomInTitle': 'Acercar (+)',
      'canvas.fitView': 'Centrar',
      'canvas.fitViewTitle': 'Centrar y encuadrar el mapa (0)',
      'canvas.newNodeTitle': 'Nuevo concepto',
      'canvas.newNodeSummary': 'Síntesis breve del concepto.',
      'canvas.columnMoveLeft': 'Mover columna a la izquierda',
      'canvas.columnMoveRight': 'Mover columna a la derecha',
      'canvas.columnEdit': 'Editar grupo / columna',
      'canvas.columnUnassigned': 'Sin grupo',
      'canvas.quickViewTitle': 'Vista rápida: {title}',
      'canvas.quickViewOpenFull': 'Abrir en pantalla completa',

      'inspector.panelAria': 'Inspector y editor',
      'inspector.showTitle': 'Mostrar panel inspector',
      'inspector.showLabel': 'Inspector',
      'inspector.collapseTitle': 'Colapsar panel lateral',
      'inspector.workspaceBadge': 'Espacio',
      'inspector.unsavedBadge': 'Sin guardar',
      'inspector.readBadge': 'Concepto',
      'inspector.editBadge': 'Editando',
      'inspector.edgeBadge': 'Conexión',
      'inspector.noSummary': 'Sin resumen definido.',
      'inspector.editNodeBtn': 'Editar',
      'inspector.connectFromBtn': 'Conectar desde aquí',
      'inspector.focusNodeBtn': 'Enfocar',
      'inspector.submapHeading': 'Sub-mapa encapsulado',
      'inspector.submapEnterBtn': 'Entrar al sub-mapa',
      'inspector.submapQuickBtn': 'Vista rápida',
      'inspector.submapCreateBtn': 'Crear sub-mapa',
      'inspector.submapImportBtn': 'Importar JSON como sub-mapa',
      'inspector.submapEmpty': 'Este nodo aún no tiene un sub-mapa asociado.',
      'inspector.submapStats': '{nodes} nodos · {edges} conexiones',
      'inspector.crossRefHeading': 'Presente también en...',
      'inspector.crossRefJump': 'Ir al mapa',
      'inspector.sectionsEmpty': 'Este concepto aún no tiene secciones de apuntes.',
      'inspector.connectionsHeading': 'Conexiones ({count})',
      'inspector.connectionsEmpty': 'Sin conexiones asociadas.',
      'inspector.connIncomingPrefix': '← ',
      'inspector.connOutgoingPrefix': '→ ',
      'inspector.connNoLabel': 'Sin etiqueta',
      'inspector.deleteEdgeTitle': 'Eliminar conexión',
      'inspector.overviewStatsNodes': 'Nodos en mapa',
      'inspector.overviewStatsEdges': 'Conexiones',
      'inspector.overviewStatsMaps': 'Mapas totales',
      'inspector.overviewStatsScenarios': 'Escenarios',
      'inspector.groupsHeading': 'Grupos / Columnas',
      'inspector.addGroupBtn': '+ Grupo',
      'inspector.groupsEmpty': 'Aún no hay grupos definidos en este mapa.',
      'inspector.groupModalNewTitle': 'Nuevo grupo',
      'inspector.groupModalEditTitle': 'Editar grupo',
      'inspector.groupNameLabel': 'Nombre del grupo',
      'inspector.groupNamePlaceholder': 'Ej. Fundamentos, Capa de Datos...',
      'inspector.groupColorLabel': 'Color identificador',
      'inspector.groupDeleteBtn': 'Eliminar grupo',
      'inspector.groupSavedToast': 'Grupo guardado.',
      'inspector.groupDeletedToast': 'Grupo eliminado.',
      'inspector.shortcutsHeading': 'Atajos y navegación',
      'inspector.shortcutsPan': 'Clic derecho arrastrado o Espacio + clic izquierdo para mover el lienzo.',
      'inspector.shortcutsSubmap': 'Doble clic en una tarjeta apilada para entrar; Alt + doble clic para vista rápida.',
      'inspector.shortcutsKeys': 'Ctrl+K buscar en todo el espacio · Ctrl+Z / Ctrl+Y deshacer y rehacer.',
      'inspector.resetWorkspaceBtn': 'Restablecer espacio por defecto',
      'inspector.resetConfirmTitle': 'Restablecer espacio por defecto',
      'inspector.resetConfirmMsg': 'Se restaurará el espacio de ejemplo inicial de MentView. Esta acción se puede revertir con Deshacer (Ctrl+Z).',
      'inspector.resetConfirmBtn': 'Restablecer',
      'inspector.resetDoneToast': 'Espacio restablecido a los datos iniciales.',
      'inspector.edgeOriginLabel': 'Origen',
      'inspector.edgeTargetLabel': 'Destino',
      'inspector.edgeLabelField': 'Etiqueta',
      'inspector.edgeStyleField': 'Estilo de trazo',
      'inspector.edgeSaveBtn': 'Guardar conexión',
      'inspector.edgeReverseBtn': 'Invertir sentido',
      'inspector.edgeDeleteBtn': 'Eliminar conexión',
      'inspector.edgeSavedToast': 'Conexión actualizada.',
      'inspector.edgeReversedToast': 'Sentido de conexión invertido.',
      'inspector.edgeDeletedToast': 'Conexión eliminada.',

      'nodeForm.titleLabel': 'Título del concepto',
      'nodeForm.titleRequired': 'El título del concepto es obligatorio.',
      'nodeForm.summaryLabel': 'Resumen corto (1-2 líneas)',
      'nodeForm.groupLabel': 'Grupo / Columna',
      'nodeForm.noGroupOption': '— Sin grupo —',
      'nodeForm.colorLabel': 'Color de tarjeta',
      'nodeForm.colorModeInherit': 'Heredar del grupo / tema',
      'nodeForm.colorModeCustom': 'Color personalizado',
      'nodeForm.tagsLabel': 'Etiquetas (separadas por coma)',
      'nodeForm.tagsPlaceholder': 'Ej. Fundamento, Backend, HTTP',
      'nodeForm.conceptKeyLabel': 'Clave compartida (conceptKey)',
      'nodeForm.conceptKeyHint': 'Si otro mapa usa la misma clave, aparecerá en "Presente también en...".',
      'nodeForm.subMapLabel': 'Sub-mapa vinculado',
      'nodeForm.subMapNone': '— Ninguno —',
      'nodeForm.sectionsHeading': 'Secciones de apuntes (Markdown)',
      'nodeForm.addSectionBtn': '+ Sección',
      'nodeForm.sectionHeader': 'Sección {index}',
      'nodeForm.sectionTitleLabel': 'Título de sección',
      'nodeForm.sectionToneLabel': 'Tono',
      'nodeForm.toneDefault': 'Neutro',
      'nodeForm.toneInfo': 'Informativo',
      'nodeForm.toneAccent': 'Destacado',
      'nodeForm.toneWarning': 'Advertencia',
      'nodeForm.toneDanger': 'Crítico / Error',
      'nodeForm.sectionOpenLabel': 'Abierta por defecto',
      'nodeForm.sectionContentLabel': 'Contenido (Markdown ligero)',
      'nodeForm.sectionContentPlaceholder': 'Usa **negritas**, listas -, `código` o > citas...',
      'nodeForm.removeSectionBtn': 'Quitar',
      'nodeForm.moveUpTitle': 'Subir',
      'nodeForm.moveDownTitle': 'Bajar',
      'nodeForm.saveBtn': 'Guardar cambios',
      'nodeForm.cancelBtn': 'Cancelar',
      'nodeForm.deleteBtn': 'Eliminar nodo',
      'nodeForm.nodeSavedToast': 'Cambios guardados.',
      'nodeForm.nodeDeletedToast': 'Nodo eliminado.',
      'nodeForm.deleteConfirmTitle': 'Eliminar concepto',
      'nodeForm.deleteConfirmMsg': '¿Seguro que deseas eliminar "{title}" y sus {edges} conexión(es)?',
      'nodeForm.deleteCascadeWarning': ' Atención: también se eliminarán en cascada {subMaps} sub-mapa(s) anidado(s) con {subNodes} nodo(s) internos.',
      'nodeForm.dirtyConfirmTitle': 'Cambios sin guardar',
      'nodeForm.dirtyConfirmMsg': 'Tienes cambios sin guardar en el editor de "{title}". ¿Deseas descartarlos y continuar?',
      'nodeForm.dirtyDiscardBtn': 'Descartar cambios',
      'nodeForm.dirtyKeepBtn': 'Seguir editando',

      'scenario.barAria': 'Simulador de escenarios',
      'scenario.barTitle': 'Escenarios',
      'scenario.selectAria': 'Seleccionar escenario',
      'scenario.selectOptionNone': '— Seleccionar escenario —',
      'scenario.selectPrompt': 'Selecciona un escenario',
      'scenario.newBtn': '+ Nuevo',
      'scenario.newTitle': 'Crear un nuevo escenario',
      'scenario.editBtn': 'Editar',
      'scenario.editTitle': 'Editar escenario actual',
      'scenario.prevBtn': '← Anterior',
      'scenario.prevTitle': 'Paso anterior (←)',
      'scenario.nextBtn': 'Siguiente →',
      'scenario.nextTitle': 'Paso siguiente (→)',
      'scenario.exitBtn': 'Salir',
      'scenario.exitTitle': 'Salir de la simulación (Esc)',
      'scenario.stepCardAria': 'Paso actual del escenario',
      'scenario.createPill': '+ Crear escenario',
      'scenario.createPillTitle': 'Crear un escenario paso a paso para este mapa',
      'scenario.stepCounter': 'Paso {current} de {total}',
      'scenario.stepNodeChip': 'Concepto: {title}',
      'scenario.stepEdgeChip': 'Flujo: {label}',
      'scenario.modalCreateTitle': 'Nuevo escenario',
      'scenario.modalEditTitle': 'Editar escenario',
      'scenario.nameLabel': 'Nombre del escenario',
      'scenario.namePlaceholder': 'Ej. Ciclo completo de una petición HTTP',
      'scenario.descLabel': 'Contexto breve',
      'scenario.descPlaceholder': 'Descripción corta del recorrido',
      'scenario.stepsHeading': 'Pasos ({count})',
      'scenario.addStepBtn': '+ Agregar paso',
      'scenario.stepItemHeader': 'Paso {index}',
      'scenario.stepNodeLabel': 'Nodo activo',
      'scenario.stepEdgeLabel': 'Flecha resaltada (opcional)',
      'scenario.stepNoEdge': '— Sin flecha —',
      'scenario.stepTitleLabel': 'Título del paso',
      'scenario.stepTitlePlaceholder': 'Qué ocurre en este punto',
      'scenario.stepDetailLabel': 'Detalle del recorrido',
      'scenario.stepDetailPlaceholder': 'Explica qué sucede con el sistema, dato o concepto aquí',
      'scenario.removeStepBtn': 'Quitar',
      'scenario.deleteBtn': 'Eliminar escenario',
      'scenario.deleteConfirmTitle': 'Eliminar escenario',
      'scenario.deleteConfirmMsg': '¿Seguro que deseas eliminar el escenario "{name}"? Esta acción se puede revertir con Deshacer (Ctrl+Z).',
      'scenario.saveRunBtn': 'Guardar y simular',
      'scenario.saveBtn': 'Guardar cambios',
      'scenario.validationName': 'Ingresa un nombre para el escenario.',
      'scenario.validationNoNodes': 'El mapa debe tener al menos un nodo para crear un escenario.',
      'scenario.savedToast': 'Escenario guardado.',
      'scenario.deletedToast': 'Escenario eliminado.',

      'modal.defaultTitle': 'Diálogo',
      'modal.closeAria': 'Cerrar ventana',
      'modal.cancel': 'Cancelar',
      'modal.confirm': 'Confirmar',

      'modals.importTitle': 'Importar espacio o sub-mapa JSON',
      'modals.importTargetLabel': 'Destino de importación',
      'modals.importTargetReplace': 'Reemplazar espacio actual completo',
      'modals.importTargetGraft': 'Injertar como sub-mapa de "{title}"',
      'modals.importGraftUnavailable': 'Selecciona primero un nodo si deseas injertar como su sub-mapa.',
      'modals.importFileLabel': 'Cargar archivo .json',
      'modals.importPasteLabel': 'O pega el JSON directamente',
      'modals.importPastePlaceholder': '{ "schemaVersion": "1.0", "rootMapId": "map-root", "maps": { ... } }',
      'modals.importBtn': 'Importar JSON',
      'modals.importSchemaToggle': 'Ver esquema JSON v1.0 ideal',
      'modals.importCopyPromptBtn': 'Copiar prompt para IA',
      'modals.importPromptCopiedToast': 'Plantilla de prompt copiada al portapapeles.',
      'modals.importPromptCopyFail': 'No se pudo copiar automáticamente; selecciona el prompt manualmente.',
      'modals.importNoInputError': 'Selecciona un archivo .json o pega texto JSON válido.',
      'modals.importInvalidJsonError': 'El contenido no es JSON válido: {detail}',
      'modals.importSuccessToast': 'Espacio importado ({maps} mapa(s), {nodes} nodos).',
      'modals.importGraftSuccessToast': 'Sub-mapa injertado en "{title}" ({maps} mapa(s), {nodes} nodos).',
      'modals.importWarningsTitle': 'Importación completada con {count} advertencia(s) normalizada(s):',
      'modals.importWarningsClose': 'Entendido',

      'modals.exportTitle': 'Exportar conocimiento',
      'modals.exportFullTitle': 'Espacio completo (.json)',
      'modals.exportFullDesc': 'Incluye todos los mapas, sub-mapas anidados, secciones Markdown y escenarios.',
      'modals.exportBranchTitle': 'Solo rama actual (.json)',
      'modals.exportBranchDesc': 'Exporta únicamente "{title}" y sus sub-mapas descendientes como espacio independiente.',
      'modals.exportMdTitle': 'Apuntes en Markdown (.md)',
      'modals.exportMdDesc': 'Documento legible con la jerarquía de mapas, resúmenes, secciones y conexiones.',
      'modals.exportDownloadBtn': 'Descargar',
      'modals.exportDoneToast': 'Archivo "{filename}" generado.',

      'modals.searchTitle': 'Buscador global',
      'modals.searchPlaceholder': 'Buscar por título, resumen, etiqueta, clave o contenido…',
      'modals.searchEmpty': 'No se encontraron conceptos coincidentes en el espacio de trabajo.',
      'modals.searchHint': 'Usa ↑ ↓ para navegar y Enter para saltar al mapa y enfocar el nodo.',

      'schema.errNotObject': 'La raíz del JSON debe ser un objeto válido.',
      'schema.errNoMaps': 'Falta el diccionario válido "maps" (debe ser un objeto con mapas).',
      'schema.errMissingRootMap': 'El mapa raíz "{rootMapId}" no existe dentro de "maps".',
      'schema.errNoValidMaps': 'No se encontró ningún mapa válido dentro de "maps".',
      'schema.warnMissingVersion': 'Faltaba "schemaVersion"; se asumió "1.0".',
      'schema.warnMissingMetaTitle': 'Faltaba "meta.title"; se aplicó título por defecto.',
      'schema.warnInvalidLayout': 'Mapa "{mapId}": layout inválido o ausente; se usó "freeform".',
      'schema.warnInvalidRouting': 'Mapa "{mapId}": edgeRouting inválido o ausente; se usó "orthogonal".',
      'schema.warnAutoCoords': 'Mapa "{mapId}": {count} nodo(s) sin coordenadas (x, y); se aplicará auto-ordenamiento.',
      'schema.warnUnknownGroup': 'Mapa "{mapId}", nodo "{nodeId}": grupo "{groupId}" inexistente; se desvinculó.',
      'schema.warnDroppedEdge': 'Mapa "{mapId}": se descartó arista "{edgeId}" por extremos inválidos o auto-bucle.',
      'schema.warnInvalidEdgeStyle': 'Mapa "{mapId}", arista "{edgeId}": estilo desconocido; se usó "solid".',
      'schema.warnInvalidSubMap': 'Mapa "{mapId}", nodo "{nodeId}": subMapId "{subMapId}" inexistente; se limpió.',
      'schema.warnSubMapCycle': 'Mapa "{mapId}", nodo "{nodeId}": subMapId "{subMapId}" creaba un ciclo; se rompió el enlace.',
      'schema.warnDroppedScenarioStep': 'Mapa "{mapId}", escenario "{scenarioId}": paso omitido por apuntar a un nodo inexistente.',
      'schema.warnDroppedScenario': 'Mapa "{mapId}": escenario "{scenarioId}" descartado por no tener pasos válidos.',
      'schema.warnInvalidColor': 'Mapa "{mapId}", entidad "{id}": color hexadecimal inválido; se usó valor por defecto.',
      'schema.warnInvalidSectionTone': 'Mapa "{mapId}", nodo "{nodeId}": tono de sección inválido; se usó "default".',
      'schema.defaultWorkspaceTitle': 'Espacio de Conocimiento',
      'schema.defaultMapTitle': 'Mapa sin título',
      'schema.defaultNodeTitle': 'Concepto sin título',
      'schema.defaultSectionTitle': 'Notas',
      'schema.defaultStepTitle': 'Paso {index}',
      'schema.defaultScenarioTitle': 'Escenario {index}',
      'schema.defaultGroupTitle': 'Grupo {index}',

      'prompt.aiTemplate': AI_PROMPT_ES
    },

    en: {
      'app.pageTitle': 'MentView — Interactive Concept Map Visualizer',

      'storage.initializing': 'Initializing…',
      'storage.saving': 'Saving…',
      'storage.saved': 'Saved locally',
      'storage.memoryOnly': 'Memory only',

      'topbar.saveStatusTitle': 'Local storage status',
      'topbar.addNode': 'Node',
      'topbar.addNodeTitle': 'Create a new concept at the visible canvas center',
      'topbar.connect': 'Connect',
      'topbar.connectTitle': 'Connect mode: click source node then target node',
      'topbar.layoutGroupAria': 'Map layout mode',
      'topbar.layoutFreeform': 'Freeform',
      'topbar.layoutFreeformTitle': 'Freeform concept map',
      'topbar.layoutColumns': 'Columns',
      'topbar.layoutColumnsTitle': 'Columns grouped by category',
      'topbar.routingGroupAria': 'Edge routing style',
      'topbar.routeOrthogonal': '90°',
      'topbar.routeOrthogonalTitle': 'Orthogonal 90° routed edges',
      'topbar.routeCurved': 'Curved',
      'topbar.routeCurvedTitle': 'Organic curved Bezier edges',
      'topbar.edgesOnDemand': 'On demand',
      'topbar.edgesOnDemandTitle': 'On-demand edges: dims idle edges and highlights incoming/outgoing edges on hover or select',
      'topbar.layoutMenu': 'Layout',
      'topbar.layoutMenuTitle': 'Auto-arrange or manage the initial layout of this map',
      'topbar.layoutMenuSection': 'Map Layout',
      'topbar.autoArrange': 'Auto-arrange now',
      'topbar.restoreInitialLayout': 'Restore initial layout',
      'topbar.setCurrentAsInitial': 'Set current layout as initial',
      'topbar.noInitialLayoutToast': 'This map does not have a saved initial layout yet.',
      'topbar.autoArrangedToast': 'Map auto-arranged.',
      'topbar.restoredLayoutToast': 'Initial layout restored.',
      'topbar.savedInitialLayoutToast': 'Current layout saved as initial.',
      'topbar.undoTitle': 'Undo (Ctrl+Z)',
      'topbar.undoAria': 'Undo',
      'topbar.redoTitle': 'Redo (Ctrl+Y)',
      'topbar.redoAria': 'Redo',
      'topbar.undoToast': 'Change undone.',
      'topbar.redoToast': 'Change redone.',
      'topbar.tags': 'Tags',
      'topbar.tagsTitle': 'Filter nodes by tags',
      'topbar.tagsMenuTitle': 'Filter by tag',
      'topbar.tagsClear': 'Clear filters',
      'topbar.tagsEmpty': 'No tags defined in this map.',
      'topbar.search': 'Search',
      'topbar.searchTitle': 'Search concepts across all maps (Ctrl+K)',
      'topbar.import': 'Import',
      'topbar.importTitle': 'Import or paste JSON and view AI prompt guide',
      'topbar.export': 'Export',
      'topbar.exportTitle': 'Export full JSON workspace, current branch, or Markdown notes',
      'topbar.langShort': 'EN',
      'topbar.langToggleTitle': 'Switch language (Español / English)',
      'topbar.langToggleAria': 'Switch language',
      'topbar.themeToggleTitle': 'Toggle light and dark theme',
      'topbar.themeToggleAria': 'Toggle theme',
      'topbar.langSwitchedToast': 'Language switched to English.',

      'subbar.navAria': 'Sub-map breadcrumbs and active filters',
      'subbar.activeTagsPrefix': 'Filters:',
      'subbar.clearTagsBtn': 'Clear filters',

      'canvas.viewportAria': 'Interactive concept map canvas',
      'canvas.edgesAria': 'Concept connections',
      'canvas.emptyTitle': 'This map is empty',
      'canvas.emptyBody': 'Add your first concept or import a JSON file to start organizing ideas here.',
      'canvas.emptyCta': '+ Create first node',
      'canvas.connectPickSource': 'Connect Mode: click the source node',
      'canvas.connectPickTarget': 'Source: "{title}". Now click the target node',
      'canvas.connectCancel': 'Cancel (Esc)',
      'canvas.connectModalTitle': 'New connection',
      'canvas.connectRoutePreview': '{from} → {to}',
      'canvas.connectLabelField': 'Relationship label',
      'canvas.connectLabelPlaceholder': 'e.g. Depends on, Sends data, Extends...',
      'canvas.connectStyleField': 'Line style',
      'canvas.connectStyleSolid': 'Solid',
      'canvas.connectStyleDashed': 'Dashed',
      'canvas.connectStyleDotted': 'Dotted',
      'canvas.connectCreateBtn': 'Create connection',
      'canvas.connectDefaultLabel': 'Relation',
      'canvas.connectCreatedToast': 'Connection created.',
      'canvas.connectSelfError': 'Cannot connect a node to itself.',
      'canvas.quickConnectTitle': 'Connect from this node',
      'canvas.cameraControlsAria': 'Canvas camera controls',
      'canvas.zoomOutTitle': 'Zoom out (-)',
      'canvas.zoomLevelTitle': 'Current zoom level',
      'canvas.zoomInTitle': 'Zoom in (+)',
      'canvas.fitView': 'Fit view',
      'canvas.fitViewTitle': 'Center and fit map to view (0)',
      'canvas.newNodeTitle': 'New concept',
      'canvas.newNodeSummary': 'Short summary of the concept.',
      'canvas.columnMoveLeft': 'Move column left',
      'canvas.columnMoveRight': 'Move column right',
      'canvas.columnEdit': 'Edit group / column',
      'canvas.columnUnassigned': 'Ungrouped',
      'canvas.quickViewTitle': 'Quick view: {title}',
      'canvas.quickViewOpenFull': 'Open in full view',

      'inspector.panelAria': 'Inspector and editor',
      'inspector.showTitle': 'Show inspector panel',
      'inspector.showLabel': 'Inspector',
      'inspector.collapseTitle': 'Collapse side panel',
      'inspector.workspaceBadge': 'Workspace',
      'inspector.unsavedBadge': 'Unsaved',
      'inspector.readBadge': 'Concept',
      'inspector.editBadge': 'Editing',
      'inspector.edgeBadge': 'Connection',
      'inspector.noSummary': 'No summary provided.',
      'inspector.editNodeBtn': 'Edit',
      'inspector.connectFromBtn': 'Connect from here',
      'inspector.focusNodeBtn': 'Focus',
      'inspector.submapHeading': 'Encapsulated sub-map',
      'inspector.submapEnterBtn': 'Enter sub-map',
      'inspector.submapQuickBtn': 'Quick view',
      'inspector.submapCreateBtn': 'Create sub-map',
      'inspector.submapImportBtn': 'Import JSON as sub-map',
      'inspector.submapEmpty': 'This node does not have a linked sub-map yet.',
      'inspector.submapStats': '{nodes} nodes · {edges} connections',
      'inspector.crossRefHeading': 'Also present in...',
      'inspector.crossRefJump': 'Jump to map',
      'inspector.sectionsEmpty': 'This concept has no note sections yet.',
      'inspector.connectionsHeading': 'Connections ({count})',
      'inspector.connectionsEmpty': 'No linked connections.',
      'inspector.connIncomingPrefix': '← ',
      'inspector.connOutgoingPrefix': '→ ',
      'inspector.connNoLabel': 'Unlabeled',
      'inspector.deleteEdgeTitle': 'Delete connection',
      'inspector.overviewStatsNodes': 'Nodes in map',
      'inspector.overviewStatsEdges': 'Connections',
      'inspector.overviewStatsMaps': 'Total maps',
      'inspector.overviewStatsScenarios': 'Scenarios',
      'inspector.groupsHeading': 'Groups / Columns',
      'inspector.addGroupBtn': '+ Group',
      'inspector.groupsEmpty': 'No groups defined in this map yet.',
      'inspector.groupModalNewTitle': 'New group',
      'inspector.groupModalEditTitle': 'Edit group',
      'inspector.groupNameLabel': 'Group name',
      'inspector.groupNamePlaceholder': 'e.g. Fundamentals, Data Layer...',
      'inspector.groupColorLabel': 'Accent color',
      'inspector.groupDeleteBtn': 'Delete group',
      'inspector.groupSavedToast': 'Group saved.',
      'inspector.groupDeletedToast': 'Group deleted.',
      'inspector.shortcutsHeading': 'Shortcuts & navigation',
      'inspector.shortcutsPan': 'Right-drag or hold Space + left-drag to pan the canvas.',
      'inspector.shortcutsSubmap': 'Double-click a stacked card to enter; Alt + double-click for quick view.',
      'inspector.shortcutsKeys': 'Ctrl+K search across workspace · Ctrl+Z / Ctrl+Y undo & redo.',
      'inspector.resetWorkspaceBtn': 'Reset to default workspace',
      'inspector.resetConfirmTitle': 'Reset to default workspace',
      'inspector.resetConfirmMsg': 'This restores the initial MentView sample workspace. You can revert this action with Undo (Ctrl+Z).',
      'inspector.resetConfirmBtn': 'Reset',
      'inspector.resetDoneToast': 'Workspace reset to initial defaults.',
      'inspector.edgeOriginLabel': 'Source',
      'inspector.edgeTargetLabel': 'Target',
      'inspector.edgeLabelField': 'Label',
      'inspector.edgeStyleField': 'Stroke style',
      'inspector.edgeSaveBtn': 'Save connection',
      'inspector.edgeReverseBtn': 'Reverse direction',
      'inspector.edgeDeleteBtn': 'Delete connection',
      'inspector.edgeSavedToast': 'Connection updated.',
      'inspector.edgeReversedToast': 'Connection direction reversed.',
      'inspector.edgeDeletedToast': 'Connection deleted.',

      'nodeForm.titleLabel': 'Concept title',
      'nodeForm.titleRequired': 'Concept title is required.',
      'nodeForm.summaryLabel': 'Short summary (1-2 lines)',
      'nodeForm.groupLabel': 'Group / Column',
      'nodeForm.noGroupOption': '— No group —',
      'nodeForm.colorLabel': 'Card color',
      'nodeForm.colorModeInherit': 'Inherit from group / theme',
      'nodeForm.colorModeCustom': 'Custom color',
      'nodeForm.tagsLabel': 'Tags (comma-separated)',
      'nodeForm.tagsPlaceholder': 'e.g. Core, Backend, HTTP',
      'nodeForm.conceptKeyLabel': 'Shared key (conceptKey)',
      'nodeForm.conceptKeyHint': 'When another map shares this key, it appears under "Also present in...".',
      'nodeForm.subMapLabel': 'Linked sub-map',
      'nodeForm.subMapNone': '— None —',
      'nodeForm.sectionsHeading': 'Note sections (Markdown)',
      'nodeForm.addSectionBtn': '+ Section',
      'nodeForm.sectionHeader': 'Section {index}',
      'nodeForm.sectionTitleLabel': 'Section title',
      'nodeForm.sectionToneLabel': 'Tone',
      'nodeForm.toneDefault': 'Neutral',
      'nodeForm.toneInfo': 'Info',
      'nodeForm.toneAccent': 'Accent',
      'nodeForm.toneWarning': 'Warning',
      'nodeForm.toneDanger': 'Critical / Pitfall',
      'nodeForm.sectionOpenLabel': 'Expanded by default',
      'nodeForm.sectionContentLabel': 'Content (lightweight Markdown)',
      'nodeForm.sectionContentPlaceholder': 'Use **bold**, - lists, `code`, or > quotes...',
      'nodeForm.removeSectionBtn': 'Remove',
      'nodeForm.moveUpTitle': 'Move up',
      'nodeForm.moveDownTitle': 'Move down',
      'nodeForm.saveBtn': 'Save changes',
      'nodeForm.cancelBtn': 'Cancel',
      'nodeForm.deleteBtn': 'Delete node',
      'nodeForm.nodeSavedToast': 'Changes saved.',
      'nodeForm.nodeDeletedToast': 'Node deleted.',
      'nodeForm.deleteConfirmTitle': 'Delete concept',
      'nodeForm.deleteConfirmMsg': 'Are you sure you want to delete "{title}" and its {edges} connection(s)?',
      'nodeForm.deleteCascadeWarning': ' Warning: this will also cascade-delete {subMaps} nested sub-map(s) containing {subNodes} internal node(s).',
      'nodeForm.dirtyConfirmTitle': 'Unsaved changes',
      'nodeForm.dirtyConfirmMsg': 'You have unsaved edits in "{title}". Discard them and continue?',
      'nodeForm.dirtyDiscardBtn': 'Discard changes',
      'nodeForm.dirtyKeepBtn': 'Keep editing',

      'scenario.barAria': 'Scenario simulator',
      'scenario.barTitle': 'Scenarios',
      'scenario.selectAria': 'Select scenario',
      'scenario.selectOptionNone': '— Select scenario —',
      'scenario.selectPrompt': 'Select a scenario',
      'scenario.newBtn': '+ New',
      'scenario.newTitle': 'Create a new scenario',
      'scenario.editBtn': 'Edit',
      'scenario.editTitle': 'Edit current scenario',
      'scenario.prevBtn': '← Previous',
      'scenario.prevTitle': 'Previous step (←)',
      'scenario.nextBtn': 'Next →',
      'scenario.nextTitle': 'Next step (→)',
      'scenario.exitBtn': 'Exit',
      'scenario.exitTitle': 'Exit simulation (Esc)',
      'scenario.stepCardAria': 'Current scenario step',
      'scenario.createPill': '+ Create scenario',
      'scenario.createPillTitle': 'Create a step-by-step scenario for this map',
      'scenario.stepCounter': 'Step {current} of {total}',
      'scenario.stepNodeChip': 'Concept: {title}',
      'scenario.stepEdgeChip': 'Flow: {label}',
      'scenario.modalCreateTitle': 'New scenario',
      'scenario.modalEditTitle': 'Edit scenario',
      'scenario.nameLabel': 'Scenario name',
      'scenario.namePlaceholder': 'e.g. Complete HTTP request lifecycle',
      'scenario.descLabel': 'Short context',
      'scenario.descPlaceholder': 'Brief description of this walkthrough',
      'scenario.stepsHeading': 'Steps ({count})',
      'scenario.addStepBtn': '+ Add step',
      'scenario.stepItemHeader': 'Step {index}',
      'scenario.stepNodeLabel': 'Active node',
      'scenario.stepEdgeLabel': 'Highlighted edge (optional)',
      'scenario.stepNoEdge': '— No edge —',
      'scenario.stepTitleLabel': 'Step title',
      'scenario.stepTitlePlaceholder': 'What happens at this step',
      'scenario.stepDetailLabel': 'Step details',
      'scenario.stepDetailPlaceholder': 'Explain what happens to the system, data, or concept here',
      'scenario.removeStepBtn': 'Remove',
      'scenario.deleteBtn': 'Delete scenario',
      'scenario.deleteConfirmTitle': 'Delete scenario',
      'scenario.deleteConfirmMsg': 'Are you sure you want to delete scenario "{name}"? You can undo this action with Ctrl+Z.',
      'scenario.saveRunBtn': 'Save & simulate',
      'scenario.saveBtn': 'Save changes',
      'scenario.validationName': 'Enter a name for the scenario.',
      'scenario.validationNoNodes': 'The map needs at least one node before creating a scenario.',
      'scenario.savedToast': 'Scenario saved.',
      'scenario.deletedToast': 'Scenario deleted.',

      'modal.defaultTitle': 'Dialog',
      'modal.closeAria': 'Close dialog',
      'modal.cancel': 'Cancel',
      'modal.confirm': 'Confirm',

      'modals.importTitle': 'Import JSON workspace or sub-map',
      'modals.importTargetLabel': 'Import destination',
      'modals.importTargetReplace': 'Replace full current workspace',
      'modals.importTargetGraft': 'Graft as sub-map of "{title}"',
      'modals.importGraftUnavailable': 'Select a node first if you want to graft as its sub-map.',
      'modals.importFileLabel': 'Load .json file',
      'modals.importPasteLabel': 'Or paste JSON directly',
      'modals.importPastePlaceholder': '{ "schemaVersion": "1.0", "rootMapId": "map-root", "maps": { ... } }',
      'modals.importBtn': 'Import JSON',
      'modals.importSchemaToggle': 'View ideal JSON v1.0 schema',
      'modals.importCopyPromptBtn': 'Copy AI prompt',
      'modals.importPromptCopiedToast': 'AI prompt template copied to clipboard.',
      'modals.importPromptCopyFail': 'Could not copy automatically; please select and copy the prompt manually.',
      'modals.importNoInputError': 'Choose a .json file or paste valid JSON text.',
      'modals.importInvalidJsonError': 'Invalid JSON syntax: {detail}',
      'modals.importSuccessToast': 'Workspace imported ({maps} map(s), {nodes} nodes).',
      'modals.importGraftSuccessToast': 'Sub-map grafted onto "{title}" ({maps} map(s), {nodes} nodes).',
      'modals.importWarningsTitle': 'Import completed with {count} normalized warning(s):',
      'modals.importWarningsClose': 'Got it',

      'modals.exportTitle': 'Export knowledge',
      'modals.exportFullTitle': 'Full workspace (.json)',
      'modals.exportFullDesc': 'Includes all maps, nested sub-maps, Markdown sections, and scenarios.',
      'modals.exportBranchTitle': 'Current branch only (.json)',
      'modals.exportBranchDesc': 'Exports only "{title}" and its descendant sub-maps as a standalone workspace.',
      'modals.exportMdTitle': 'Markdown notes (.md)',
      'modals.exportMdDesc': 'Readable document with map hierarchy, summaries, sections, and connections.',
      'modals.exportDownloadBtn': 'Download',
      'modals.exportDoneToast': 'Generated file "{filename}".',

      'modals.searchTitle': 'Global search',
      'modals.searchPlaceholder': 'Search by title, summary, tag, conceptKey, or notes…',
      'modals.searchEmpty': 'No matching concepts found across the workspace.',
      'modals.searchHint': 'Use ↑ ↓ to navigate and Enter to jump to the map and focus the node.',

      'schema.errNotObject': 'JSON root must be a valid plain object.',
      'schema.errNoMaps': 'Missing valid "maps" dictionary (must be an object of maps).',
      'schema.errMissingRootMap': 'Root map "{rootMapId}" does not exist inside "maps".',
      'schema.errNoValidMaps': 'No valid map object found inside "maps".',
      'schema.warnMissingVersion': 'Missing "schemaVersion"; defaulted to "1.0".',
      'schema.warnMissingMetaTitle': 'Missing "meta.title"; applied default title.',
      'schema.warnInvalidLayout': 'Map "{mapId}": invalid or missing layout; defaulted to "freeform".',
      'schema.warnInvalidRouting': 'Map "{mapId}": invalid or missing edgeRouting; defaulted to "orthogonal".',
      'schema.warnAutoCoords': 'Map "{mapId}": {count} node(s) missing (x, y) coordinates; auto-layout queued.',
      'schema.warnUnknownGroup': 'Map "{mapId}", node "{nodeId}": unknown group "{groupId}"; unlinked.',
      'schema.warnDroppedEdge': 'Map "{mapId}": dropped edge "{edgeId}" due to invalid endpoints or self-loop.',
      'schema.warnInvalidEdgeStyle': 'Map "{mapId}", edge "{edgeId}": unknown style; defaulted to "solid".',
      'schema.warnInvalidSubMap': 'Map "{mapId}", node "{nodeId}": non-existent subMapId "{subMapId}"; cleared.',
      'schema.warnSubMapCycle': 'Map "{mapId}", node "{nodeId}": subMapId "{subMapId}" created a cycle; link broken.',
      'schema.warnDroppedScenarioStep': 'Map "{mapId}", scenario "{scenarioId}": step skipped because target node does not exist.',
      'schema.warnDroppedScenario': 'Map "{mapId}": scenario "{scenarioId}" dropped because it has no valid steps.',
      'schema.warnInvalidColor': 'Map "{mapId}", entity "{id}": invalid hex color; defaulted.',
      'schema.warnInvalidSectionTone': 'Map "{mapId}", node "{nodeId}": invalid section tone; defaulted to "default".',
      'schema.defaultWorkspaceTitle': 'Knowledge Workspace',
      'schema.defaultMapTitle': 'Untitled Map',
      'schema.defaultNodeTitle': 'Untitled Concept',
      'schema.defaultSectionTitle': 'Notes',
      'schema.defaultStepTitle': 'Step {index}',
      'schema.defaultScenarioTitle': 'Scenario {index}',
      'schema.defaultGroupTitle': 'Group {index}',

      'prompt.aiTemplate': AI_PROMPT_EN
    }
  };

  var currentLang = detectInitialLang();
  var listeners = [];

  /**
   * Detects initial UI language from `localStorage`, `<html lang>`, or default `'es'`.
   *
   * @returns {'es'|'en'} Active initial language code.
   */
  function detectInitialLang() {
    try {
      var raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && SUPPORTED_LANGS.indexOf(parsed.lang) !== -1) {
        return parsed.lang;
      }
    } catch (e) {
      // Ignore storage access errors under strict file:// policies.
    }

    if (typeof document !== 'undefined' && document.documentElement) {
      var docLang = document.documentElement.lang;
      if (SUPPORTED_LANGS.indexOf(docLang) !== -1) {
        return docLang;
      }
    }

    return DEFAULT_LANG;
  }

  /**
   * Merges the selected language into `mentview_ui_prefs_v1` without overwriting other prefs.
   *
   * @param {'es'|'en'} lang - Language code to persist.
   * @returns {void}
   */
  function persistLangPreference(lang) {
    var prefs = {};
    try {
      var raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        prefs = parsed;
      }
    } catch (e) {
      prefs = {};
    }

    prefs.lang = lang;

    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch (e) {
      // Ignore storage write errors under strict file:// policies.
    }
  }

  /**
   * Returns the currently active UI language code.
   *
   * @returns {'es'|'en'} Current active language (`'es'` or `'en'`).
   */
  function getLang() {
    return currentLang;
  }

  /**
   * Returns a shallow copy of supported language codes.
   *
   * @returns {Array<string>} Supported language identifiers.
   */
  function getSupportedLanguages() {
    return SUPPORTED_LANGS.slice();
  }

  /**
   * Checks whether a translation key exists in the target (or current) dictionary.
   *
   * @param {string} key - Translation key to check.
   * @param {'es'|'en'} [lang] - Optional language dictionary to inspect.
   * @returns {boolean} True if the key is defined.
   */
  function hasKey(key, lang) {
    var dict = DICTIONARIES[lang || currentLang];
    if (!dict) {
      return false;
    }
    return Object.prototype.hasOwnProperty.call(dict, key);
  }

  /**
   * Resolves a translation key for the active language and interpolates `{param}` tokens.
   *
   * @param {string} key - Dictionary lookup key.
   * @param {Object<string, *>} [params] - Optional named placeholder replacements.
   * @returns {string} Localized and formatted string, or `key` if missing.
   */
  function t(key, params) {
    if (typeof key !== 'string' || !key) {
      return '';
    }
    var dict = DICTIONARIES[currentLang] || DICTIONARIES[DEFAULT_LANG];
    var template = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : (Object.prototype.hasOwnProperty.call(DICTIONARIES[DEFAULT_LANG], key)
        ? DICTIONARIES[DEFAULT_LANG][key]
        : key);

    if (!params || typeof params !== 'object') {
      return template;
    }

    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, name) {
      if (!Object.prototype.hasOwnProperty.call(params, name)) {
        return match;
      }
      var val = params[name];
      return val === null || val === undefined ? '' : String(val);
    });
  }

  /**
   * Applies `data-i18n`, `data-i18n-title`, `data-i18n-placeholder`, and `data-i18n-aria` to `el`.
   *
   * @param {Element} el - Target DOM element carrying translation attributes.
   * @returns {void}
   */
  function translateElement(el) {
    if (!el || typeof el.getAttribute !== 'function') {
      return;
    }

    var textKey = el.getAttribute('data-i18n');
    if (textKey) {
      var translated = t(textKey);
      el.textContent = translated;
      if (el.tagName === 'TITLE' && typeof document !== 'undefined') {
        document.title = translated;
      }
    }

    var titleKey = el.getAttribute('data-i18n-title');
    if (titleKey) {
      el.setAttribute('title', t(titleKey));
    }

    var placeholderKey = el.getAttribute('data-i18n-placeholder');
    if (placeholderKey) {
      el.setAttribute('placeholder', t(placeholderKey));
    }

    var ariaKey = el.getAttribute('data-i18n-aria');
    if (ariaKey) {
      el.setAttribute('aria-label', t(ariaKey));
    }
  }

  /**
   * Translates all annotated elements inside `root` (defaults to `document` including `<title>`).
   *
   * @param {Document|Element|DocumentFragment} [root=document] - Subtree root to translate.
   * @returns {void}
   */
  function applyToDom(root) {
    var targetRoot = root || (typeof document !== 'undefined' ? document : null);
    if (!targetRoot || typeof targetRoot.querySelectorAll !== 'function') {
      return;
    }

    if (typeof targetRoot.hasAttribute === 'function') {
      translateElement(targetRoot);
    }

    var selector = '[data-i18n], [data-i18n-title], [data-i18n-placeholder], [data-i18n-aria]';
    var nodes = targetRoot.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) {
      translateElement(nodes[i]);
    }
  }

  /**
   * Notifies registered listeners when the active language changes.
   *
   * @param {'es'|'en'} lang - Newly active language code.
   * @returns {void}
   */
  function notifyListeners(lang) {
    var snapshot = listeners.slice();
    for (var i = 0; i < snapshot.length; i++) {
      try {
        snapshot[i](lang);
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('Error in i18n listener:', err);
        }
      }
    }
  }

  /**
   * Switches the active UI language, persists it non-destructively, updates DOM, and notifies listeners.
   *
   * @param {'es'|'en'} lang - Target language code.
   * @returns {boolean} True if language was valid and applied, false otherwise.
   */
  function setLang(lang) {
    if (SUPPORTED_LANGS.indexOf(lang) === -1) {
      return false;
    }

    currentLang = lang;
    persistLangPreference(lang);

    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = lang;
    }

    applyToDom(typeof document !== 'undefined' ? document : null);
    notifyListeners(lang);
    return true;
  }

  /**
   * Toggles between Spanish (`'es'`) and English (`'en'`) and returns the new language code.
   *
   * @returns {'es'|'en'} Newly active language code.
   */
  function toggleLang() {
    var next = currentLang === 'es' ? 'en' : 'es';
    setLang(next);
    return next;
  }

  /**
   * Subscribes a callback invoked whenever the UI language changes.
   *
   * @param {Function} callback - Listener receiving the new language code (`'es' | 'en'`).
   * @returns {Function} Unsubscribe function that removes the listener.
   */
  function onChange(callback) {
    if (typeof callback !== 'function') {
      return function () {};
    }
    listeners.push(callback);
    return function unsubscribe() {
      listeners = listeners.filter(function (fn) {
        return fn !== callback;
      });
    };
  }

  MentView.i18n = {
    t: t,
    getLang: getLang,
    setLang: setLang,
    toggleLang: toggleLang,
    getSupportedLanguages: getSupportedLanguages,
    hasKey: hasKey,
    applyToDom: applyToDom,
    onChange: onChange
  };
})(window.MentView);
