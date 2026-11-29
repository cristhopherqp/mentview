/* ==========================================================================
   InfoMap — Gestión de Estado y Persistencia Local (state.js)
   ========================================================================== */

window.InfoMap = window.InfoMap || {};

(function (InfoMap) {
  'use strict';

  var STORAGE_KEY = 'infomap_enterprise_state_v1';
  var VALID_AI_LEVELS = ['medio', 'alto', 'transformador'];

  /* ------------------------------------------------------------------------
     Utilidades compartidas
     ------------------------------------------------------------------------ */
  var utils = {
    deepClone: function (obj) {
      return JSON.parse(JSON.stringify(obj));
    },

    escapeHtml: function (value) {
      if (value === null || value === undefined) return '';
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    slugify: function (text) {
      return String(text || 'item')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32) || 'item';
    },

    generateUniqueId: function (prefix, existingIds) {
      var set = {};
      for (var i = 0; i < existingIds.length; i++) {
        set[existingIds[i]] = true;
      }
      var base = prefix || 'id';
      if (!set[base]) return base;
      var counter = 2;
      while (set[base + '-' + counter]) {
        counter++;
      }
      return base + '-' + counter;
    },

    clamp: function (val, min, max) {
      return Math.max(min, Math.min(max, val));
    }
  };

  InfoMap.utils = utils;

  /* ------------------------------------------------------------------------
     Validación y normalización de esquema JSON
     ------------------------------------------------------------------------ */
  function validateAndNormalizeData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, error: 'El archivo JSON debe contener un objeto raíz válido.' };
    }
    if (!Array.isArray(raw.nodes)) {
      return { ok: false, error: 'El JSON no contiene un arreglo válido en "nodes".' };
    }
    if (!Array.isArray(raw.edges)) {
      return { ok: false, error: 'El JSON no contiene un arreglo válido en "edges".' };
    }

    var defaults = InfoMap.DEFAULT_DATA;

    // Fases
    var phases = Array.isArray(raw.phases) && raw.phases.length > 0
      ? raw.phases.map(function (p, idx) {
          var fallback = defaults.phases[idx] || defaults.phases[0];
          return {
            id: (p && typeof p.id === 'string' && p.id.trim()) ? p.id.trim() : fallback.id,
            name: (p && typeof p.name === 'string' && p.name.trim()) ? p.name.trim() : fallback.name,
            color: (p && typeof p.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(p.color.trim())) ? p.color.trim() : fallback.color
          };
        })
      : utils.deepClone(defaults.phases);

    var phaseMap = {};
    phases.forEach(function (p) { phaseMap[p.id] = p; });
    var defaultPhaseId = phases[0].id;

    // Niveles de empresa
    var companyLevels = Array.isArray(raw.companyLevels) && raw.companyLevels.length > 0
      ? raw.companyLevels.map(function (lvl, idx) {
          var num = Number(lvl && lvl.level);
          return {
            level: Number.isFinite(num) ? utils.clamp(Math.round(num), 1, 4) : (idx + 1),
            name: (lvl && typeof lvl.name === 'string' && lvl.name.trim()) ? lvl.name.trim() : ('Nivel ' + (idx + 1))
          };
        })
      : utils.deepClone(defaults.companyLevels);

    // Nodos
    var seenNodeIds = {};
    var nodes = [];
    for (var i = 0; i < raw.nodes.length; i++) {
      var n = raw.nodes[i];
      if (!n || typeof n !== 'object') continue;
      var rawId = (typeof n.id === 'string' && n.id.trim()) ? n.id.trim() : ('nodo-' + (i + 1));
      var nodeId = rawId;
      if (seenNodeIds[nodeId]) {
        nodeId = utils.generateUniqueId(rawId, Object.keys(seenNodeIds));
      }
      seenNodeIds[nodeId] = true;

      var title = (typeof n.title === 'string' && n.title.trim()) ? n.title.trim() : 'Rol sin título';
      var phaseId = (typeof n.phaseId === 'string' && phaseMap[n.phaseId]) ? n.phaseId : defaultPhaseId;
      var x = Number.isFinite(Number(n.x)) ? Math.round(Number(n.x)) : (100 + (i % 4) * 420);
      var y = Number.isFinite(Number(n.y)) ? Math.round(Number(n.y)) : (110 + Math.floor(i / 4) * 180);
      var minLevel = Number.isFinite(Number(n.minLevel)) ? utils.clamp(Math.round(Number(n.minLevel)), 1, 4) : 1;

      var absorbedBy = {};
      if (n.absorbedBy && typeof n.absorbedBy === 'object' && !Array.isArray(n.absorbedBy)) {
        Object.keys(n.absorbedBy).forEach(function (k) {
          if (typeof n.absorbedBy[k] === 'string' && n.absorbedBy[k].trim()) {
            absorbedBy[String(k)] = n.absorbedBy[k].trim();
          }
        });
      }

      var rawAi = (n.aiImpact && typeof n.aiImpact === 'object') ? n.aiImpact : {};
      var aiLevel = VALID_AI_LEVELS.indexOf(rawAi.level) !== -1 ? rawAi.level : 'medio';

      nodes.push({
        id: nodeId,
        title: title,
        phaseId: phaseId,
        x: x,
        y: y,
        minLevel: minLevel,
        absorbedBy: absorbedBy,
        summary: typeof n.summary === 'string' ? n.summary : '',
        responsibilities: typeof n.responsibilities === 'string' ? n.responsibilities : '',
        deliverables: typeof n.deliverables === 'string' ? n.deliverables : '',
        failureImpact: typeof n.failureImpact === 'string' ? n.failureImpact : '',
        aiImpact: {
          level: aiLevel,
          changes: typeof rawAi.changes === 'string' ? rawAi.changes : '',
          risks: typeof rawAi.risks === 'string' ? rawAi.risks : ''
        }
      });
    }

    if (nodes.length === 0) {
      return { ok: false, error: 'El arreglo "nodes" no contiene ningún nodo válido.' };
    }

    // Conexiones (edges)
    var seenEdgeIds = {};
    var edges = [];
    var droppedEdges = 0;
    for (var j = 0; j < raw.edges.length; j++) {
      var e = raw.edges[j];
      if (!e || typeof e !== 'object') {
        droppedEdges++;
        continue;
      }
      var fromId = typeof e.from === 'string' ? e.from.trim() : '';
      var toId = typeof e.to === 'string' ? e.to.trim() : '';
      if (!seenNodeIds[fromId] || !seenNodeIds[toId] || fromId === toId) {
        droppedEdges++;
        continue;
      }
      var rawEdgeId = (typeof e.id === 'string' && e.id.trim()) ? e.id.trim() : ('edge-' + (j + 1));
      var edgeId = seenEdgeIds[rawEdgeId] ? utils.generateUniqueId(rawEdgeId, Object.keys(seenEdgeIds)) : rawEdgeId;
      seenEdgeIds[edgeId] = true;

      edges.push({
        id: edgeId,
        from: fromId,
        to: toId,
        label: typeof e.label === 'string' ? e.label.trim() : ''
      });
    }

    // Escenarios
    var scenarios = [];
    if (Array.isArray(raw.scenarios)) {
      var seenScenIds = {};
      for (var s = 0; s < raw.scenarios.length; s++) {
        var sc = raw.scenarios[s];
        if (!sc || typeof sc !== 'object' || !Array.isArray(sc.steps)) continue;
        var validSteps = [];
        for (var st = 0; st < sc.steps.length; st++) {
          var step = sc.steps[st];
          if (!step || typeof step !== 'object' || !seenNodeIds[step.nodeId]) continue;
          validSteps.push({
            nodeId: step.nodeId,
            edgeId: (typeof step.edgeId === 'string' && seenEdgeIds[step.edgeId]) ? step.edgeId : null,
            title: (typeof step.title === 'string' && step.title.trim()) ? step.title.trim() : ('Paso ' + (validSteps.length + 1)),
            detail: typeof step.detail === 'string' ? step.detail : ''
          });
        }
        if (validSteps.length === 0) continue;
        var rawScenId = (typeof sc.id === 'string' && sc.id.trim()) ? sc.id.trim() : ('esc-' + (s + 1));
        var scenId = seenScenIds[rawScenId] ? utils.generateUniqueId(rawScenId, Object.keys(seenScenIds)) : rawScenId;
        seenScenIds[scenId] = true;

        scenarios.push({
          id: scenId,
          name: (typeof sc.name === 'string' && sc.name.trim()) ? sc.name.trim() : ('Escenario ' + (scenarios.length + 1)),
          description: typeof sc.description === 'string' ? sc.description : '',
          steps: validSteps
        });
      }
    }

    return {
      ok: true,
      droppedEdges: droppedEdges,
      data: {
        version: (typeof raw.version === 'string' && raw.version.trim()) ? raw.version.trim() : '1.0',
        phases: phases,
        companyLevels: companyLevels,
        nodes: nodes,
        edges: edges,
        scenarios: scenarios
      }
    };
  }

  /* ------------------------------------------------------------------------
     Bus de eventos y estado en memoria
     ------------------------------------------------------------------------ */
  var listeners = {};
  var data = utils.deepClone(InfoMap.DEFAULT_DATA);
  var storageAvailable = true;

  var ui = {
    companyLevel: 4,
    showAbsorbed: true,
    aiMode: false,
    showEdgeLabels: true,
    selectedNodeId: null,
    selectedEdgeId: null,
    editingNode: false,
    connectMode: false,
    connectSourceId: null,
    hoveredNodeId: null,
    inspectorCollapsed: false,
    simulation: {
      active: false,
      scenarioId: null,
      stepIndex: 0
    }
  };

  function emit(eventName, payload) {
    var list = listeners[eventName];
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      try {
        list[i](payload);
      } catch (err) {
        console.error('Error en listener de ' + eventName + ':', err);
      }
    }
  }

  function persist() {
    emit('storage:status', { status: 'saving' });
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      storageAvailable = true;
      emit('storage:status', { status: 'saved', timestamp: Date.now() });
      return true;
    } catch (err) {
      storageAvailable = false;
      emit('storage:status', { status: 'memory-only', error: err.message });
      return false;
    }
  }

  function loadInitialData() {
    try {
      var stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        var parsed = JSON.parse(stored);
        var check = validateAndNormalizeData(parsed);
        if (check.ok) {
          data = check.data;
          storageAvailable = true;
          emit('storage:status', { status: 'saved', restored: true });
          return { restored: true };
        }
      }
    } catch (err) {
      storageAvailable = false;
      console.warn('No se pudo leer localStorage, se cargan datos por defecto:', err);
    }
    data = utils.deepClone(InfoMap.DEFAULT_DATA);
    persist();
    return { restored: false };
  }

  /* ------------------------------------------------------------------------
     Consultas sobre el grafo y niveles de madurez
     ------------------------------------------------------------------------ */
  function getNode(nodeId) {
    if (!nodeId) return null;
    for (var i = 0; i < data.nodes.length; i++) {
      if (data.nodes[i].id === nodeId) return data.nodes[i];
    }
    return null;
  }

  function getEdge(edgeId) {
    if (!edgeId) return null;
    for (var i = 0; i < data.edges.length; i++) {
      if (data.edges[i].id === edgeId) return data.edges[i];
    }
    return null;
  }

  function getPhase(phaseId) {
    for (var i = 0; i < data.phases.length; i++) {
      if (data.phases[i].id === phaseId) return data.phases[i];
    }
    return data.phases[0] || { id: 'estrategia', name: 'Fase', color: '#4f46e5' };
  }

  function getScenario(scenarioId) {
    if (!scenarioId) return null;
    for (var i = 0; i < data.scenarios.length; i++) {
      if (data.scenarios[i].id === scenarioId) return data.scenarios[i];
    }
    return null;
  }

  function isNodeActiveAtLevel(node, level) {
    var lvl = typeof level === 'number' ? level : ui.companyLevel;
    return (node.minLevel || 1) <= lvl;
  }

  function getAbsorbingNode(node, level) {
    var lvl = typeof level === 'number' ? level : ui.companyLevel;
    if (!node || isNodeActiveAtLevel(node, lvl)) return null;

    var current = node;
    var visited = {};
    visited[current.id] = true;

    for (var hop = 0; hop < 4; hop++) {
      var map = current.absorbedBy || {};
      var targetId = map[String(lvl)];
      if (!targetId) {
        // Buscar respaldo de un nivel menor si no fue definido explícitamente para este nivel
        for (var fallbackLvl = lvl - 1; fallbackLvl >= 1; fallbackLvl--) {
          if (map[String(fallbackLvl)]) {
            targetId = map[String(fallbackLvl)];
            break;
          }
        }
      }
      if (!targetId || visited[targetId]) break;
      var targetNode = getNode(targetId);
      if (!targetNode) break;
      if (isNodeActiveAtLevel(targetNode, lvl)) {
        return targetNode;
      }
      visited[targetId] = true;
      current = targetNode;
    }

    return null;
  }

  function getRolesAbsorbedBy(nodeId, level) {
    var lvl = typeof level === 'number' ? level : ui.companyLevel;
    var absorbed = [];
    for (var i = 0; i < data.nodes.length; i++) {
      var n = data.nodes[i];
      if (!isNodeActiveAtLevel(n, lvl)) {
        var absorber = getAbsorbingNode(n, lvl);
        if (absorber && absorber.id === nodeId) {
          absorbed.push(n);
        }
      }
    }
    return absorbed;
  }

  function getNodeConnections(nodeId) {
    var incoming = [];
    var outgoing = [];
    for (var i = 0; i < data.edges.length; i++) {
      var e = data.edges[i];
      if (e.from === nodeId) outgoing.push(e);
      if (e.to === nodeId) incoming.push(e);
    }
    return { incoming: incoming, outgoing: outgoing };
  }

  function getLevelStats(level) {
    var lvl = typeof level === 'number' ? level : ui.companyLevel;
    var activeCount = 0;
    var absorbedCount = 0;
    for (var i = 0; i < data.nodes.length; i++) {
      if (isNodeActiveAtLevel(data.nodes[i], lvl)) activeCount++;
      else absorbedCount++;
    }
    return {
      activeCount: activeCount,
      absorbedCount: absorbedCount,
      total: data.nodes.length
    };
  }

  /* ------------------------------------------------------------------------
     API pública de estado (CRUD + UI + Persistencia)
     ------------------------------------------------------------------------ */
  InfoMap.state = {
    init: loadInitialData,

    subscribe: function (eventName, handler) {
      if (!listeners[eventName]) listeners[eventName] = [];
      listeners[eventName].push(handler);
      return function unsubscribe() {
        listeners[eventName] = listeners[eventName].filter(function (fn) { return fn !== handler; });
      };
    },

    getData: function () {
      return data;
    },

    getUI: function () {
      return ui;
    },

    isStorageAvailable: function () {
      return storageAvailable;
    },

    getNode: getNode,
    getEdge: getEdge,
    getPhase: getPhase,
    getScenario: getScenario,
    isNodeActiveAtLevel: isNodeActiveAtLevel,
    getAbsorbingNode: getAbsorbingNode,
    getRolesAbsorbedBy: getRolesAbsorbedBy,
    getNodeConnections: getNodeConnections,
    getLevelStats: getLevelStats,

    /* --- Mutaciones de UI --- */
    setCompanyLevel: function (level) {
      var lvl = utils.clamp(Number(level) || 4, 1, 4);
      if (ui.companyLevel === lvl) return;
      ui.companyLevel = lvl;
      emit('ui:changed', { reason: 'companyLevel' });
    },

    setShowAbsorbed: function (show) {
      ui.showAbsorbed = Boolean(show);
      emit('ui:changed', { reason: 'showAbsorbed' });
    },

    toggleAiMode: function (forceVal) {
      ui.aiMode = typeof forceVal === 'boolean' ? forceVal : !ui.aiMode;
      emit('ui:changed', { reason: 'aiMode' });
    },

    toggleEdgeLabels: function (forceVal) {
      ui.showEdgeLabels = typeof forceVal === 'boolean' ? forceVal : !ui.showEdgeLabels;
      emit('ui:changed', { reason: 'edgeLabels' });
    },

    setInspectorCollapsed: function (collapsed) {
      ui.inspectorCollapsed = Boolean(collapsed);
      emit('ui:changed', { reason: 'inspectorCollapsed' });
    },

    selectNode: function (nodeId, options) {
      var opts = options || {};
      ui.selectedNodeId = nodeId && getNode(nodeId) ? nodeId : null;
      ui.selectedEdgeId = null;
      ui.editingNode = Boolean(opts.edit && ui.selectedNodeId);
      if (ui.selectedNodeId && opts.openInspector !== false) {
        ui.inspectorCollapsed = false;
      }
      emit('ui:changed', { reason: 'selection' });
    },

    selectEdge: function (edgeId) {
      ui.selectedEdgeId = edgeId && getEdge(edgeId) ? edgeId : null;
      ui.selectedNodeId = null;
      ui.editingNode = false;
      if (ui.selectedEdgeId) {
        ui.inspectorCollapsed = false;
      }
      emit('ui:changed', { reason: 'selection' });
    },

    clearSelection: function () {
      if (!ui.selectedNodeId && !ui.selectedEdgeId && !ui.editingNode) return;
      ui.selectedNodeId = null;
      ui.selectedEdgeId = null;
      ui.editingNode = false;
      emit('ui:changed', { reason: 'selection' });
    },

    setEditingNode: function (isEditing) {
      if (!ui.selectedNodeId) return;
      ui.editingNode = Boolean(isEditing);
      emit('ui:changed', { reason: 'editingNode' });
    },

    setHoveredNode: function (nodeId) {
      var next = nodeId || null;
      if (ui.hoveredNodeId === next) return;
      ui.hoveredNodeId = next;
      emit('ui:changed', { reason: 'hover' });
    },

    setConnectMode: function (active, sourceNodeId) {
      ui.connectMode = Boolean(active);
      ui.connectSourceId = ui.connectMode && sourceNodeId && getNode(sourceNodeId) ? sourceNodeId : null;
      emit('ui:changed', { reason: 'connectMode' });
    },

    setConnectSource: function (nodeId) {
      ui.connectSourceId = nodeId && getNode(nodeId) ? nodeId : null;
      emit('ui:changed', { reason: 'connectMode' });
    },

    /* --- Simulación de escenarios --- */
    startSimulation: function (scenarioId) {
      var sc = getScenario(scenarioId);
      if (!sc || !sc.steps.length) return false;
      ui.connectMode = false;
      ui.connectSourceId = null;
      ui.simulation = {
        active: true,
        scenarioId: sc.id,
        stepIndex: 0
      };
      emit('ui:changed', { reason: 'simulation' });
      return true;
    },

    setSimulationStep: function (index) {
      if (!ui.simulation.active) return;
      var sc = getScenario(ui.simulation.scenarioId);
      if (!sc || !sc.steps.length) return;
      ui.simulation.stepIndex = utils.clamp(index, 0, sc.steps.length - 1);
      emit('ui:changed', { reason: 'simulation' });
    },

    stepSimulation: function (delta) {
      if (!ui.simulation.active) return;
      this.setSimulationStep(ui.simulation.stepIndex + delta);
    },

    stopSimulation: function () {
      if (!ui.simulation.active) return;
      ui.simulation = {
        active: false,
        scenarioId: null,
        stepIndex: 0
      };
      emit('ui:changed', { reason: 'simulation' });
    },

    /* --- CRUD Nodos --- */
    addNode: function (partial) {
      var p = partial || {};
      var title = (typeof p.title === 'string' && p.title.trim()) ? p.title.trim() : 'Nuevo Rol';
      var existingIds = data.nodes.map(function (n) { return n.id; });
      var id = utils.generateUniqueId(utils.slugify(title), existingIds);

      var node = {
        id: id,
        title: title,
        phaseId: p.phaseId && getPhase(p.phaseId) ? p.phaseId : data.phases[0].id,
        x: Math.round(Number.isFinite(p.x) ? p.x : 520),
        y: Math.round(Number.isFinite(p.y) ? p.y : 260),
        minLevel: utils.clamp(Number(p.minLevel) || 1, 1, 4),
        absorbedBy: p.absorbedBy && typeof p.absorbedBy === 'object' ? utils.deepClone(p.absorbedBy) : {},
        summary: p.summary || 'Define en una línea el propósito central de este rol.',
        responsibilities: p.responsibilities || '',
        deliverables: p.deliverables || '',
        failureImpact: p.failureImpact || '',
        aiImpact: {
          level: VALID_AI_LEVELS.indexOf(p.aiLevel) !== -1 ? p.aiLevel : 'medio',
          changes: p.aiChanges || '',
          risks: p.aiRisks || ''
        }
      };

      data.nodes.push(node);
      ui.selectedNodeId = node.id;
      ui.selectedEdgeId = null;
      ui.editingNode = true;
      ui.inspectorCollapsed = false;
      persist();
      emit('data:changed', { type: 'node:add', nodeId: node.id });
      return node;
    },

    updateNode: function (nodeId, patch) {
      var node = getNode(nodeId);
      if (!node || !patch) return null;

      if (typeof patch.title === 'string' && patch.title.trim()) {
        node.title = patch.title.trim();
      }
      if (typeof patch.phaseId === 'string') {
        node.phaseId = getPhase(patch.phaseId).id;
      }
      if (Number.isFinite(Number(patch.minLevel))) {
        node.minLevel = utils.clamp(Math.round(Number(patch.minLevel)), 1, 4);
      }
      if (typeof patch.summary === 'string') node.summary = patch.summary.trim();
      if (typeof patch.responsibilities === 'string') node.responsibilities = patch.responsibilities.trim();
      if (typeof patch.deliverables === 'string') node.deliverables = patch.deliverables.trim();
      if (typeof patch.failureImpact === 'string') node.failureImpact = patch.failureImpact.trim();

      if (patch.absorbedBy && typeof patch.absorbedBy === 'object') {
        var cleanAbsorbed = {};
        for (var lvl = 1; lvl < node.minLevel; lvl++) {
          var targetId = patch.absorbedBy[String(lvl)];
          if (targetId && targetId !== node.id && getNode(targetId)) {
            cleanAbsorbed[String(lvl)] = targetId;
          }
        }
        node.absorbedBy = cleanAbsorbed;
      }

      if (patch.aiImpact && typeof patch.aiImpact === 'object') {
        if (VALID_AI_LEVELS.indexOf(patch.aiImpact.level) !== -1) {
          node.aiImpact.level = patch.aiImpact.level;
        }
        if (typeof patch.aiImpact.changes === 'string') {
          node.aiImpact.changes = patch.aiImpact.changes.trim();
        }
        if (typeof patch.aiImpact.risks === 'string') {
          node.aiImpact.risks = patch.aiImpact.risks.trim();
        }
      }

      persist();
      emit('data:changed', { type: 'node:update', nodeId: node.id });
      return node;
    },

    moveNode: function (nodeId, x, y, shouldPersist) {
      var node = getNode(nodeId);
      if (!node) return;
      node.x = Math.round(x);
      node.y = Math.round(y);
      emit('node:moved', { nodeId: node.id, x: node.x, y: node.y });
      if (shouldPersist) {
        persist();
      }
    },

    deleteNode: function (nodeId) {
      var idx = -1;
      for (var i = 0; i < data.nodes.length; i++) {
        if (data.nodes[i].id === nodeId) {
          idx = i;
          break;
        }
      }
      if (idx === -1) return false;

      data.nodes.splice(idx, 1);

      // Eliminar conexiones asociadas al nodo
      var removedEdgeIds = {};
      data.edges = data.edges.filter(function (e) {
        var keep = e.from !== nodeId && e.to !== nodeId;
        if (!keep) removedEdgeIds[e.id] = true;
        return keep;
      });

      // Limpiar referencias en absorbedBy de otros nodos
      data.nodes.forEach(function (n) {
        if (!n.absorbedBy) return;
        Object.keys(n.absorbedBy).forEach(function (k) {
          if (n.absorbedBy[k] === nodeId) {
            delete n.absorbedBy[k];
          }
        });
      });

      // Limpiar pasos de escenarios afectados
      data.scenarios.forEach(function (sc) {
        sc.steps = sc.steps
          .filter(function (step) { return step.nodeId !== nodeId; })
          .map(function (step) {
            if (step.edgeId && removedEdgeIds[step.edgeId]) {
              step.edgeId = null;
            }
            return step;
          });
      });
      data.scenarios = data.scenarios.filter(function (sc) { return sc.steps.length > 0; });

      if (ui.selectedNodeId === nodeId) {
        ui.selectedNodeId = null;
        ui.editingNode = false;
      }
      if (ui.selectedEdgeId && removedEdgeIds[ui.selectedEdgeId]) {
        ui.selectedEdgeId = null;
      }
      if (ui.connectSourceId === nodeId) {
        ui.connectSourceId = null;
      }
      if (ui.simulation.active) {
        var activeSc = getScenario(ui.simulation.scenarioId);
        if (!activeSc || !activeSc.steps.length) {
          ui.simulation = { active: false, scenarioId: null, stepIndex: 0 };
        } else {
          ui.simulation.stepIndex = utils.clamp(ui.simulation.stepIndex, 0, activeSc.steps.length - 1);
        }
      }

      persist();
      emit('data:changed', { type: 'node:delete', nodeId: nodeId });
      return true;
    },

    /* --- CRUD Conexiones (Edges) --- */
    addEdge: function (fromId, toId, label) {
      if (!fromId || !toId || fromId === toId) return null;
      if (!getNode(fromId) || !getNode(toId)) return null;

      var existingIds = data.edges.map(function (e) { return e.id; });
      var prefix = 'e-' + utils.slugify(fromId).slice(0, 10) + '-' + utils.slugify(toId).slice(0, 10);
      var edge = {
        id: utils.generateUniqueId(prefix, existingIds),
        from: fromId,
        to: toId,
        label: typeof label === 'string' ? label.trim() : ''
      };

      data.edges.push(edge);
      persist();
      emit('data:changed', { type: 'edge:add', edgeId: edge.id });
      return edge;
    },

    updateEdge: function (edgeId, patch) {
      var edge = getEdge(edgeId);
      if (!edge || !patch) return null;

      if (typeof patch.label === 'string') {
        edge.label = patch.label.trim();
      }
      if (patch.reverse) {
        var tmp = edge.from;
        edge.from = edge.to;
        edge.to = tmp;
      }

      persist();
      emit('data:changed', { type: 'edge:update', edgeId: edge.id });
      return edge;
    },

    deleteEdge: function (edgeId) {
      var before = data.edges.length;
      data.edges = data.edges.filter(function (e) { return e.id !== edgeId; });
      if (data.edges.length === before) return false;

      data.scenarios.forEach(function (sc) {
        sc.steps.forEach(function (step) {
          if (step.edgeId === edgeId) step.edgeId = null;
        });
      });

      if (ui.selectedEdgeId === edgeId) {
        ui.selectedEdgeId = null;
      }

      persist();
      emit('data:changed', { type: 'edge:delete', edgeId: edgeId });
      return true;
    },

    /* --- CRUD Escenarios --- */
    saveScenario: function (scenarioPayload) {
      if (!scenarioPayload || !scenarioPayload.name || !Array.isArray(scenarioPayload.steps) || !scenarioPayload.steps.length) {
        return { ok: false, error: 'El escenario requiere un nombre y al menos un paso válido.' };
      }

      var validSteps = scenarioPayload.steps
        .filter(function (st) { return st && getNode(st.nodeId); })
        .map(function (st, idx) {
          return {
            nodeId: st.nodeId,
            edgeId: (st.edgeId && getEdge(st.edgeId)) ? st.edgeId : null,
            title: (st.title && st.title.trim()) ? st.title.trim() : ('Paso ' + (idx + 1)),
            detail: typeof st.detail === 'string' ? st.detail.trim() : ''
          };
        });

      if (!validSteps.length) {
        return { ok: false, error: 'Ninguno de los pasos apunta a un rol válido.' };
      }

      var existing = scenarioPayload.id ? getScenario(scenarioPayload.id) : null;
      var saved;
      if (existing) {
        existing.name = scenarioPayload.name.trim();
        existing.description = (scenarioPayload.description || '').trim();
        existing.steps = validSteps;
        saved = existing;
      } else {
        var ids = data.scenarios.map(function (sc) { return sc.id; });
        saved = {
          id: utils.generateUniqueId('esc-' + utils.slugify(scenarioPayload.name), ids),
          name: scenarioPayload.name.trim(),
          description: (scenarioPayload.description || '').trim(),
          steps: validSteps
        };
        data.scenarios.push(saved);
      }

      if (ui.simulation.active && ui.simulation.scenarioId === saved.id) {
        ui.simulation.stepIndex = utils.clamp(ui.simulation.stepIndex, 0, saved.steps.length - 1);
      }

      persist();
      emit('data:changed', { type: 'scenario:save', scenarioId: saved.id });
      return { ok: true, scenario: saved };
    },

    deleteScenario: function (scenarioId) {
      var before = data.scenarios.length;
      data.scenarios = data.scenarios.filter(function (sc) { return sc.id !== scenarioId; });
      if (data.scenarios.length === before) return false;

      if (ui.simulation.active && ui.simulation.scenarioId === scenarioId) {
        ui.simulation = { active: false, scenarioId: null, stepIndex: 0 };
      }

      persist();
      emit('data:changed', { type: 'scenario:delete', scenarioId: scenarioId });
      return true;
    },

    /* --- Exportación, Importación y Restablecimiento --- */
    exportJsonString: function () {
      return JSON.stringify(data, null, 2);
    },

    importFromObject: function (rawObj) {
      var result = validateAndNormalizeData(rawObj);
      if (!result.ok) {
        return result;
      }

      data = result.data;
      ui.selectedNodeId = null;
      ui.selectedEdgeId = null;
      ui.editingNode = false;
      ui.connectMode = false;
      ui.connectSourceId = null;
      ui.simulation = { active: false, scenarioId: null, stepIndex: 0 };

      persist();
      emit('data:changed', { type: 'data:import' });
      return {
        ok: true,
        nodesCount: data.nodes.length,
        edgesCount: data.edges.length,
        scenariosCount: data.scenarios.length,
        droppedEdges: result.droppedEdges
      };
    },

    resetToDefault: function () {
      data = utils.deepClone(InfoMap.DEFAULT_DATA);
      ui.companyLevel = 4;
      ui.showAbsorbed = true;
      ui.aiMode = false;
      ui.selectedNodeId = null;
      ui.selectedEdgeId = null;
      ui.editingNode = false;
      ui.connectMode = false;
      ui.connectSourceId = null;
      ui.simulation = { active: false, scenarioId: null, stepIndex: 0 };

      persist();
      emit('data:changed', { type: 'data:reset' });
      emit('ui:changed', { reason: 'reset' });
    }
  };
})(window.InfoMap);
