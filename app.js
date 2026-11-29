/* ==========================================================================
   InfoMap — Coordinador e Inicialización (app.js)
   Conecta eventos globales entre state.js, canvas.js y ui.js
   ========================================================================== */

window.InfoMap = window.InfoMap || {};

(function (InfoMap) {
  'use strict';

  function isTypingInField(target) {
    if (!target) return false;
    var tag = (target.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function exportJsonFile() {
    var jsonText = InfoMap.state.exportJsonString();
    var blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'mapa-gestion-informacion.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    InfoMap.ui.showToast('Exportado como mapa-gestion-informacion.json', 'success');
  }

  function handleImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ''));
        var result = InfoMap.state.importFromObject(parsed);
        if (!result.ok) {
          InfoMap.ui.showToast('Error al importar: ' + result.error, 'error');
          return;
        }
        InfoMap.canvas.fitToView(true);
        var msg = 'Mapa importado: ' + result.nodesCount + ' roles y ' + result.edgesCount + ' conexiones.';
        if (result.droppedEdges > 0) {
          msg += ' (' + result.droppedEdges + ' arista(s) inválida(s) omitida(s)).';
        }
        InfoMap.ui.showToast(msg, 'success');
      } catch (err) {
        InfoMap.ui.showToast('El archivo no contiene JSON válido.', 'error');
      }
    };
    reader.onerror = function () {
      InfoMap.ui.showToast('No se pudo leer el archivo seleccionado.', 'error');
    };
    reader.readAsText(file, 'UTF-8');
  }

  function bindGlobalControls() {
    // Agregar nuevo nodo en el centro visible
    document.getElementById('btn-add-node').addEventListener('click', function () {
      var center = InfoMap.canvas.getVisibleCenter();
      var ui = InfoMap.state.getUI();
      var created = InfoMap.state.addNode({
        title: 'Nuevo Rol',
        phaseId: center.phaseId,
        x: center.x,
        y: center.y,
        minLevel: Math.min(ui.companyLevel, 4),
        summary: 'Describe brevemente el propósito de este rol en el flujo de información.'
      });
      InfoMap.ui.showToast('Rol creado en el centro del lienzo. Edita sus detalles en el panel derecho.', 'success');
      var titleInput = document.getElementById('ed-title');
      if (titleInput) {
        titleInput.focus();
        titleInput.select();
      }
      return created;
    });

    // Modo Conectar
    document.getElementById('btn-connect-mode').addEventListener('click', function () {
      var ui = InfoMap.state.getUI();
      InfoMap.state.setConnectMode(!ui.connectMode, null);
    });

    document.getElementById('btn-cancel-connect').addEventListener('click', function () {
      InfoMap.state.setConnectMode(false, null);
    });

    // Nivel de empresa y visibilidad de roles absorbidos
    document.getElementById('select-company-level').addEventListener('change', function (e) {
      InfoMap.state.setCompanyLevel(Number(e.target.value));
    });

    document.getElementById('toggle-show-absorbed').addEventListener('change', function (e) {
      InfoMap.state.setShowAbsorbed(e.target.checked);
    });

    // Modo Impacto de la IA
    document.getElementById('btn-ai-mode').addEventListener('click', function () {
      InfoMap.state.toggleAiMode();
    });

    // Mostrar / ocultar etiquetas de flechas
    document.getElementById('btn-edge-labels').addEventListener('click', function () {
      InfoMap.state.toggleEdgeLabels();
    });

    // Persistencia: Exportar, Importar, Restablecer
    document.getElementById('btn-export-json').addEventListener('click', exportJsonFile);

    var fileInput = document.getElementById('input-import-json');
    document.getElementById('btn-import-json').addEventListener('click', function () {
      fileInput.value = '';
      fileInput.click();
    });
    fileInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (file) handleImportFile(file);
    });

    document.getElementById('btn-reset-data').addEventListener('click', function () {
      InfoMap.ui.openConfirmModal({
        title: 'Restablecer mapa por defecto',
        message: 'Se perderán tus cambios locales y se restaurarán los 24 roles, conexiones y escenarios originales. ¿Deseas continuar?',
        confirmLabel: 'Sí, restablecer',
        danger: true,
        onConfirm: function () {
          InfoMap.state.resetToDefault();
          InfoMap.canvas.fitToView(true);
          InfoMap.ui.showToast('Mapa restablecido a los datos originales', 'info');
        }
      });
    });

    // Panel lateral colapsable
    document.getElementById('btn-toggle-inspector').addEventListener('click', function () {
      InfoMap.state.setInspectorCollapsed(true);
    });
    document.getElementById('btn-open-inspector').addEventListener('click', function () {
      InfoMap.state.setInspectorCollapsed(false);
    });

    // Controles de navegación del lienzo
    document.getElementById('btn-zoom-in').addEventListener('click', function () {
      InfoMap.canvas.zoomIn();
    });
    document.getElementById('btn-zoom-out').addEventListener('click', function () {
      InfoMap.canvas.zoomOut();
    });
    document.getElementById('btn-fit-view').addEventListener('click', function () {
      InfoMap.canvas.fitToView(true);
    });

    // Simulador de escenarios
    document.getElementById('select-scenario').addEventListener('change', function (e) {
      var val = e.target.value;
      if (!val) {
        InfoMap.state.stopSimulation();
        InfoMap.canvas.fitToView(true);
      } else {
        InfoMap.state.startSimulation(val);
      }
    });

    document.getElementById('btn-sim-prev').addEventListener('click', function () {
      InfoMap.state.stepSimulation(-1);
    });

    document.getElementById('btn-sim-next').addEventListener('click', function () {
      InfoMap.state.stepSimulation(1);
    });

    document.getElementById('btn-sim-exit').addEventListener('click', function () {
      InfoMap.state.stopSimulation();
      InfoMap.canvas.fitToView(true);
    });

    document.getElementById('btn-new-scenario').addEventListener('click', function () {
      InfoMap.ui.openScenarioModal(null);
    });

    document.getElementById('btn-edit-scenario').addEventListener('click', function () {
      var sim = InfoMap.state.getUI().simulation;
      if (sim.active && sim.scenarioId) {
        InfoMap.ui.openScenarioModal(sim.scenarioId);
      }
    });

    // Atajos de teclado globales
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (InfoMap.ui.isModalOpen()) {
          InfoMap.ui.closeModal();
          return;
        }
        var ui = InfoMap.state.getUI();
        if (ui.connectMode) {
          InfoMap.state.setConnectMode(false, null);
          return;
        }
        if (ui.simulation.active) {
          InfoMap.state.stopSimulation();
          InfoMap.canvas.fitToView(true);
          return;
        }
        if (ui.editingNode) {
          InfoMap.state.setEditingNode(false);
          return;
        }
        InfoMap.state.clearSelection();
        return;
      }

      if (InfoMap.ui.isModalOpen() || isTypingInField(e.target)) return;

      var uiState = InfoMap.state.getUI();
      if (uiState.simulation.active) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          InfoMap.state.stepSimulation(1);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          InfoMap.state.stepSimulation(-1);
          return;
        }
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && uiState.selectedEdgeId) {
        e.preventDefault();
        InfoMap.state.deleteEdge(uiState.selectedEdgeId);
        InfoMap.ui.showToast('Conexión eliminada', 'info');
        return;
      }

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        InfoMap.canvas.zoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        InfoMap.canvas.zoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        InfoMap.canvas.fitToView(true);
      }
    });
  }

  function init() {
    InfoMap.state.init();
    InfoMap.ui.init();
    InfoMap.canvas.init({
      onRequestConnect: function (fromId, toId) {
        InfoMap.ui.openConnectModal(fromId, toId);
      }
    });
    bindGlobalControls();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.InfoMap);
