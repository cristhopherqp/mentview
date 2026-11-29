/* ==========================================================================
   InfoMap — Interfaz Inspector/Editor, Modales y Simulador (ui.js)
   ========================================================================== */

window.InfoMap = window.InfoMap || {};

(function (InfoMap) {
  'use strict';

  var els = {};
  var saveFlashTimer = null;
  var activeModalClose = null;

  /* ------------------------------------------------------------------------
     Notificaciones Toast
     ------------------------------------------------------------------------ */
  function showToast(message, type) {
    if (!els.toastContainer) return;
    var toast = document.createElement('div');
    toast.className = 'toast toast-' + (type || 'info');
    toast.textContent = message;
    els.toastContainer.appendChild(toast);

    window.setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-4px)';
      toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      window.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 3100);
  }

  /* ------------------------------------------------------------------------
     Modal genérico reutilizable
     ------------------------------------------------------------------------ */
  function closeModal() {
    if (!els.modalBackdrop) return;
    els.modalBackdrop.classList.add('hidden');
    els.modalContent.innerHTML = '';
    els.modalFooter.innerHTML = '';
    activeModalClose = null;
  }

  function openModal(opts) {
    els.modalTitle.textContent = opts.title || 'Información';
    els.modalContent.innerHTML = '';
    els.modalFooter.innerHTML = '';

    if (typeof opts.content === 'string') {
      els.modalContent.innerHTML = opts.content;
    } else if (opts.content instanceof HTMLElement) {
      els.modalContent.appendChild(opts.content);
    }

    (opts.buttons || []).forEach(function (btnDef) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + (btnDef.className || 'btn-secondary');
      b.textContent = btnDef.label;
      b.addEventListener('click', function () {
        if (typeof btnDef.onClick === 'function') {
          var keepOpen = btnDef.onClick();
          if (keepOpen === false) return;
        }
        closeModal();
      });
      els.modalFooter.appendChild(b);
    });

    activeModalClose = opts.onClose || null;
    els.modalBackdrop.classList.remove('hidden');

    if (opts.focusSelector) {
      var target = els.modalContent.querySelector(opts.focusSelector);
      if (target) {
        window.setTimeout(function () { target.focus(); }, 20);
      }
    }
  }

  function openConfirmModal(opts) {
    var esc = InfoMap.utils.escapeHtml;
    var bodyHtml = '<p style="margin:0;color:var(--text-secondary);line-height:1.55;">' + esc(opts.message) + '</p>';
    openModal({
      title: opts.title || 'Confirmar acción',
      content: bodyHtml,
      buttons: [
        { label: 'Cancelar', className: 'btn-secondary' },
        {
          label: opts.confirmLabel || 'Confirmar',
          className: opts.danger ? 'btn-danger' : 'btn-primary',
          onClick: function () {
            if (typeof opts.onConfirm === 'function') opts.onConfirm();
          }
        }
      ]
    });
  }

  function openConnectModal(fromId, toId) {
    var fromNode = InfoMap.state.getNode(fromId);
    var toNode = InfoMap.state.getNode(toId);
    if (!fromNode || !toNode) return;

    var esc = InfoMap.utils.escapeHtml;
    var wrap = document.createElement('div');
    wrap.className = 'form-stack';
    wrap.innerHTML =
      '<div class="inspector-summary">' +
        '<strong>' + esc(fromNode.title) + '</strong> → <strong>' + esc(toNode.title) + '</strong>' +
      '</div>' +
      '<div class="form-field">' +
        '<label for="modal-edge-label">Etiqueta de flujo (qué dato, artefacto o señal fluye)</label>' +
        '<input id="modal-edge-label" type="text" class="input-text" maxlength="60" placeholder="Ej. API / Datos limpios, Requisitos, Tablero KPI...">' +
      '</div>' +
      '<div class="form-field">' +
        '<label>Sugerencias rápidas</label>' +
        '<div class="quick-label-chips">' +
          '<button type="button" class="quick-chip" data-chip="API / Datos limpios">API / Datos limpios</button>' +
          '<button type="button" class="quick-chip" data-chip="Requisitos y reglas">Requisitos y reglas</button>' +
          '<button type="button" class="quick-chip" data-chip="Eventos / CDC">Eventos / CDC</button>' +
          '<button type="button" class="quick-chip" data-chip="Tableros KPI">Tableros KPI</button>' +
          '<button type="button" class="quick-chip" data-chip="Políticas y controles">Políticas y controles</button>' +
        '</div>' +
      '</div>';

    var input = wrap.querySelector('#modal-edge-label');
    wrap.querySelectorAll('.quick-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        input.value = chip.dataset.chip;
        input.focus();
      });
    });

    function commitEdge() {
      var label = input.value.trim() || 'Flujo de información';
      var edge = InfoMap.state.addEdge(fromId, toId, label);
      if (edge) {
        InfoMap.state.selectEdge(edge.id);
        showToast('Conexión creada: ' + label, 'success');
      }
      return true;
    }

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitEdge();
        closeModal();
      }
    });

    openModal({
      title: 'Nueva conexión entre roles',
      content: wrap,
      focusSelector: '#modal-edge-label',
      buttons: [
        { label: 'Cancelar', className: 'btn-secondary' },
        {
          label: 'Crear conexión',
          className: 'btn-primary',
          onClick: commitEdge
        }
      ]
    });
  }

  /* ------------------------------------------------------------------------
     Modal constructor / editor de Escenarios
     ------------------------------------------------------------------------ */
  function openScenarioModal(existingScenarioId) {
    var existing = existingScenarioId ? InfoMap.state.getScenario(existingScenarioId) : null;
    var data = InfoMap.state.getData();
    var esc = InfoMap.utils.escapeHtml;

    var draftSteps = existing
      ? InfoMap.utils.deepClone(existing.steps)
      : [{
          nodeId: data.nodes[0] ? data.nodes[0].id : '',
          edgeId: null,
          title: 'Inicio del flujo',
          detail: ''
        }];

    var wrap = document.createElement('div');
    wrap.className = 'form-stack';
    wrap.innerHTML =
      '<div class="form-field">' +
        '<label for="sc-name">Nombre del escenario</label>' +
        '<input id="sc-name" type="text" class="input-text" placeholder="Ej. Atención de incidente de seguridad de datos" value="' + esc(existing ? existing.name : '') + '">' +
      '</div>' +
      '<div class="form-field">' +
        '<label for="sc-desc">Contexto breve</label>' +
        '<input id="sc-desc" type="text" class="input-text" placeholder="Descripción de 1 línea sobre el recorrido" value="' + esc(existing ? existing.description : '') + '">' +
      '</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;">' +
        '<strong style="font-size:12.5px;">Pasos del escenario (<span id="sc-steps-count">' + draftSteps.length + '</span>)</strong>' +
        '<button type="button" id="btn-sc-add-step" class="btn btn-xs btn-secondary">+ Agregar paso</button>' +
      '</div>' +
      '<div id="sc-steps-container" class="form-stack"></div>';

    var stepsContainer = wrap.querySelector('#sc-steps-container');
    var countEl = wrap.querySelector('#sc-steps-count');

    function syncDraftFromDom() {
      var cards = stepsContainer.querySelectorAll('.step-builder-card');
      cards.forEach(function (card, idx) {
        if (!draftSteps[idx]) return;
        draftSteps[idx].nodeId = card.querySelector('.sc-step-node').value;
        var edgeVal = card.querySelector('.sc-step-edge').value;
        draftSteps[idx].edgeId = edgeVal || null;
        draftSteps[idx].title = card.querySelector('.sc-step-title').value;
        draftSteps[idx].detail = card.querySelector('.sc-step-detail').value;
      });
    }

    function buildEdgeOptionsHtml(stepNodeId, prevNodeId, selectedEdgeId) {
      var html = '<option value="">— Sin flecha resaltada —</option>';
      var directEdges = [];
      var relatedEdges = [];
      var otherEdges = [];

      data.edges.forEach(function (e) {
        if (prevNodeId && e.from === prevNodeId && e.to === stepNodeId) {
          directEdges.push(e);
        } else if (e.to === stepNodeId || e.from === stepNodeId) {
          relatedEdges.push(e);
        } else {
          otherEdges.push(e);
        }
      });

      function renderGroup(label, list) {
        if (!list.length) return '';
        var out = '<optgroup label="' + esc(label) + '">';
        list.forEach(function (e) {
          var fn = InfoMap.state.getNode(e.from);
          var tn = InfoMap.state.getNode(e.to);
          var text = (fn ? fn.title : e.from) + ' → ' + (tn ? tn.title : e.to) + (e.label ? (' (' + e.label + ')') : '');
          out += '<option value="' + esc(e.id) + '"' + (e.id === selectedEdgeId ? ' selected' : '') + '>' + esc(text) + '</option>';
        });
        out += '</optgroup>';
        return out;
      }

      html += renderGroup('Conexión directa desde paso anterior', directEdges);
      html += renderGroup('Otras conexiones de este rol', relatedEdges);
      html += renderGroup('Todas las conexiones', otherEdges);
      return html;
    }

    function renderStepList() {
      countEl.textContent = String(draftSteps.length);
      stepsContainer.innerHTML = '';

      draftSteps.forEach(function (step, idx) {
        var prevNodeId = idx > 0 ? draftSteps[idx - 1].nodeId : null;
        var nodeOpts = data.nodes.map(function (n) {
          return '<option value="' + esc(n.id) + '"' + (n.id === step.nodeId ? ' selected' : '') + '>' + esc(n.title) + '</option>';
        }).join('');

        var card = document.createElement('div');
        card.className = 'step-builder-card';
        card.innerHTML =
          '<div class="step-builder-header">' +
            '<span>Paso ' + (idx + 1) + '</span>' +
            '<div style="display:flex;gap:4px;">' +
              '<button type="button" class="btn btn-xs btn-ghost sc-move-up" title="Subir"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
              '<button type="button" class="btn btn-xs btn-ghost sc-move-down" title="Bajar"' + (idx === draftSteps.length - 1 ? ' disabled' : '') + '>↓</button>' +
              '<button type="button" class="btn btn-xs btn-danger-subtle sc-remove-step"' + (draftSteps.length <= 1 ? ' disabled' : '') + '>Quitar</button>' +
            '</div>' +
          '</div>' +
          '<div class="form-row-2">' +
            '<div class="form-field">' +
              '<label>Rol activo</label>' +
              '<select class="input-select sc-step-node">' + nodeOpts + '</select>' +
            '</div>' +
            '<div class="form-field">' +
              '<label>Flecha que se activa (opcional)</label>' +
              '<select class="input-select sc-step-edge">' + buildEdgeOptionsHtml(step.nodeId, prevNodeId, step.edgeId) + '</select>' +
            '</div>' +
          '</div>' +
          '<div class="form-field">' +
            '<label>Título del paso</label>' +
            '<input type="text" class="input-text sc-step-title" value="' + esc(step.title) + '" placeholder="Qué ocurre en este paso">' +
          '</div>' +
          '<div class="form-field">' +
            '<label>Explicación concreta del dato o sistema</label>' +
            '<textarea class="input-textarea sc-step-detail" style="min-height:54px;" placeholder="Describe qué transformación, control o decisión sucede aquí">' + esc(step.detail) + '</textarea>' +
          '</div>';

        card.querySelector('.sc-step-node').addEventListener('change', function () {
          syncDraftFromDom();
          // Auto-sugerir flecha si existe conexión directa desde el paso anterior
          if (idx > 0) {
            var pId = draftSteps[idx - 1].nodeId;
            var curId = draftSteps[idx].nodeId;
            var direct = data.edges.find(function (e) { return e.from === pId && e.to === curId; });
            draftSteps[idx].edgeId = direct ? direct.id : null;
          }
          renderStepList();
        });

        card.querySelector('.sc-move-up').addEventListener('click', function () {
          syncDraftFromDom();
          var tmp = draftSteps[idx - 1];
          draftSteps[idx - 1] = draftSteps[idx];
          draftSteps[idx] = tmp;
          renderStepList();
        });

        card.querySelector('.sc-move-down').addEventListener('click', function () {
          syncDraftFromDom();
          var tmp = draftSteps[idx + 1];
          draftSteps[idx + 1] = draftSteps[idx];
          draftSteps[idx] = tmp;
          renderStepList();
        });

        card.querySelector('.sc-remove-step').addEventListener('click', function () {
          syncDraftFromDom();
          draftSteps.splice(idx, 1);
          renderStepList();
        });

        stepsContainer.appendChild(card);
      });
    }

    wrap.querySelector('#btn-sc-add-step').addEventListener('click', function () {
      syncDraftFromDom();
      var lastStep = draftSteps[draftSteps.length - 1];
      var suggestedNodeId = data.nodes[0] ? data.nodes[0].id : '';
      var suggestedEdgeId = null;

      if (lastStep) {
        var outgoing = data.edges.find(function (e) { return e.from === lastStep.nodeId; });
        if (outgoing) {
          suggestedNodeId = outgoing.to;
          suggestedEdgeId = outgoing.id;
        }
      }

      draftSteps.push({
        nodeId: suggestedNodeId,
        edgeId: suggestedEdgeId,
        title: 'Paso ' + (draftSteps.length + 1),
        detail: ''
      });
      renderStepList();
      stepsContainer.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    renderStepList();

    var buttons = [];
    if (existing) {
      buttons.push({
        label: 'Eliminar escenario',
        className: 'btn-danger-subtle',
        onClick: function () {
          InfoMap.state.deleteScenario(existing.id);
          showToast('Escenario eliminado', 'info');
        }
      });
    }
    buttons.push({ label: 'Cancelar', className: 'btn-secondary' });
    buttons.push({
      label: existing ? 'Guardar cambios' : 'Crear y ejecutar',
      className: 'btn-primary',
      onClick: function () {
        syncDraftFromDom();
        var nameVal = wrap.querySelector('#sc-name').value.trim();
        var descVal = wrap.querySelector('#sc-desc').value.trim();
        if (!nameVal) {
          showToast('Ingresa un nombre para el escenario.', 'error');
          wrap.querySelector('#sc-name').focus();
          return false;
        }
        var res = InfoMap.state.saveScenario({
          id: existing ? existing.id : null,
          name: nameVal,
          description: descVal,
          steps: draftSteps
        });
        if (!res.ok) {
          showToast(res.error, 'error');
          return false;
        }
        InfoMap.state.startSimulation(res.scenario.id);
        showToast(existing ? 'Escenario actualizado' : 'Escenario creado e iniciado', 'success');
        return true;
      }
    });

    openModal({
      title: existing ? 'Editar escenario' : 'Nuevo escenario personalizado',
      content: wrap,
      focusSelector: '#sc-name',
      buttons: buttons
    });
  }

  /* ------------------------------------------------------------------------
     Renderizado del Topbar y estado de guardado
     ------------------------------------------------------------------------ */
  function renderTopbar() {
    var data = InfoMap.state.getData();
    var ui = InfoMap.state.getUI();
    var esc = InfoMap.utils.escapeHtml;

    // Selector de nivel de empresa
    var levelHtml = data.companyLevels.map(function (lvl) {
      return '<option value="' + lvl.level + '"' + (lvl.level === ui.companyLevel ? ' selected' : '') + '>' + esc(lvl.name) + '</option>';
    }).join('');
    if (els.selectLevel.innerHTML !== levelHtml) {
      els.selectLevel.innerHTML = levelHtml;
    }
    els.selectLevel.value = String(ui.companyLevel);

    els.toggleShowAbsorbed.checked = ui.showAbsorbed;

    var stats = InfoMap.state.getLevelStats(ui.companyLevel);
    els.statsPill.textContent = stats.absorbedCount > 0
      ? (stats.activeCount + ' activos · ' + stats.absorbedCount + ' absorbidos')
      : (stats.activeCount + ' activos');

    els.btnAiMode.classList.toggle('is-active', ui.aiMode);
    els.btnAiMode.setAttribute('aria-pressed', String(ui.aiMode));

    els.btnConnectMode.classList.toggle('is-active', ui.connectMode);
    els.btnConnectMode.setAttribute('aria-pressed', String(ui.connectMode));

    els.btnEdgeLabels.classList.toggle('is-active', ui.showEdgeLabels);
    els.btnEdgeLabels.setAttribute('aria-pressed', String(ui.showEdgeLabels));

    // Banner flotante de Modo Conectar
    if (ui.connectMode) {
      els.connectBanner.classList.remove('hidden');
      if (ui.connectSourceId) {
        var src = InfoMap.state.getNode(ui.connectSourceId);
        els.connectBannerText.textContent =
          'Origen: "' + (src ? src.title : '') + '". Ahora haz clic en el nodo destino.';
      } else {
        els.connectBannerText.textContent = 'Modo Conectar: haz clic en el nodo origen.';
      }
    } else {
      els.connectBanner.classList.add('hidden');
    }
  }

  function renderStorageStatus(payload) {
    if (!els.saveIndicator) return;
    var labelEl = els.saveIndicator.querySelector('.save-label');
    els.saveIndicator.classList.remove('is-saving', 'is-warning');

    if (payload.status === 'saving') {
      els.saveIndicator.classList.add('is-saving');
      labelEl.textContent = 'Guardando...';
      return;
    }

    if (payload.status === 'memory-only') {
      els.saveIndicator.classList.add('is-warning');
      labelEl.textContent = 'Solo en memoria';
      return;
    }

    els.saveIndicator.classList.add('is-saving');
    labelEl.textContent = 'Guardado localmente';
    if (saveFlashTimer) window.clearTimeout(saveFlashTimer);
    saveFlashTimer = window.setTimeout(function () {
      els.saveIndicator.classList.remove('is-saving');
    }, 650);
  }

  /* ------------------------------------------------------------------------
     Buscador rápido de roles
     ------------------------------------------------------------------------ */
  function renderSearchDropdown(query) {
    var q = (query || '').trim().toLowerCase();
    if (!q) {
      els.searchResults.classList.add('hidden');
      els.searchResults.innerHTML = '';
      return;
    }

    var data = InfoMap.state.getData();
    var matches = data.nodes.filter(function (n) {
      var phase = InfoMap.state.getPhase(n.phaseId);
      return (
        n.title.toLowerCase().indexOf(q) !== -1 ||
        (n.summary || '').toLowerCase().indexOf(q) !== -1 ||
        (phase && phase.name.toLowerCase().indexOf(q) !== -1)
      );
    }).slice(0, 10);

    var rect = els.searchInput.getBoundingClientRect();
    els.searchResults.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 280)) + 'px';

    if (!matches.length) {
      els.searchResults.innerHTML = '<div style="padding:10px;font-size:12px;color:var(--text-muted);">Sin coincidencias</div>';
      els.searchResults.classList.remove('hidden');
      return;
    }

    var esc = InfoMap.utils.escapeHtml;
    els.searchResults.innerHTML = matches.map(function (n) {
      var phase = InfoMap.state.getPhase(n.phaseId);
      return (
        '<button type="button" class="search-result-item" data-jump-node="' + esc(n.id) + '">' +
          '<span class="search-result-title">' +
            '<span class="search-result-dot" style="background:' + esc(phase.color) + '"></span>' +
            esc(n.title) +
          '</span>' +
          '<span class="search-result-meta">' + esc(phase.name) + ' · Nivel ' + n.minLevel + '</span>' +
        '</button>'
      );
    }).join('');

    els.searchResults.querySelectorAll('[data-jump-node]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.jumpNode;
        var node = InfoMap.state.getNode(id);
        if (node && !InfoMap.state.isNodeActiveAtLevel(node) && !InfoMap.state.getUI().showAbsorbed) {
          InfoMap.state.setShowAbsorbed(true);
        }
        InfoMap.state.selectNode(id);
        InfoMap.canvas.focusNode(id, { minScale: 0.85 });
        els.searchInput.value = '';
        els.searchResults.classList.add('hidden');
      });
    });

    els.searchResults.classList.remove('hidden');
  }

  /* ------------------------------------------------------------------------
     Renderizado del Panel Lateral (Inspector / Editor)
     ------------------------------------------------------------------------ */
  function renderInspector() {
    var ui = InfoMap.state.getUI();
    els.inspectorPanel.classList.toggle('is-collapsed', ui.inspectorCollapsed);
    els.btnOpenInspector.classList.toggle('hidden', !ui.inspectorCollapsed);

    if (ui.selectedNodeId) {
      var node = InfoMap.state.getNode(ui.selectedNodeId);
      if (node) {
        if (ui.editingNode) {
          renderNodeEditForm(node);
        } else {
          renderNodeReadView(node);
        }
        return;
      }
    }

    if (ui.selectedEdgeId) {
      var edge = InfoMap.state.getEdge(ui.selectedEdgeId);
      if (edge) {
        renderEdgeInspector(edge);
        return;
      }
    }

    renderOverviewInspector();
  }

  function renderOverviewInspector() {
    var data = InfoMap.state.getData();
    var ui = InfoMap.state.getUI();
    var stats = InfoMap.state.getLevelStats(ui.companyLevel);
    var esc = InfoMap.utils.escapeHtml;

    els.inspectorBadge.textContent = 'Vista General';
    els.inspectorBadge.style.background = '#e2e8f0';
    els.inspectorBadge.style.color = '#334155';
    els.inspectorTitle.textContent = 'Gestión de Información Empresarial';

    var phaseRows = data.phases.map(function (p) {
      var all = data.nodes.filter(function (n) { return n.phaseId === p.id; });
      var act = all.filter(function (n) { return InfoMap.state.isNodeActiveAtLevel(n, ui.companyLevel); });
      return (
        '<div class="phase-legend-item">' +
          '<span class="phase-legend-left">' +
            '<span class="phase-dot" style="background:' + esc(p.color) + '"></span>' +
            '<span>' + esc(p.name) + '</span>' +
          '</span>' +
          '<span style="font-size:11.5px;color:var(--text-muted);font-weight:600;">' + act.length + '/' + all.length + '</span>' +
        '</div>'
      );
    }).join('');

    els.inspectorBody.innerHTML =
      '<div class="overview-grid">' +
        '<div class="overview-stat">' +
          '<div class="overview-stat-val">' + stats.activeCount + '<span style="font-size:13px;color:var(--text-muted);font-weight:500;">/' + stats.total + '</span></div>' +
          '<div class="overview-stat-label">Roles activos (Nivel ' + ui.companyLevel + ')</div>' +
        '</div>' +
        '<div class="overview-stat">' +
          '<div class="overview-stat-val">' + data.edges.length + '</div>' +
          '<div class="overview-stat-label">Conexiones de flujo</div>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="form-section-title" style="border-top:none;padding-top:0;margin-bottom:8px;">Fases del ciclo de información</div>' +
        '<div class="phase-legend-list">' + phaseRows + '</div>' +
      '</div>' +
      '<details class="accordion" open>' +
        '<summary>Cómo interactuar con el mapa</summary>' +
        '<div class="accordion-content">' +
          '<ul class="overview-tips">' +
            '<li><strong>Haz clic en cualquier rol</strong> para inspeccionar responsabilidades, entregables, impacto de omisión e impacto de IA.</li>' +
            '<li><strong>Arrastra tarjetas</strong> libremente para reorganizar el mapa; las flechas se recalculan al instante.</li>' +
            '<li><strong>Cambia el Nivel de Madurez (1 a 4)</strong> para descubrir qué roles absorben las funciones faltantes en empresas más pequeñas.</li>' +
            '<li><strong>Activa "Impacto IA"</strong> para visualizar insignias de transformación y resaltar riesgos de IA por rol.</li>' +
            '<li><strong>Ejecuta un escenario</strong> en la barra inferior para recorrer paso a paso un flujo real de datos.</li>' +
          '</ul>' +
        '</div>' +
      '</details>';
  }

  function renderNodeReadView(node) {
    var ui = InfoMap.state.getUI();
    var phase = InfoMap.state.getPhase(node.phaseId);
    var isActive = InfoMap.state.isNodeActiveAtLevel(node, ui.companyLevel);
    var absorber = !isActive ? InfoMap.state.getAbsorbingNode(node, ui.companyLevel) : null;
    var absorbedByThis = isActive ? InfoMap.state.getRolesAbsorbedBy(node.id, ui.companyLevel) : [];
    var conns = InfoMap.state.getNodeConnections(node.id);
    var totalConns = conns.incoming.length + conns.outgoing.length;
    var esc = InfoMap.utils.escapeHtml;

    els.inspectorBadge.textContent = phase.name;
    els.inspectorBadge.style.background = phase.color + '1a';
    els.inspectorBadge.style.color = phase.color;
    els.inspectorTitle.textContent = node.title;

    var aiLevel = (node.aiImpact && node.aiImpact.level) ? node.aiImpact.level : 'medio';
    var aiLabelMap = { transformador: 'Transformador', alto: 'Alto', medio: 'Medio' };

    var absorbedBannerHtml = '';
    if (!isActive) {
      var lvlObj = InfoMap.state.getData().companyLevels.find(function (l) { return l.level === ui.companyLevel; });
      var lvlName = lvlObj ? lvlObj.name : ('Nivel ' + ui.companyLevel);
      absorbedBannerHtml =
        '<div class="absorbed-banner">' +
          '<div>En <strong>' + esc(lvlName) + '</strong> este rol suele ser absorbido por otro perfil existente:</div>' +
          (absorber
            ? '<div><button type="button" class="chip-link" data-jump-node="' + esc(absorber.id) + '">↳ Ir a: ' + esc(absorber.title) + '</button></div>'
            : '<div><em>Sin rol absorbente asignado. Puedes definirlo en Editar.</em></div>') +
        '</div>';
    }

    var absorbedListAccordion = '';
    if (isActive && absorbedByThis.length > 0) {
      var absorbedChips = absorbedByThis.map(function (r) {
        return '<button type="button" class="chip-link" data-jump-node="' + esc(r.id) + '">' + esc(r.title) + ' (N' + r.minLevel + ')</button>';
      }).join(' ');
      absorbedListAccordion =
        '<details class="accordion" open>' +
          '<summary>Funciones absorbidas en Nivel ' + ui.companyLevel + ' (' + absorbedByThis.length + ')</summary>' +
          '<div class="accordion-content">' +
            '<p style="margin:0 0 8px;">En este tamaño de empresa, <strong>' + esc(node.title) + '</strong> asume también las responsabilidades de:</p>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + absorbedChips + '</div>' +
          '</div>' +
        '</details>';
    }

    function renderConnItems(list, isOutgoing) {
      return list.map(function (e) {
        var otherId = isOutgoing ? e.to : e.from;
        var other = InfoMap.state.getNode(otherId);
        var arrow = isOutgoing ? '→ ' : '← ';
        return (
          '<div class="conn-item">' +
            '<div class="conn-item-main">' +
              '<button type="button" class="conn-dir" data-jump-node="' + esc(otherId) + '">' + arrow + esc(other ? other.title : otherId) + '</button>' +
              '<span class="conn-label">' + esc(e.label || 'Sin etiqueta') + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-danger-subtle" data-del-edge="' + esc(e.id) + '" title="Eliminar conexión">×</button>' +
          '</div>'
        );
      }).join('');
    }

    var connContent = totalConns > 0
      ? '<div class="conn-list">' +
          renderConnItems(conns.outgoing, true) +
          renderConnItems(conns.incoming, false) +
        '</div>'
      : '<span style="color:var(--text-muted);">Este rol aún no tiene conexiones.</span>';

    els.inspectorBody.innerHTML =
      '<div class="inspector-meta-row">' +
        '<span class="meta-pill">Nivel mínimo: N' + node.minLevel + '</span>' +
        '<span class="node-ai-badge ai-' + esc(aiLevel) + '">✦ IA: ' + esc(aiLabelMap[aiLevel] || aiLevel) + '</span>' +
      '</div>' +
      absorbedBannerHtml +
      '<p class="inspector-summary">' + esc(node.summary || 'Sin resumen.') + '</p>' +
      '<div class="inspector-actions">' +
        '<button type="button" id="btn-inspector-edit" class="btn btn-xs btn-primary">Editar rol</button>' +
        '<button type="button" id="btn-inspector-connect" class="btn btn-xs btn-secondary">Conectar desde aquí</button>' +
        '<button type="button" id="btn-inspector-focus" class="btn btn-xs btn-ghost">Centrar</button>' +
      '</div>' +
      '<details class="accordion" open>' +
        '<summary>Responsabilidades del día a día</summary>' +
        '<div class="accordion-content">' + esc(node.responsibilities || 'No especificadas.') + '</div>' +
      '</details>' +
      '<details class="accordion">' +
        '<summary>Entregables y receptores</summary>' +
        '<div class="accordion-content">' + esc(node.deliverables || 'No especificados.') + '</div>' +
      '</details>' +
      '<details class="accordion accordion-danger">' +
        '<summary>Consecuencia si este rol se omite</summary>' +
        '<div class="accordion-content">' + esc(node.failureImpact || 'No especificada.') + '</div>' +
      '</details>' +
      '<details class="accordion accordion-ai' + (ui.aiMode ? ' is-ai-highlighted' : '') + '"' + (ui.aiMode ? ' open' : '') + '>' +
        '<summary>✦ Impacto de la IA (' + esc(aiLabelMap[aiLevel] || aiLevel) + ')</summary>' +
        '<div class="accordion-content">' +
          '<div class="ai-subsection">' +
            '<span class="ai-sublabel">Cómo cambia este rol con la IA</span>' +
            '<div>' + esc((node.aiImpact && node.aiImpact.changes) || 'No especificado.') + '</div>' +
          '</div>' +
          '<div class="ai-subsection">' +
            '<span class="ai-sublabel">Nuevos riesgos a controlar</span>' +
            '<div>' + esc((node.aiImpact && node.aiImpact.risks) || 'No especificados.') + '</div>' +
          '</div>' +
        '</div>' +
      '</details>' +
      absorbedListAccordion +
      '<details class="accordion">' +
        '<summary>Conexiones (' + totalConns + ')</summary>' +
        '<div class="accordion-content">' + connContent + '</div>' +
      '</details>';

    els.inspectorBody.querySelector('#btn-inspector-edit').addEventListener('click', function () {
      InfoMap.state.setEditingNode(true);
    });

    els.inspectorBody.querySelector('#btn-inspector-connect').addEventListener('click', function () {
      InfoMap.state.setConnectMode(true, node.id);
      showToast('Haz clic en el rol destino para completar la conexión.', 'info');
    });

    els.inspectorBody.querySelector('#btn-inspector-focus').addEventListener('click', function () {
      InfoMap.canvas.focusNode(node.id, { minScale: 0.9 });
    });

    els.inspectorBody.querySelectorAll('[data-jump-node]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.dataset.jumpNode;
        InfoMap.state.selectNode(targetId);
        InfoMap.canvas.focusNode(targetId, { minScale: 0.85 });
      });
    });

    els.inspectorBody.querySelectorAll('[data-del-edge]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        InfoMap.state.deleteEdge(btn.dataset.delEdge);
        showToast('Conexión eliminada', 'info');
      });
    });
  }

  function renderNodeEditForm(node) {
    var data = InfoMap.state.getData();
    var esc = InfoMap.utils.escapeHtml;

    els.inspectorBadge.textContent = 'Modo Edición';
    els.inspectorBadge.style.background = '#dbeafe';
    els.inspectorBadge.style.color = '#1d4ed8';
    els.inspectorTitle.textContent = node.title;

    var phaseOpts = data.phases.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === node.phaseId ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join('');

    var levelOpts = [1, 2, 3, 4].map(function (lvl) {
      return '<option value="' + lvl + '"' + (lvl === node.minLevel ? ' selected' : '') + '>Nivel ' + lvl + '</option>';
    }).join('');

    var aiLvl = (node.aiImpact && node.aiImpact.level) || 'medio';

    els.inspectorBody.innerHTML =
      '<form id="node-edit-form" class="form-stack">' +
        '<div class="form-field">' +
          '<label for="ed-title">Nombre del rol</label>' +
          '<input id="ed-title" name="title" type="text" class="input-text" required value="' + esc(node.title) + '">' +
        '</div>' +
        '<div class="form-row-2">' +
          '<div class="form-field">' +
            '<label for="ed-phase">Fase</label>' +
            '<select id="ed-phase" name="phaseId" class="input-select">' + phaseOpts + '</select>' +
          '</div>' +
          '<div class="form-field">' +
            '<label for="ed-min-level">Nivel mínimo</label>' +
            '<select id="ed-min-level" name="minLevel" class="input-select">' + levelOpts + '</select>' +
          '</div>' +
        '</div>' +
        '<div class="form-field">' +
          '<label for="ed-summary">Resumen de 1 línea (visible en tarjeta)</label>' +
          '<input id="ed-summary" name="summary" type="text" class="input-text" value="' + esc(node.summary) + '">' +
        '</div>' +
        '<div class="form-field">' +
          '<label for="ed-resp">Responsabilidades del día a día</label>' +
          '<textarea id="ed-resp" name="responsibilities" class="input-textarea">' + esc(node.responsibilities) + '</textarea>' +
        '</div>' +
        '<div class="form-field">' +
          '<label for="ed-deliv">Entregables y receptores</label>' +
          '<textarea id="ed-deliv" name="deliverables" class="input-textarea">' + esc(node.deliverables) + '</textarea>' +
        '</div>' +
        '<div class="form-field">' +
          '<label for="ed-fail">Impacto si este rol se omite</label>' +
          '<textarea id="ed-fail" name="failureImpact" class="input-textarea">' + esc(node.failureImpact) + '</textarea>' +
        '</div>' +
        '<div class="form-section-title">Impacto de la IA</div>' +
        '<div class="form-field">' +
          '<label for="ed-ai-level">Nivel de transformación IA</label>' +
          '<select id="ed-ai-level" name="aiLevel" class="input-select">' +
            '<option value="medio"' + (aiLvl === 'medio' ? ' selected' : '') + '>Medio</option>' +
            '<option value="alto"' + (aiLvl === 'alto' ? ' selected' : '') + '>Alto</option>' +
            '<option value="transformador"' + (aiLvl === 'transformador' ? ' selected' : '') + '>Transformador</option>' +
          '</select>' +
        '</div>' +
        '<div class="form-field">' +
          '<label for="ed-ai-changes">Cómo cambia con la IA</label>' +
          '<textarea id="ed-ai-changes" name="aiChanges" class="input-textarea">' + esc((node.aiImpact && node.aiImpact.changes) || '') + '</textarea>' +
        '</div>' +
        '<div class="form-field">' +
          '<label for="ed-ai-risks">Nuevos riesgos que debe controlar</label>' +
          '<textarea id="ed-ai-risks" name="aiRisks" class="input-textarea">' + esc((node.aiImpact && node.aiImpact.risks) || '') + '</textarea>' +
        '</div>' +
        '<div id="ed-absorbed-wrapper"></div>' +
        '<div class="form-footer-actions">' +
          '<button type="button" id="btn-delete-node" class="btn btn-xs btn-danger-subtle">Borrar rol</button>' +
          '<div class="form-footer-right">' +
            '<button type="button" id="btn-cancel-edit" class="btn btn-xs btn-secondary">Cancelar</button>' +
            '<button type="submit" class="btn btn-xs btn-primary">Guardar</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = els.inspectorBody.querySelector('#node-edit-form');
    var minLevelSelect = form.querySelector('#ed-min-level');
    var absorbedWrapper = form.querySelector('#ed-absorbed-wrapper');
    var absorbedDraft = InfoMap.utils.deepClone(node.absorbedBy || {});

    function renderAbsorbedSelectors(minLvl) {
      if (minLvl <= 1) {
        absorbedWrapper.innerHTML = '';
        return;
      }
      var html = '<div class="form-section-title">Absorción en empresas más pequeñas</div><div class="form-stack" style="margin-top:8px;">';
      for (var lvl = 1; lvl < minLvl; lvl++) {
        var candidates = data.nodes.filter(function (cand) {
          return cand.id !== node.id && (cand.minLevel || 1) <= lvl;
        });
        var currentVal = absorbedDraft[String(lvl)] || '';
        var opts = '<option value="">— Sin asignar —</option>' + candidates.map(function (c) {
          return '<option value="' + esc(c.id) + '"' + (c.id === currentVal ? ' selected' : '') + '>' + esc(c.title) + ' (N' + c.minLevel + ')</option>';
        }).join('');

        html +=
          '<div class="form-field">' +
            '<label for="ed-abs-' + lvl + '">En Nivel ' + lvl + ', absorbido por:</label>' +
            '<select id="ed-abs-' + lvl + '" data-abs-level="' + lvl + '" class="input-select">' + opts + '</select>' +
          '</div>';
      }
      html += '</div>';
      absorbedWrapper.innerHTML = html;

      absorbedWrapper.querySelectorAll('[data-abs-level]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          absorbedDraft[sel.dataset.absLevel] = sel.value;
        });
      });
    }

    renderAbsorbedSelectors(node.minLevel);
    minLevelSelect.addEventListener('change', function () {
      renderAbsorbedSelectors(Number(minLevelSelect.value));
    });

    form.querySelector('#btn-cancel-edit').addEventListener('click', function () {
      InfoMap.state.setEditingNode(false);
    });

    form.querySelector('#btn-delete-node').addEventListener('click', function () {
      var conns = InfoMap.state.getNodeConnections(node.id);
      var edgeCount = conns.incoming.length + conns.outgoing.length;
      openConfirmModal({
        title: 'Eliminar rol',
        message: '¿Seguro que deseas eliminar "' + node.title + '"? También se eliminarán ' + edgeCount + ' conexión(es) asociada(s) a este nodo.',
        confirmLabel: 'Eliminar rol',
        danger: true,
        onConfirm: function () {
          InfoMap.state.deleteNode(node.id);
          showToast('Rol "' + node.title + '" eliminado', 'info');
        }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var titleVal = String(fd.get('title') || '').trim();
      if (!titleVal) {
        showToast('El nombre del rol es obligatorio.', 'error');
        return;
      }

      var newMinLevel = Number(fd.get('minLevel')) || 1;
      var absMap = {};
      for (var lvl = 1; lvl < newMinLevel; lvl++) {
        var sel = absorbedWrapper.querySelector('[data-abs-level="' + lvl + '"]');
        if (sel && sel.value) {
          absMap[String(lvl)] = sel.value;
        }
      }

      InfoMap.state.updateNode(node.id, {
        title: titleVal,
        phaseId: String(fd.get('phaseId')),
        minLevel: newMinLevel,
        summary: String(fd.get('summary') || ''),
        responsibilities: String(fd.get('responsibilities') || ''),
        deliverables: String(fd.get('deliverables') || ''),
        failureImpact: String(fd.get('failureImpact') || ''),
        absorbedBy: absMap,
        aiImpact: {
          level: String(fd.get('aiLevel') || 'medio'),
          changes: String(fd.get('aiChanges') || ''),
          risks: String(fd.get('aiRisks') || '')
        }
      });

      InfoMap.state.setEditingNode(false);
      showToast('Cambios guardados en "' + titleVal + '"', 'success');
    });
  }

  function renderEdgeInspector(edge) {
    var fromNode = InfoMap.state.getNode(edge.from);
    var toNode = InfoMap.state.getNode(edge.to);
    var esc = InfoMap.utils.escapeHtml;

    els.inspectorBadge.textContent = 'Conexión';
    els.inspectorBadge.style.background = '#eff6ff';
    els.inspectorBadge.style.color = '#1d4ed8';
    els.inspectorTitle.textContent = edge.label || 'Flujo sin etiqueta';

    els.inspectorBody.innerHTML =
      '<div class="inspector-summary" style="display:flex;flex-direction:column;gap:8px;">' +
        '<div><span style="font-size:11px;color:var(--text-muted);display:block;">Origen</span>' +
        '<button type="button" class="chip-link" data-jump-node="' + esc(edge.from) + '">' + esc(fromNode ? fromNode.title : edge.from) + '</button></div>' +
        '<div><span style="font-size:11px;color:var(--text-muted);display:block;">Destino</span>' +
        '<button type="button" class="chip-link" data-jump-node="' + esc(edge.to) + '">' + esc(toNode ? toNode.title : edge.to) + '</button></div>' +
      '</div>' +
      '<form id="edge-edit-form" class="form-stack">' +
        '<div class="form-field">' +
          '<label for="edge-label-input">Etiqueta del flujo</label>' +
          '<input id="edge-label-input" type="text" class="input-text" maxlength="60" value="' + esc(edge.label || '') + '">' +
        '</div>' +
        '<div class="inspector-actions">' +
          '<button type="submit" class="btn btn-xs btn-primary">Guardar etiqueta</button>' +
          '<button type="button" id="btn-edge-reverse" class="btn btn-xs btn-secondary">Invertir sentido</button>' +
        '</div>' +
      '</form>' +
      '<div class="form-footer-actions" style="margin-top:auto;">' +
        '<button type="button" id="btn-edge-delete" class="btn btn-xs btn-danger">Eliminar conexión</button>' +
      '</div>';

    els.inspectorBody.querySelectorAll('[data-jump-node]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.jumpNode;
        InfoMap.state.selectNode(id);
        InfoMap.canvas.focusNode(id, { minScale: 0.85 });
      });
    });

    els.inspectorBody.querySelector('#edge-edit-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var val = els.inspectorBody.querySelector('#edge-label-input').value.trim();
      InfoMap.state.updateEdge(edge.id, { label: val });
      showToast('Etiqueta actualizada', 'success');
    });

    els.inspectorBody.querySelector('#btn-edge-reverse').addEventListener('click', function () {
      InfoMap.state.updateEdge(edge.id, { reverse: true });
      showToast('Dirección de la flecha invertida', 'info');
    });

    els.inspectorBody.querySelector('#btn-edge-delete').addEventListener('click', function () {
      InfoMap.state.deleteEdge(edge.id);
      showToast('Conexión eliminada', 'info');
    });
  }

  /* ------------------------------------------------------------------------
     Renderizado del Simulador de Escenarios (barra inferior + tarjeta flotante)
     ------------------------------------------------------------------------ */
  function renderScenarioBarAndCard() {
    var data = InfoMap.state.getData();
    var ui = InfoMap.state.getUI();
    var sim = ui.simulation;
    var esc = InfoMap.utils.escapeHtml;

    // Poblar selector de escenarios
    var opts = '<option value="">— Seleccionar escenario —</option>' +
      data.scenarios.map(function (sc) {
        return '<option value="' + esc(sc.id) + '"' + (sim.active && sim.scenarioId === sc.id ? ' selected' : '') + '>' + esc(sc.name) + '</option>';
      }).join('');
    els.selectScenario.innerHTML = opts;
    els.selectScenario.value = sim.active && sim.scenarioId ? sim.scenarioId : '';

    var activeScenario = sim.active ? InfoMap.state.getScenario(sim.scenarioId) : null;
    els.scenarioBar.classList.toggle('is-simulating', Boolean(activeScenario));
    els.btnSimExit.classList.toggle('hidden', !activeScenario);
    els.btnEditScenario.classList.toggle('hidden', !activeScenario);

    if (!activeScenario || !activeScenario.steps.length) {
      els.btnSimPrev.disabled = true;
      els.btnSimNext.disabled = true;
      els.scenarioStepCounter.textContent = 'Selecciona un escenario para recorrerlo paso a paso';
      els.scenarioCard.classList.add('hidden');
      els.scenarioCard.innerHTML = '';
      return;
    }

    var idx = sim.stepIndex;
    var total = activeScenario.steps.length;
    var step = activeScenario.steps[idx];
    var node = InfoMap.state.getNode(step.nodeId);
    var edge = step.edgeId ? InfoMap.state.getEdge(step.edgeId) : null;

    els.btnSimPrev.disabled = idx <= 0;
    els.btnSimNext.disabled = idx >= total - 1;
    els.scenarioStepCounter.textContent = 'Paso ' + (idx + 1) + ' de ' + total;

    var dotsHtml = activeScenario.steps.map(function (st, i) {
      var cls = 'scenario-dot';
      if (i < idx) cls += ' is-visited';
      if (i === idx) cls += ' is-current';
      return '<button type="button" class="' + cls + '" data-sim-step="' + i + '" title="Paso ' + (i + 1) + ': ' + esc(st.title) + '"></button>';
    }).join('');

    var absorbedNoticeHtml = '';
    if (node && !InfoMap.state.isNodeActiveAtLevel(node, ui.companyLevel)) {
      var absorber = InfoMap.state.getAbsorbingNode(node, ui.companyLevel);
      absorbedNoticeHtml =
        '<div class="scenario-absorbed-notice">' +
          '<span>En Nivel ' + ui.companyLevel + ' este rol suele ser absorbido por <strong>' + esc(absorber ? absorber.title : 'otro rol') + '</strong>.</span>' +
          '<button type="button" class="btn btn-xs btn-secondary" id="btn-sim-level4">Cambiar a Nivel 4</button>' +
        '</div>';
    }

    els.scenarioCard.innerHTML =
      '<div class="scenario-card-top">' +
        '<span class="scenario-step-pill">Paso ' + (idx + 1) + ' de ' + total + '</span>' +
        '<div class="scenario-dots">' + dotsHtml + '</div>' +
      '</div>' +
      '<h3 class="scenario-card-title">' + esc(step.title) + '</h3>' +
      '<p class="scenario-card-detail">' + esc(step.detail || activeScenario.description || '') + '</p>' +
      '<div class="scenario-card-chips">' +
        (node
          ? '<button type="button" class="chip-link" data-inspect-step-node="' + esc(node.id) + '">Rol activo: ' + esc(node.title) + '</button>'
          : '') +
        (edge
          ? '<span class="chip-edge">Flujo: ' + esc(edge.label || 'Conexión activa') + '</span>'
          : '') +
      '</div>' +
      absorbedNoticeHtml;

    els.scenarioCard.classList.remove('hidden');

    els.scenarioCard.querySelectorAll('[data-sim-step]').forEach(function (dot) {
      dot.addEventListener('click', function () {
        InfoMap.state.setSimulationStep(Number(dot.dataset.simStep));
      });
    });

    var inspectBtn = els.scenarioCard.querySelector('[data-inspect-step-node]');
    if (inspectBtn) {
      inspectBtn.addEventListener('click', function () {
        InfoMap.state.selectNode(inspectBtn.dataset.inspectStepNode);
      });
    }

    var lvl4Btn = els.scenarioCard.querySelector('#btn-sim-level4');
    if (lvl4Btn) {
      lvl4Btn.addEventListener('click', function () {
        InfoMap.state.setCompanyLevel(4);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Render completo de UI e inicialización
     ------------------------------------------------------------------------ */
  function renderAllUI() {
    renderTopbar();
    renderInspector();
    renderScenarioBarAndCard();
  }

  InfoMap.ui = {
    init: function () {
      els = {
        saveIndicator: document.getElementById('save-indicator'),
        selectLevel: document.getElementById('select-company-level'),
        toggleShowAbsorbed: document.getElementById('toggle-show-absorbed'),
        statsPill: document.getElementById('level-stats-pill'),
        btnAiMode: document.getElementById('btn-ai-mode'),
        btnConnectMode: document.getElementById('btn-connect-mode'),
        btnEdgeLabels: document.getElementById('btn-edge-labels'),
        searchInput: document.getElementById('search-nodes'),
        searchResults: document.getElementById('search-results'),
        connectBanner: document.getElementById('connect-banner'),
        connectBannerText: document.getElementById('connect-banner-text'),
        inspectorPanel: document.getElementById('inspector-panel'),
        inspectorBadge: document.getElementById('inspector-badge'),
        inspectorTitle: document.getElementById('inspector-title'),
        inspectorBody: document.getElementById('inspector-body'),
        btnOpenInspector: document.getElementById('btn-open-inspector'),
        scenarioBar: document.getElementById('scenario-bar'),
        selectScenario: document.getElementById('select-scenario'),
        btnEditScenario: document.getElementById('btn-edit-scenario'),
        btnSimPrev: document.getElementById('btn-sim-prev'),
        btnSimNext: document.getElementById('btn-sim-next'),
        btnSimExit: document.getElementById('btn-sim-exit'),
        scenarioStepCounter: document.getElementById('scenario-step-counter'),
        scenarioCard: document.getElementById('scenario-card'),
        modalBackdrop: document.getElementById('modal-backdrop'),
        modalTitle: document.getElementById('modal-title'),
        modalContent: document.getElementById('modal-content'),
        modalFooter: document.getElementById('modal-footer'),
        modalCloseBtn: document.getElementById('modal-close-btn'),
        toastContainer: document.getElementById('toast-container')
      };

      // Búsqueda rápida
      els.searchInput.addEventListener('input', function () {
        renderSearchDropdown(els.searchInput.value);
      });
      els.searchInput.addEventListener('focus', function () {
        if (els.searchInput.value.trim()) {
          renderSearchDropdown(els.searchInput.value);
        }
      });
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.search-box') && !e.target.closest('#search-results')) {
          els.searchResults.classList.add('hidden');
        }
      });

      // Cierre de modal
      els.modalCloseBtn.addEventListener('click', function () {
        if (typeof activeModalClose === 'function') activeModalClose();
        closeModal();
      });
      els.modalBackdrop.addEventListener('click', function (e) {
        if (e.target === els.modalBackdrop) {
          if (typeof activeModalClose === 'function') activeModalClose();
          closeModal();
        }
      });

      InfoMap.state.subscribe('data:changed', renderAllUI);
      InfoMap.state.subscribe('ui:changed', function (payload) {
        if (payload && payload.reason === 'hover') return;
        renderAllUI();
      });
      InfoMap.state.subscribe('storage:status', renderStorageStatus);

      renderAllUI();
    },

    isModalOpen: function () {
      return els.modalBackdrop && !els.modalBackdrop.classList.contains('hidden');
    },

    closeModal: closeModal,
    openConfirmModal: openConfirmModal,
    openConnectModal: openConnectModal,
    openScenarioModal: openScenarioModal,
    showToast: showToast,
    renderAll: renderAllUI
  };
})(window.InfoMap);
