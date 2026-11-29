/**
 * @file Pure utility helpers and safe DOM construction primitives for MentView.
 * Attached to `window.MentView.utils`. Dependencies: none (foundation module).
 */

window.MentView = window.MentView || {};

(function (MentView) {
  'use strict';

  var HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

  /**
   * Creates a deep copy of a JSON-serializable object or array.
   *
   * @template T
   * @param {T} value - Plain object, array, or primitive value to clone.
   * @returns {T} Deep-cloned copy of the input value.
   */
  function deepClone(value) {
    if (value === null || typeof value !== 'object') {
      return value;
    }
    return JSON.parse(JSON.stringify(value));
  }

  /**
   * Normalizes text for case- and diacritic-insensitive matching and search.
   *
   * @param {*} value - Input text or value to normalize.
   * @returns {string} Trimmed lowercase string without accents and with collapsed spaces.
   */
  function normalizeText(value) {
    if (value === null || value === undefined) {
      return '';
    }
    return String(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Converts arbitrary text into a clean ASCII lowercase slug for IDs and concept keys.
   *
   * @param {*} value - Source text to slugify.
   * @param {string} [fallback='item'] - Fallback slug when normalized output is empty.
   * @returns {string} Sanitized slug of at most 36 characters.
   */
  function slugify(value, fallback) {
    var defaultSlug = typeof fallback === 'string' && fallback ? fallback : 'item';
    var slug = normalizeText(value)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36)
      .replace(/-+$/, '');
    return slug || defaultSlug;
  }

  /**
   * Constrains a numeric value to an inclusive `[min, max]` range.
   *
   * @param {number} value - Numeric value to clamp.
   * @param {number} min - Lower inclusive bound.
   * @param {number} max - Upper inclusive bound.
   * @returns {number} Clamped number within `[min, max]`.
   */
  function clamp(value, min, max) {
    if (!Number.isFinite(value)) {
      return min;
    }
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Builds a lookup map of existing identifiers from an Array, Set, or plain Object.
   *
   * @param {Array<string>|Set<string>|Object<string, *>} existingIds - Collection of taken IDs.
   * @returns {Object<string, boolean>} Fast O(1) lookup dictionary of occupied IDs.
   */
  function buildIdLookup(existingIds) {
    var lookup = Object.create(null);
    if (!existingIds) {
      return lookup;
    }
    if (typeof existingIds.has === 'function' && typeof existingIds.forEach === 'function') {
      existingIds.forEach(function (id) {
        lookup[String(id)] = true;
      });
      return lookup;
    }
    if (Array.isArray(existingIds)) {
      for (var i = 0; i < existingIds.length; i++) {
        lookup[String(existingIds[i])] = true;
      }
      return lookup;
    }
    if (typeof existingIds === 'object') {
      var keys = Object.keys(existingIds);
      for (var k = 0; k < keys.length; k++) {
        lookup[keys[k]] = true;
      }
    }
    return lookup;
  }

  /**
   * Generates a unique identifier derived from a base prefix without colliding with existing IDs.
   *
   * @param {string} prefix - Desired base identifier.
   * @param {Array<string>|Set<string>|Object<string, *>} existingIds - Currently occupied IDs.
   * @returns {string} Guaranteed unique identifier.
   */
  function generateUniqueId(prefix, existingIds) {
    var base = (typeof prefix === 'string' && prefix.trim()) ? prefix.trim() : 'id';
    var taken = buildIdLookup(existingIds);
    if (!taken[base]) {
      return base;
    }
    var counter = 2;
    while (taken[base + '-' + counter]) {
      counter++;
    }
    return base + '-' + counter;
  }

  /**
   * Checks whether a string is a valid CSS hexadecimal color (`#RGB`, `#RRGGBB`, or `#RRGGBBAA`).
   *
   * @param {*} value - Candidate color string from user input or imported JSON.
   * @returns {boolean} True when the value is a valid hex color string.
   */
  function isValidHexColor(value) {
    if (typeof value !== 'string') {
      return false;
    }
    return HEX_COLOR_RE.test(value.trim());
  }

  /**
   * Appends heterogeneous child items safely into a parent DOM node without using `innerHTML`.
   *
   * @param {Node} parent - Target parent DOM element or fragment.
   * @param {*} child - DOM Node, string, number, or nested array of children.
   * @returns {void}
   */
  function appendChildSafe(parent, child) {
    if (child === null || child === undefined || child === false || child === true) {
      return;
    }
    if (Array.isArray(child)) {
      for (var i = 0; i < child.length; i++) {
        appendChildSafe(parent, child[i]);
      }
      return;
    }
    if (typeof Node !== 'undefined' && child instanceof Node) {
      parent.appendChild(child);
      return;
    }
    parent.appendChild(document.createTextNode(String(child)));
  }

  /**
   * Creates a DOM element safely with attributes, dataset, styles, event listeners, and children.
   *
   * @param {string} tag - HTML tag name (e.g., `'div'`, `'button'`, `'span'`).
   * @param {Object} [props] - Optional element configuration.
   * @param {string} [props.className] - Space-separated CSS classes.
   * @param {string} [props.id] - Element DOM ID.
   * @param {string} [props.text] - Safe `textContent` string.
   * @param {Object<string, *>} [props.attrs] - HTML attributes to set via `setAttribute`.
   * @param {Object<string, string>} [props.dataset] - `data-*` properties assigned to `el.dataset`.
   * @param {Object<string, string>} [props.style] - Inline CSS properties or custom properties (`--*`).
   * @param {Object<string, Function>} [props.events] - Event listener map (`{ click: fn }`).
   * @param {boolean} [props.disabled] - Sets `el.disabled` when provided.
   * @param {string} [props.type] - Sets `el.type` (useful for buttons and inputs).
   * @param {string} [props.value] - Sets `el.value` on form controls.
   * @param {boolean} [props.checked] - Sets `el.checked` on checkboxes/radios.
   * @param {string} [props.title] - Sets `el.title`.
   * @param {*} [children] - Child node, string, or nested array of children to append safely.
   * @returns {HTMLElement} Newly constructed DOM element.
   */
  function createEl(tag, props, children) {
    var el = document.createElement(tag);
    if (props && typeof props === 'object') {
      if (props.id) el.id = props.id;
      if (props.className) el.className = props.className;
      if (props.type) el.type = props.type;
      if (props.title !== undefined) el.title = props.title;
      if (props.value !== undefined) el.value = props.value;
      if (props.checked !== undefined) el.checked = Boolean(props.checked);
      if (props.disabled !== undefined) el.disabled = Boolean(props.disabled);
      if (props.text !== undefined) el.textContent = String(props.text);

      if (props.attrs && typeof props.attrs === 'object') {
        var attrKeys = Object.keys(props.attrs);
        for (var a = 0; a < attrKeys.length; a++) {
          var attrName = attrKeys[a];
          var attrVal = props.attrs[attrName];
          if (attrVal !== null && attrVal !== undefined && attrVal !== false) {
            el.setAttribute(attrName, attrVal === true ? '' : String(attrVal));
          }
        }
      }

      if (props.dataset && typeof props.dataset === 'object') {
        var dataKeys = Object.keys(props.dataset);
        for (var d = 0; d < dataKeys.length; d++) {
          el.dataset[dataKeys[d]] = String(props.dataset[dataKeys[d]]);
        }
      }

      if (props.style && typeof props.style === 'object') {
        var styleKeys = Object.keys(props.style);
        for (var s = 0; s < styleKeys.length; s++) {
          var propName = styleKeys[s];
          if (propName.indexOf('--') === 0) {
            el.style.setProperty(propName, String(props.style[propName]));
          } else {
            el.style[propName] = String(props.style[propName]);
          }
        }
      }

      if (props.events && typeof props.events === 'object') {
        var eventKeys = Object.keys(props.events);
        for (var e = 0; e < eventKeys.length; e++) {
          var fn = props.events[eventKeys[e]];
          if (typeof fn === 'function') {
            el.addEventListener(eventKeys[e], fn);
          }
        }
      }
    }

    appendChildSafe(el, children);
    return el;
  }

  /**
   * Returns a debounced wrapper that postpones invoking `fn` until `delayMs` elapse without new calls.
   *
   * @param {Function} fn - Callback function to debounce.
   * @param {number} [delayMs=180] - Wait duration in milliseconds.
   * @returns {Function} Debounced function with a `.cancel()` method.
   */
  function debounce(fn, delayMs) {
    var wait = Number.isFinite(delayMs) && delayMs >= 0 ? delayMs : 180;
    var timerId = null;

    function debounced() {
      var ctx = this;
      var args = arguments;
      if (timerId !== null) {
        clearTimeout(timerId);
      }
      timerId = setTimeout(function () {
        timerId = null;
        fn.apply(ctx, args);
      }, wait);
    }

    /**
     * Cancels any pending scheduled execution of the debounced callback.
     *
     * @returns {void}
     */
    debounced.cancel = function () {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    return debounced;
  }

  MentView.utils = {
    deepClone: deepClone,
    normalizeText: normalizeText,
    slugify: slugify,
    clamp: clamp,
    generateUniqueId: generateUniqueId,
    isValidHexColor: isValidHexColor,
    createEl: createEl,
    debounce: debounce
  };
})(window.MentView);
