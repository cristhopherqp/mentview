/* ==========================================================================
   InfoMap — Motor de Lienzo Interactivo (canvas.js)
   Pan/Zoom sobre único #world, drag & drop compensado, curvas Bézier SVG
   ========================================================================== */

window.InfoMap = window.InfoMap || {};

(function (InfoMap) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MIN_SCALE = 0.25;
  var MAX_SCALE = 2.0;
  var DEFAULT_NODE_W = 264;
  var DEFAULT_NODE_H = 112;
  var COL_WIDTH = 328;
  var COL_GAP = 132;
  var COL_START_X = 40;
  var COL_TOP_Y = 42;

  var viewportEl, worldEl, phaseColsEl, edgesGroupEl, tempEdgeGroupEl, nodesLayerEl, zoomReadoutEl;

  var transform = { x: 24, y: 24, scale: 0.78 };
  var nodeEls = {};
  var nodeSizes = {};
  var edgeEls = {};
  var callbacks = {
    onRequestConnect: null
  };

  // Estado de interacción de puntero
  var panState = null;
  var dragState = null;
  var pointerWorld = { x: 0, y: 0 };
  var animFrameId = null;

  /* ------------------------------------------------------------------------
     Helpers SVG y geometría
     ------------------------------------------------------------------------ */
  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, String(attrs[k]));
      });
    }
    return el;
  }

  function hexToSoftBg(hex, alpha) {
    var clean = (hex || '#4f46e5').replace('#', '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var r = parseInt(clean.slice(0, 2), 16) || 79;
    var g = parseInt(clean.slice(2, 4), 16) || 70;
    var b = parseInt(clean.slice(4, 6), 16) || 229;
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + (alpha || 0.045) + ')';
  }

  function screenToWorld(clientX, clientY) {
    var rect = viewportEl.getBoundingClientRect();
    return {
      x: (clientX - rect.left - transform.x) / transform.scale,
      y: (clientY - rect.top - transform.y) / transform.scale
    };
  }

  function applyTransform() {
    worldEl.style.transform =
      'translate(' + transform.x.toFixed(2) + 'px, ' + transform.y.toFixed(2) + 'px) scale(' + transform.scale.toFixed(4) + ')';

    // Sincronizar patrón de puntos de fondo con pan y zoom
    var gridSize = Math.max(8, 24 * transform.scale);
    viewportEl.style.backgroundSize = gridSize.toFixed(2) + 'px ' + gridSize.toFixed(2) + 'px';
    viewportEl.style.backgroundPosition = transform.x.toFixed(1) + 'px ' + transform.y.toFixed(1) + 'px';

    if (zoomReadoutEl) {
      zoomReadoutEl.textContent = Math.round(transform.scale * 100) + '%';
    }
  }

  function stopCameraAnimation() {
    if (animFrameId) {
      window.cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  }

  function animateTransformTo(targetX, targetY, targetScale, durationMs) {
    stopCameraAnimation();
    var startX = transform.x;
    var startY = transform.y;
    var startScale = transform.scale;
    var duration = durationMs || 240;
    var startTime = performance.now();

    function step(now) {
      var t = Math.min(1, (now - startTime) / duration);
      // easeOutCubic
      var ease = 1 - Math.pow(1 - t, 3);
      transform.x = startX + (targetX - startX) * ease;
      transform.y = startY + (targetY - startY) * ease;
      transform.scale = startScale + (targetScale - startScale) * ease;
      applyTransform();
      if (t < 1) {
        animFrameId = window.requestAnimationFrame(step);
      } else {
        animFrameId = null;
      }
    }

    animFrameId = window.requestAnimationFrame(step);
  }

  function zoomAtViewportPoint(nextScale, vx, vy) {
    stopCameraAnimation();
    var clamped = InfoMap.utils.clamp(nextScale, MIN_SCALE, MAX_SCALE);
    var wx = (vx - transform.x) / transform.scale;
    var wy = (vy - transform.y) / transform.scale;
    transform.scale = clamped;
    transform.x = vx - wx * clamped;
    transform.y = vy - wy * clamped;
    applyTransform();
  }

  /* ------------------------------------------------------------------------
     Cálculo de visibilidad y estados de simulación
     ------------------------------------------------------------------------ */
  function getSimulationSets() {
    var ui = InfoMap.state.getUI();
    var sim = ui.simulation;
    var result = {
      active: false,
      currentNodeId: null,
      currentEdgeId: null,
      visitedNodes: {},
      visitedEdges: {},
      nodeStepNumber: {}
    };

    if (!sim.active || !sim.scenarioId) return result;
    var sc = InfoMap.state.getScenario(sim.scenarioId);
    if (!sc || !sc.steps.length) return result;

    result.active = true;
    var currentStep = sc.steps[sim.stepIndex];
    if (currentStep) {
      result.currentNodeId = currentStep.nodeId;
      result.currentEdgeId = currentStep.edgeId || null;
    }

    for (var i = 0; i <= sim.stepIndex && i < sc.steps.length; i++) {
      var st = sc.steps[i];
      result.nodeStepNumber[st.nodeId] = i + 1;
      if (i < sim.stepIndex) {
        result.visitedNodes[st.nodeId] = true;
        if (st.edgeId) result.visitedEdges[st.edgeId] = true;
      }
    }
    return result;
  }

  function isNodeVisible(node, simSets) {
    var ui = InfoMap.state.getUI();
    if (InfoMap.state.isNodeActiveAtLevel(node, ui.companyLevel)) return true;
    if (ui.showAbsorbed) return true;
    // Durante simulación, mostrar siempre el nodo del paso actual o ya visitado
    if (simSets && simSets.active && (simSets.currentNodeId === node.id || simSets.visitedNodes[node.id])) {
      return true;
    }
    return false;
  }

  function getNeighborSets(focusNodeId) {
    var edges = InfoMap.state.getData().edges;
    var neighborNodes = {};
    var neighborEdges = {};
    if (!focusNodeId) return { nodes: neighborNodes, edges: neighborEdges };

    neighborNodes[focusNodeId] = true;
    for (var i = 0; i < edges.length; i++) {
      var e = edges[i];
      if (e.from === focusNodeId || e.to === focusNodeId) {
        neighborEdges[e.id] = true;
        neighborNodes[e.from] = true;
        neighborNodes[e.to] = true;
      }
    }
    return { nodes: neighborNodes, edges: neighborEdges };
  }

  /* ------------------------------------------------------------------------
     Renderizado de columnas de fase
     ------------------------------------------------------------------------ */
  function renderPhaseColumns() {
    var data = InfoMap.state.getData();
    var ui = InfoMap.state.getUI();
    var simSets = getSimulationSets();

    // Calcular altura necesaria para que todas las columnas envuelvan sus nodos
    var maxBottomY = 1280;
    data.nodes.forEach(function (n) {
      if (!isNodeVisible(n, simSets)) return;
      var h = (nodeSizes[n.id] && nodeSizes[n.id].h) ? nodeSizes[n.id].h : DEFAULT_NODE_H;
      if (n.y + h + 46 > maxBottomY) {
        maxBottomY = n.y + h + 46;
      }
    });
    var colHeight = Math.max(760, maxBottomY - COL_TOP_Y);

    phaseColsEl.innerHTML = '';
    data.phases.forEach(function (phase, idx) {
      var colX = COL_START_X + idx * (COL_WIDTH + COL_GAP);
      var phaseNodes = data.nodes.filter(function (n) { return n.phaseId === phase.id; });
      var activeCount = phaseNodes.filter(function (n) {
        return InfoMap.state.isNodeActiveAtLevel(n, ui.companyLevel);
      }).length;

      var countLabel = ui.companyLevel === 4
        ? (phaseNodes.length + ' roles')
        : (activeCount + '/' + phaseNodes.length + ' activos');

      var colEl = document.createElement('div');
      colEl.className = 'phase-column';
      colEl.style.left = colX + 'px';
      colEl.style.top = COL_TOP_Y + 'px';
      colEl.style.width = COL_WIDTH + 'px';
      colEl.style.height = colHeight + 'px';
      colEl.style.setProperty('--phase-color', phase.color);
      colEl.style.setProperty('--phase-bg', hexToSoftBg(phase.color, 0.045));

      colEl.innerHTML =
        '<div class="phase-column-header">' +
          '<span class="phase-column-title">' + InfoMap.utils.escapeHtml(phase.name) + '</span>' +
          '<span class="phase-column-count">' + InfoMap.utils.escapeHtml(countLabel) + '</span>' +
        '</div>';

      phaseColsEl.appendChild(colEl);
    });
  }

  /* ------------------------------------------------------------------------
     Renderizado de tarjetas de nodos HTML
     ------------------------------------------------------------------------ */
  function formatAiLevelLabel(level) {
    if (level === 'transformador') return 'IA: Transformador';
    if (level === 'alto') return 'IA: Alto';
    return 'IA: Medio';
  }

  function buildNodeHtml(node, isActive, absorbingNode, absorbedCount, simSets) {
    var ui = InfoMap.state.getUI();
    var esc = InfoMap.utils.escapeHtml;
    var badges = '';

    if (ui.aiMode && node.aiImpact) {
      var aiLvl = node.aiImpact.level || 'medio';
      badges += '<span class="node-ai-badge ai-' + esc(aiLvl) + '">✦ ' + esc(formatAiLevelLabel(aiLvl)) + '</span>';
    }

    if (!isActive) {
      var absName = absorbingNode ? absorbingNode.title : 'Sin asignar';
      badges += '<span class="node-absorbed-pill" title="Absorbido por: ' + esc(absName) + '">↳ Absorbido por: ' + esc(absName) + '</span>';
    } else if (absorbedCount > 0) {
      badges += '<span class="node-absorbing-pill" title="Asume funciones de ' + absorbedCount + ' rol(es) en este nivel">+' + absorbedCount + ' absorbido' + (absorbedCount > 1 ? 's' : '') + '</span>';
    }

    var simBadge = '';
    if (simSets.active) {
      if (simSets.currentNodeId === node.id) {
        simBadge = '<span class="node-sim-badge">Paso ' + simSets.nodeStepNumber[node.id] + '</span>';
      } else if (simSets.visitedNodes[node.id]) {
        simBadge = '<span class="node-sim-badge is-visited">Paso ' + simSets.nodeStepNumber[node.id] + '</span>';
      }
    }

    return (
      simBadge +
      '<div class="node-top-row">' +
        '<h3 class="node-title">' + esc(node.title) + '</h3>' +
        '<span class="node-level-tag" title="Nivel mínimo de empresa">N' + (node.minLevel || 1) + '</span>' +
      '</div>' +
      '<p class="node-summary">' + esc(node.summary || 'Sin resumen definido.') + '</p>' +
      '<div class="node-badges">' + badges + '</div>' +
      '<button type="button" class="node-quick-connect" data-connect-from="' + esc(node.id) + '" title="Conectar desde este rol">+</button>'
    );
  }

  function renderNodes() {
    var data = InfoMap.state.getData();
    var ui = InfoMap.state.getUI();
    var simSets = getSimulationSets();
    var focusNodeId = !simSets.active ? (ui.hoveredNodeId || ui.selectedNodeId) : null;
    var neighbors = getNeighborSets(focusNodeId);

    nodesLayerEl.innerHTML = '';
    nodeEls = {};

    data.nodes.forEach(function (node) {
      var visible = isNodeVisible(node, simSets);
      var phase = InfoMap.state.getPhase(node.phaseId);
      var isActive = InfoMap.state.isNodeActiveAtLevel(node, ui.companyLevel);
      var absorbingNode = !isActive ? InfoMap.state.getAbsorbingNode(node, ui.companyLevel) : null;
      var absorbedRoles = isActive ? InfoMap.state.getRolesAbsorbedBy(node.id, ui.companyLevel) : [];

      var card = document.createElement('article');
      card.className = 'node-card';
      card.dataset.nodeId = node.id;
      card.style.left = node.x + 'px';
      card.style.top = node.y + 'px';
      card.style.setProperty('--phase-color', phase.color);

      if (!visible) {
        card.classList.add('hidden');
      }
      if (!isActive) {
        card.classList.add('is-absorbed');
      }
      if (ui.selectedNodeId === node.id) {
        card.classList.add('is-selected');
      }
      if (ui.connectMode && ui.connectSourceId === node.id) {
        card.classList.add('is-connect-source');
      }

      if (simSets.active) {
        if (simSets.currentNodeId === node.id) {
          card.classList.add('is-sim-active');
        } else if (simSets.visitedNodes[node.id]) {
          card.classList.add('is-sim-visited');
        } else {
          card.classList.add('is-sim-dimmed');
        }
      } else if (focusNodeId) {
        if (node.id !== focusNodeId && neighbors.nodes[node.id]) {
          card.classList.add('is-neighbor');
        } else if (!neighbors.nodes[node.id]) {
          card.classList.add('is-soft-dimmed');
        }
      }

      card.innerHTML = buildNodeHtml(node, isActive, absorbingNode, absorbedRoles.length, simSets);
      attachNodeListeners(card, node.id);

      nodesLayerEl.appendChild(card);
      nodeEls[node.id] = card;
    });

    measureNodeSizes();
  }

  function measureNodeSizes() {
    Object.keys(nodeEls).forEach(function (id) {
      var el = nodeEls[id];
      if (!el.classList.contains('hidden')) {
        nodeSizes[id] = {
          w: el.offsetWidth || DEFAULT_NODE_W,
          h: el.offsetHeight || DEFAULT_NODE_H
        };
      }
    });
  }

  function updateNodeVisualClassesOnly() {
    var data = InfoMap.state.getData();
    var ui = InfoMap.state.getUI();
    var simSets = getSimulationSets();
    var focusNodeId = !simSets.active ? (ui.hoveredNodeId || ui.selectedNodeId) : null;
    var neighbors = getNeighborSets(focusNodeId);

    data.nodes.forEach(function (node) {
      var card = nodeEls[node.id];
      if (!card) return;
      card.classList.toggle('is-selected', ui.selectedNodeId === node.id);
      card.classList.toggle('is-connect-source', ui.connectMode && ui.connectSourceId === node.id);

      card.classList.remove('is-neighbor', 'is-soft-dimmed');
      if (!simSets.active && focusNodeId) {
        if (node.id !== focusNodeId && neighbors.nodes[node.id]) {
          card.classList.add('is-neighbor');
        } else if (!neighbors.nodes[node.id]) {
          card.classList.add('is-soft-dimmed');
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Cálculo y renderizado de curvas Bézier SVG
     ------------------------------------------------------------------------ */
  function getNodeRect(node) {
    var sz = nodeSizes[node.id] || { w: DEFAULT_NODE_W, h: DEFAULT_NODE_H };
    return {
      x: node.x,
      y: node.y,
      w: sz.w,
      h: sz.h,
      cx: node.x + sz.w / 2,
      cy: node.y + sz.h / 2,
      right: node.x + sz.w,
      bottom: node.y + sz.h
    };
  }

  function computeBoardExtents(visibleNodes) {
    var minX = COL_START_X;
    var maxX = COL_START_X + 4 * COL_WIDTH + 3 * COL_GAP;
    var minY = COL_TOP_Y;
    var maxY = 1280;

    visibleNodes.forEach(function (n) {
      var r = getNodeRect(n);
      if (r.x - 32 < minX) minX = r.x - 32;
      if (r.right + 32 > maxX) maxX = r.right + 32;
      if (r.y - 32 < minY) minY = r.y - 32;
      if (r.bottom + 32 > maxY) maxY = r.bottom + 32;
    });

    return { minX: minX, maxX: maxX, minY: minY, maxY: maxY };
  }

  function buildRoundedPolylinePath(pts, radius) {
    if (pts.length < 2) return '';
    var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    for (var i = 1; i < pts.length - 1; i++) {
      var prev = pts[i - 1];
      var curr = pts[i];
      var next = pts[i + 1];

      var v1x = curr.x - prev.x;
      var v1y = curr.y - prev.y;
      var len1 = Math.hypot(v1x, v1y) || 1;

      var v2x = next.x - curr.x;
      var v2y = next.y - curr.y;
      var len2 = Math.hypot(v2x, v2y) || 1;

      var r = Math.min(radius, len1 * 0.45, len2 * 0.45);
      var p1x = curr.x - (v1x / len1) * r;
      var p1y = curr.y - (v1y / len1) * r;
      var p2x = curr.x + (v2x / len2) * r;
      var p2y = curr.y + (v2y / len2) * r;

      d += ' L ' + p1x.toFixed(1) + ' ' + p1y.toFixed(1);
      d += ' Q ' + curr.x.toFixed(1) + ' ' + curr.y.toFixed(1) + ' ' + p2x.toFixed(1) + ' ' + p2y.toFixed(1);
    }
    var last = pts[pts.length - 1];
    d += ' L ' + last.x.toFixed(1) + ' ' + last.y.toFixed(1);
    return d;
  }

  function computeEdgeGeometry(edge, fromNode, toNode, meta, extents) {
    var a = getNodeRect(fromNode);
    var b = getNodeRect(toNode);
    var pairOffset = meta.pairOffset || 0;

    // 1) Ciclo de retorno largo (Fase 4 -> Fase 1 o salto >= 650px hacia atrás)
    if (a.cx - b.cx > 650) {
      var useTopChannel = b.cy < 380;
      var lane = meta.feedbackLane || 0;

      if (useTopChannel) {
        var rightChannelX = extents.maxX + 36 + lane * 26;
        var topChannelY = extents.minY - 26 - lane * 32;
        var startY = a.cy + (lane - 0.5) * 14;
        var targetX = b.cx + (lane - 0.5) * 38;
        var ptsTop = [
          { x: a.right, y: startY },
          { x: rightChannelX, y: startY },
          { x: rightChannelX, y: topChannelY },
          { x: targetX, y: topChannelY },
          { x: targetX, y: b.y - 3 }
        ];
        return {
          d: buildRoundedPolylinePath(ptsTop, 22),
          labelX: (targetX + rightChannelX) * 0.5 + (lane % 2 === 0 ? -120 : 120),
          labelY: topChannelY,
          isFeedback: true
        };
      } else {
        var rightOutX = extents.maxX + 36 + lane * 26;
        var bottomChannelY = extents.maxY + 36 + lane * 32;
        var leftChannelX = extents.minX - 36 - lane * 26;
        var startBottomY = a.cy + lane * 8;
        var targetLeftY = b.cy + (lane % 2 === 0 ? -12 : 12);
        var ptsBottom = [
          { x: a.right, y: startBottomY },
          { x: rightOutX, y: startBottomY },
          { x: rightOutX, y: bottomChannelY },
          { x: leftChannelX, y: bottomChannelY },
          { x: leftChannelX, y: targetLeftY },
          { x: b.x - 3, y: targetLeftY }
        ];
        var labelSpread = ((lane % 3) - 1) * 240;
        return {
          d: buildRoundedPolylinePath(ptsBottom, 22),
          labelX: (leftChannelX + rightOutX) * 0.5 + labelSpread,
          labelY: bottomChannelY,
          isFeedback: true
        };
      }
    }

    // 2) Flujo vertical dentro de la misma columna
    if (Math.abs(a.cx - b.cx) < 150) {
      var goingDown = b.cy >= a.cy;
      var sx = a.cx + pairOffset;
      var sy = goingDown ? a.bottom : a.y;
      var tx = b.cx + pairOffset;
      var ty = goingDown ? (b.y - 3) : (b.bottom + 3);
      var vertDist = Math.abs(ty - sy);

      // Si salta por encima de otro nodo de la misma columna, curvar hacia el lateral
      if (vertDist > 125) {
        var bowSide = (a.cx > 900 ? -1 : 1) * (88 + Math.abs(pairOffset));
        var startSideX = bowSide > 0 ? a.right : a.x;
        var endSideX = bowSide > 0 ? (b.right + 3) : (b.x - 3);
        var c1x = startSideX + bowSide;
        var c1y = a.cy;
        var c2x = endSideX + bowSide;
        var c2y = b.cy;
        return {
          d: 'M ' + startSideX.toFixed(1) + ' ' + a.cy.toFixed(1) +
             ' C ' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) +
             ', ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) +
             ', ' + endSideX.toFixed(1) + ' ' + b.cy.toFixed(1),
          labelX: 0.125 * startSideX + 0.375 * c1x + 0.375 * c2x + 0.125 * endSideX,
          labelY: 0.125 * a.cy + 0.375 * c1y + 0.375 * c2y + 0.125 * b.cy,
          isFeedback: false
        };
      }

      var dyCtrl = Math.max(30, vertDist * 0.45);
      var vc1y = goingDown ? sy + dyCtrl : sy - dyCtrl;
      var vc2y = goingDown ? ty - dyCtrl : ty + dyCtrl;
      return {
        d: 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) +
           ' C ' + sx.toFixed(1) + ' ' + vc1y.toFixed(1) +
           ', ' + tx.toFixed(1) + ' ' + vc2y.toFixed(1) +
           ', ' + tx.toFixed(1) + ' ' + ty.toFixed(1),
        labelX: (sx + tx) * 0.5,
        labelY: (sy + ty) * 0.5,
        isFeedback: false
      };
    }

    // 3) Flujo horizontal (izquierda -> derecha o retorno corto de 1 columna)
    var forward = b.cx >= a.cx;
    var x1 = forward ? a.right : a.x;
    var y1 = a.cy + pairOffset * 0.7;
    var x2 = forward ? (b.x - 3) : (b.right + 3);
    var y2 = b.cy + pairOffset * 0.7;

    var horizGap = Math.abs(x2 - x1);
    var ctrlDx = InfoMap.utils.clamp(horizGap * 0.46, 52, 195);
    var cx1 = forward ? x1 + ctrlDx : x1 - ctrlDx;
    var cx2 = forward ? x2 - ctrlDx : x2 + ctrlDx;

    // Si cruza más de una columna hacia adelante, dar una curvatura sutil para claridad
    var verticalArc = horizGap > 520 ? (y1 < 500 ? -46 : 46) : 0;
    var cy1 = y1 + verticalArc + pairOffset;
    var cy2 = y2 + verticalArc + pairOffset;

    var midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
    var midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;

    return {
      d: 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
         ' C ' + cx1.toFixed(1) + ' ' + cy1.toFixed(1) +
         ', ' + cx2.toFixed(1) + ' ' + cy2.toFixed(1) +
         ', ' + x2.toFixed(1) + ' ' + y2.toFixed(1),
      labelX: midX,
      labelY: midY,
      isFeedback: !forward
    };
  }

  function resolveEdgeMarker(flags) {
    if (flags.simActive) return 'url(#arrow-sim-active)';
    if (flags.simVisited) return 'url(#arrow-sim-visited)';
    if (flags.selected) return 'url(#arrow-selected)';
    if (flags.neighbor) return 'url(#arrow-hover)';
    if (flags.absorbed) return 'url(#arrow-absorbed)';
    if (flags.isFeedback) return 'url(#arrow-feedback)';
    return 'url(#arrow-default)';
  }

  function renderEdges() {
    var data = InfoMap.state.getData();
    var ui = InfoMap.state.getUI();
    var simSets = getSimulationSets();
    var focusNodeId = !simSets.active ? (ui.hoveredNodeId || ui.selectedNodeId) : null;
    var neighbors = getNeighborSets(focusNodeId);

    var visibleNodes = data.nodes.filter(function (n) { return isNodeVisible(n, simSets); });
    var visibleMap = {};
    visibleNodes.forEach(function (n) { visibleMap[n.id] = n; });
    var extents = computeBoardExtents(visibleNodes);

    // Calcular offsets para aristas paralelas y carriles para aristas de retorno
    var pairGroups = {};
    var topFeedbackLane = 0;
    var bottomFeedbackLane = 0;
    var edgeMeta = {};

    data.edges.forEach(function (e) {
      var fn = visibleMap[e.from];
      var tn = visibleMap[e.to];
      if (!fn || !tn) return;

      var key = e.from < e.to ? (e.from + '|' + e.to) : (e.to + '|' + e.from);
      if (!pairGroups[key]) pairGroups[key] = [];
      pairGroups[key].push(e.id);

      var fa = getNodeRect(fn);
      var tb = getNodeRect(tn);
      if (fa.cx - tb.cx > 650) {
        if (tb.cy < 380) {
          edgeMeta[e.id] = { feedbackLane: topFeedbackLane++ };
        } else {
          edgeMeta[e.id] = { feedbackLane: bottomFeedbackLane++ };
        }
      } else {
        edgeMeta[e.id] = { feedbackLane: 0 };
      }
    });

    Object.keys(pairGroups).forEach(function (key) {
      var list = pairGroups[key];
      if (list.length > 1) {
        list.forEach(function (edgeId, idx) {
          edgeMeta[edgeId].pairOffset = (idx - (list.length - 1) / 2) * 22;
        });
      }
    });

    edgesGroupEl.innerHTML = '';
    edgeEls = {};

    // Ordenar para que aristas destacadas o activas se dibujen al frente
    var orderedEdges = data.edges.slice().sort(function (a, b) {
      function priority(edge) {
        if (simSets.active && simSets.currentEdgeId === edge.id) return 5;
        if (ui.selectedEdgeId === edge.id) return 4;
        if (simSets.active && simSets.visitedEdges[edge.id]) return 3;
        if (neighbors.edges[edge.id]) return 2;
        return 1;
      }
      return priority(a) - priority(b);
    });

    orderedEdges.forEach(function (edge) {
      var fromNode = visibleMap[edge.from];
      var toNode = visibleMap[edge.to];
      if (!fromNode || !toNode) return;

      var geom = computeEdgeGeometry(edge, fromNode, toNode, edgeMeta[edge.id] || {}, extents);
      var fromActive = InfoMap.state.isNodeActiveAtLevel(fromNode, ui.companyLevel);
      var toActive = InfoMap.state.isNodeActiveAtLevel(toNode, ui.companyLevel);
      var isAbsorbedEdge = !fromActive || !toActive;

      var isSelected = ui.selectedEdgeId === edge.id;
      var isNeighbor = !simSets.active && Boolean(neighbors.edges[edge.id]);
      var isSimActive = simSets.active && simSets.currentEdgeId === edge.id;
      var isSimVisited = simSets.active && Boolean(simSets.visitedEdges[edge.id]);

      var g = createSvgEl('g', {
        'class': 'edge-group',
        'data-edge-id': edge.id
      });

      if (geom.isFeedback) g.classList.add('is-feedback');
      if (isAbsorbedEdge) g.classList.add('is-absorbed');
      if (isSelected) g.classList.add('is-selected');
      if (isNeighbor) g.classList.add('is-neighbor');

      if (simSets.active) {
        if (isSimActive) g.classList.add('is-sim-active');
        else if (isSimVisited) g.classList.add('is-sim-visited');
        else g.classList.add('is-dimmed');
      } else if (focusNodeId && !isNeighbor && !isSelected) {
        g.classList.add('is-soft-dimmed');
      }

      var markerUrl = resolveEdgeMarker({
        simActive: isSimActive,
        simVisited: isSimVisited,
        selected: isSelected,
        neighbor: isNeighbor,
        absorbed: isAbsorbedEdge,
        isFeedback: geom.isFeedback
      });

      var hitPath = createSvgEl('path', { 'class': 'edge-hit', d: geom.d });
      var mainPath = createSvgEl('path', {
        'class': 'edge-path',
        d: geom.d,
        'marker-end': markerUrl
      });

      g.appendChild(hitPath);
      g.appendChild(mainPath);

      if (isSimActive) {
        var flowPath = createSvgEl('path', { 'class': 'edge-sim-flow', d: geom.d });
        g.appendChild(flowPath);
      }

      if (edge.label) {
        var labelText = edge.label.length > 28 ? (edge.label.slice(0, 26) + '…') : edge.label;
        var pillW = Math.max(46, labelText.length * 6.0 + 16);
        var pillH = 20;

        var labelG = createSvgEl('g', {
          'class': 'edge-label-group',
          transform: 'translate(' + geom.labelX.toFixed(1) + ', ' + geom.labelY.toFixed(1) + ')'
        });
        var rect = createSvgEl('rect', {
          'class': 'edge-label-bg',
          x: (-pillW / 2).toFixed(1),
          y: (-pillH / 2).toFixed(1),
          width: pillW.toFixed(1),
          height: pillH
        });
        var txt = createSvgEl('text', {
          'class': 'edge-label-text',
          x: 0,
          y: 0.5
        });
        txt.textContent = labelText;

        labelG.appendChild(rect);
        labelG.appendChild(txt);
        labelG.addEventListener('click', function (ev) {
          ev.stopPropagation();
          InfoMap.state.selectEdge(edge.id);
        });
        g.appendChild(labelG);
      }

      hitPath.addEventListener('click', function (ev) {
        ev.stopPropagation();
        InfoMap.state.selectEdge(edge.id);
      });

      edgesGroupEl.appendChild(g);
      edgeEls[edge.id] = g;
    });
  }

  /* ------------------------------------------------------------------------
     Línea guía temporal en Modo Conectar
     ------------------------------------------------------------------------ */
  function renderTempConnectLine() {
    var ui = InfoMap.state.getUI();
    tempEdgeGroupEl.innerHTML = '';
    if (!ui.connectMode || !ui.connectSourceId) return;

    var src = InfoMap.state.getNode(ui.connectSourceId);
    if (!src) return;
    var r = getNodeRect(src);

    var forward = pointerWorld.x >= r.cx;
    var x1 = forward ? r.right : r.x;
    var y1 = r.cy;
    var x2 = pointerWorld.x;
    var y2 = pointerWorld.y;
    var dx = Math.max(45, Math.abs(x2 - x1) * 0.45);
    var cx1 = forward ? x1 + dx : x1 - dx;
    var cx2 = forward ? x2 - dx : x2 + dx;

    var path = createSvgEl('path', {
      'class': 'temp-edge-path',
      d: 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
         ' C ' + cx1.toFixed(1) + ' ' + y1.toFixed(1) +
         ', ' + cx2.toFixed(1) + ' ' + y2.toFixed(1) +
         ', ' + x2.toFixed(1) + ' ' + y2.toFixed(1),
      'marker-end': 'url(#arrow-temp)'
    });
    tempEdgeGroupEl.appendChild(path);
  }

  /* ------------------------------------------------------------------------
     Eventos de nodo (drag compensado por zoom, selección, conectar, hover)
     ------------------------------------------------------------------------ */
  function attachNodeListeners(card, nodeId) {
    card.addEventListener('mouseenter', function () {
      if (!dragState && !panState) {
        InfoMap.state.setHoveredNode(nodeId);
      }
    });

    card.addEventListener('mouseleave', function () {
      if (InfoMap.state.getUI().hoveredNodeId === nodeId) {
        InfoMap.state.setHoveredNode(null);
      }
    });

    card.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;

      // Clic en botón rápido "+" del nodo para iniciar conexión
      var quickBtn = e.target.closest('.node-quick-connect');
      if (quickBtn) {
        e.stopPropagation();
        e.preventDefault();
        InfoMap.state.setConnectMode(true, nodeId);
        pointerWorld = screenToWorld(e.clientX, e.clientY);
        renderTempConnectLine();
        return;
      }

      e.stopPropagation();

      // Si estamos en Modo Conectar, no arrastramos; resolvemos origen/destino al clic
      var ui = InfoMap.state.getUI();
      if (ui.connectMode) {
        if (!ui.connectSourceId) {
          InfoMap.state.setConnectSource(nodeId);
          pointerWorld = screenToWorld(e.clientX, e.clientY);
          renderTempConnectLine();
        } else if (ui.connectSourceId === nodeId) {
          InfoMap.state.setConnectSource(null);
          renderTempConnectLine();
        } else {
          var srcId = ui.connectSourceId;
          InfoMap.state.setConnectMode(false, null);
          renderTempConnectLine();
          if (typeof callbacks.onRequestConnect === 'function') {
            callbacks.onRequestConnect(srcId, nodeId);
          }
        }
        return;
      }

      var node = InfoMap.state.getNode(nodeId);
      if (!node) return;

      dragState = {
        nodeId: nodeId,
        card: card,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: node.x,
        origY: node.y,
        moved: false
      };
    });
  }

  function handleWindowMouseMove(e) {
    var ui = InfoMap.state.getUI();

    if (ui.connectMode && ui.connectSourceId) {
      pointerWorld = screenToWorld(e.clientX, e.clientY);
      renderTempConnectLine();
    }

    if (dragState) {
      var rawDx = e.clientX - dragState.startClientX;
      var rawDy = e.clientY - dragState.startClientY;
      if (!dragState.moved && Math.hypot(rawDx, rawDy) > 4) {
        dragState.moved = true;
        dragState.card.classList.add('is-dragging');
      }
      if (dragState.moved) {
        // Compensar exactamente por el factor de zoom actual
        var nextX = dragState.origX + rawDx / transform.scale;
        var nextY = dragState.origY + rawDy / transform.scale;
        InfoMap.state.moveNode(dragState.nodeId, nextX, nextY, false);
      }
      return;
    }

    if (panState) {
      var dx = e.clientX - panState.startClientX;
      var dy = e.clientY - panState.startClientY;
      if (!panState.moved && Math.hypot(dx, dy) > 3) {
        panState.moved = true;
      }
      transform.x = panState.origTx + dx;
      transform.y = panState.origTy + dy;
      applyTransform();
    }
  }

  function handleWindowMouseUp() {
    if (dragState) {
      var ds = dragState;
      dragState = null;
      ds.card.classList.remove('is-dragging');

      if (ds.moved) {
        var node = InfoMap.state.getNode(ds.nodeId);
        if (node) {
          InfoMap.state.moveNode(ds.nodeId, node.x, node.y, true);
          renderPhaseColumns();
        }
      } else {
        InfoMap.state.selectNode(ds.nodeId);
      }
      return;
    }

    if (panState) {
      var wasMoved = panState.moved;
      panState = null;
      viewportEl.classList.remove('is-panning');
      if (!wasMoved) {
        var ui = InfoMap.state.getUI();
        if (ui.connectMode) {
          InfoMap.state.setConnectMode(false, null);
          renderTempConnectLine();
        } else {
          InfoMap.state.clearSelection();
        }
      }
    }
  }

  function handleViewportMouseDown(e) {
    if (e.button !== 0) return;
    // Ignorar clics sobre controles flotantes o tarjetas de escenario
    if (e.target.closest('.canvas-controls, .scenario-card, .connect-banner, .floating-inspector-btn')) {
      return;
    }
    stopCameraAnimation();
    panState = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origTx: transform.x,
      origTy: transform.y,
      moved: false
    };
    viewportEl.classList.add('is-panning');
  }

  function handleViewportWheel(e) {
    if (e.target.closest('.scenario-card')) return;
    e.preventDefault();
    var rect = viewportEl.getBoundingClientRect();
    var vx = e.clientX - rect.left;
    var vy = e.clientY - rect.top;
    var factor = e.deltaY < 0 ? 1.11 : 0.9;
    zoomAtViewportPoint(transform.scale * factor, vx, vy);
  }

  /* ------------------------------------------------------------------------
     Sincronización con el estado
     ------------------------------------------------------------------------ */
  function renderFull() {
    var ui = InfoMap.state.getUI();
    viewportEl.classList.toggle('is-connect-mode', ui.connectMode);
    viewportEl.classList.toggle('hide-edge-labels', !ui.showEdgeLabels);

    renderNodes();
    renderPhaseColumns();
    renderEdges();
    renderTempConnectLine();
  }

  function onNodeMoved(payload) {
    var card = nodeEls[payload.nodeId];
    if (card) {
      card.style.left = payload.x + 'px';
      card.style.top = payload.y + 'px';
    }
    renderEdges();
  }

  function onUIChanged(payload) {
    var reason = payload && payload.reason;
    var ui = InfoMap.state.getUI();
    viewportEl.classList.toggle('is-connect-mode', ui.connectMode);
    viewportEl.classList.toggle('hide-edge-labels', !ui.showEdgeLabels);

    if (reason === 'hover') {
      updateNodeVisualClassesOnly();
      renderEdges();
      return;
    }

    if (reason === 'edgeLabels') {
      return;
    }

    if (reason === 'connectMode') {
      updateNodeVisualClassesOnly();
      renderTempConnectLine();
      return;
    }

    if (reason === 'inspectorCollapsed') {
      return;
    }

    renderFull();

    // En simulación, enfocar suavemente el nodo del paso actual
    if (reason === 'simulation' && ui.simulation.active) {
      var sc = InfoMap.state.getScenario(ui.simulation.scenarioId);
      if (sc && sc.steps[ui.simulation.stepIndex]) {
        focusNode(sc.steps[ui.simulation.stepIndex].nodeId, { avoidBottomCard: true });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Navegación programática (Zoom, Centrar, Enfocar nodo)
     ------------------------------------------------------------------------ */
  function fitToView(animate) {
    var data = InfoMap.state.getData();
    var simSets = getSimulationSets();
    var visibleNodes = data.nodes.filter(function (n) { return isNodeVisible(n, simSets); });

    if (!visibleNodes.length) {
      transform = { x: 40, y: 40, scale: 0.85 };
      applyTransform();
      return;
    }

    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    visibleNodes.forEach(function (n) {
      var r = getNodeRect(n);
      if (r.x < minX) minX = r.x;
      if (r.y < minY) minY = r.y;
      if (r.right > maxX) maxX = r.right;
      if (r.bottom > maxY) maxY = r.bottom;
    });

    // Incluir cabeceras de columnas y canales externos de retorno con holgura clara
    minX -= 105;
    minY -= 128;
    maxX += 105;
    maxY += 145;

    var rect = viewportEl.getBoundingClientRect();
    var pad = 28;
    var availW = Math.max(200, rect.width - pad * 2);
    var availH = Math.max(200, rect.height - pad * 2);

    var contentW = Math.max(100, maxX - minX);
    var contentH = Math.max(100, maxY - minY);
    var targetScale = InfoMap.utils.clamp(Math.min(availW / contentW, availH / contentH), 0.35, 1.05);

    var targetX = (rect.width - contentW * targetScale) / 2 - minX * targetScale;
    var targetY = (rect.height - contentH * targetScale) / 2 - minY * targetScale;

    if (animate) {
      animateTransformTo(targetX, targetY, targetScale, 260);
    } else {
      stopCameraAnimation();
      transform.x = targetX;
      transform.y = targetY;
      transform.scale = targetScale;
      applyTransform();
    }
  }

  function focusNode(nodeId, options) {
    var node = InfoMap.state.getNode(nodeId);
    if (!node) return;
    var opts = options || {};
    var r = getNodeRect(node);
    var rect = viewportEl.getBoundingClientRect();

    var targetScale = opts.minScale ? Math.max(transform.scale, opts.minScale) : Math.max(transform.scale, 0.72);
    targetScale = InfoMap.utils.clamp(targetScale, MIN_SCALE, 1.15);

    // Dejar margen inferior extra si la tarjeta flotante de escenario está visible
    var verticalBias = opts.avoidBottomCard ? 0.38 : 0.48;
    var targetX = rect.width * 0.5 - r.cx * targetScale;
    var targetY = rect.height * verticalBias - r.cy * targetScale;

    animateTransformTo(targetX, targetY, targetScale, 260);
  }

  function getVisibleCenter() {
    var rect = viewportEl.getBoundingClientRect();
    var cx = (rect.width / 2 - transform.x) / transform.scale;
    var cy = (rect.height / 2 - transform.y) / transform.scale;

    // Determinar la fase más cercana al centro visible
    var phases = InfoMap.state.getData().phases;
    var closestIdx = 0;
    var bestDist = Infinity;
    for (var i = 0; i < phases.length; i++) {
      var colCenter = COL_START_X + i * (COL_WIDTH + COL_GAP) + COL_WIDTH / 2;
      var dist = Math.abs(cx - colCenter);
      if (dist < bestDist) {
        bestDist = dist;
        closestIdx = i;
      }
    }

    var targetX = Math.round(cx - DEFAULT_NODE_W / 2);
    var targetY = Math.round(cy - DEFAULT_NODE_H / 2);

    // Evitar solapar exactamente con un nodo ya existente en ese punto
    var nodes = InfoMap.state.getData().nodes;
    for (var attempt = 0; attempt < 8; attempt++) {
      var collides = nodes.some(function (n) {
        return Math.abs(n.x - targetX) < 180 && Math.abs(n.y - targetY) < 95;
      });
      if (!collides) break;
      targetX += 38;
      targetY += 42;
    }

    return {
      x: targetX,
      y: targetY,
      phaseId: phases[closestIdx] ? phases[closestIdx].id : phases[0].id
    };
  }

  /* ------------------------------------------------------------------------
     API pública de canvas
     ------------------------------------------------------------------------ */
  InfoMap.canvas = {
    init: function (opts) {
      callbacks = opts || {};
      viewportEl = document.getElementById('viewport');
      worldEl = document.getElementById('world');
      phaseColsEl = document.getElementById('phase-columns');
      edgesGroupEl = document.getElementById('edges-group');
      tempEdgeGroupEl = document.getElementById('temp-edge-group');
      nodesLayerEl = document.getElementById('nodes-layer');
      zoomReadoutEl = document.getElementById('zoom-level');

      viewportEl.addEventListener('mousedown', handleViewportMouseDown);
      viewportEl.addEventListener('wheel', handleViewportWheel, { passive: false });
      window.addEventListener('mousemove', handleWindowMouseMove);
      window.addEventListener('mouseup', handleWindowMouseUp);

      InfoMap.state.subscribe('data:changed', renderFull);
      InfoMap.state.subscribe('node:moved', onNodeMoved);
      InfoMap.state.subscribe('ui:changed', onUIChanged);

      renderFull();
      fitToView(false);
    },

    zoomIn: function () {
      var rect = viewportEl.getBoundingClientRect();
      zoomAtViewportPoint(transform.scale * 1.18, rect.width / 2, rect.height / 2);
    },

    zoomOut: function () {
      var rect = viewportEl.getBoundingClientRect();
      zoomAtViewportPoint(transform.scale * 0.84, rect.width / 2, rect.height / 2);
    },

    fitToView: fitToView,
    focusNode: focusNode,
    getVisibleCenter: getVisibleCenter,
    render: renderFull
  };
})(window.InfoMap);
