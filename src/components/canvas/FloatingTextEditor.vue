<template>
  <Teleport to="body">
    <div v-if="visible" class="text-editor-backdrop" @click.self="onCancel" @keydown="onKeydown">
      <div class="text-editor-modal">
        <!-- Header -->
        <div class="text-editor-header">
          <span class="text-editor-title">
            {{ mode === 'edit' ? 'Edit Text' : 'Add Text' }}
          </span>
          <button
            class="text-editor-close"
            type="button"
            aria-label="Close"
            title="Close (Escape)"
            @click="onCancel"
          >
            ×
          </button>
        </div>

        <!-- Live WYSIWYG Text Preview -->
        <div class="text-editor-preview" :style="previewStyle">
          {{ localContent || 'Your text here...' }}
        </div>

        <!-- Text input -->
        <textarea
          ref="textareaRef"
          v-model="localContent"
          class="text-editor-input"
          placeholder="Type your text..."
          rows="3"
          @keydown="onTextareaKeydown"
          @input="autoResizeTextarea"
        />

        <!-- Style Controls -->
        <div class="text-editor-controls">
          <div class="control-row">
            <label class="control-label" for="modal-font-size">
              Font Size: {{ localFontSize }}
            </label>
            <input
              id="modal-font-size"
              class="range-slider"
              type="range"
              min="8"
              max="72"
              step="1"
              :value="localFontSize"
              @input="localFontSize = Number($event.target.value)"
            />
          </div>

          <div class="control-row control-row--split">
            <label class="control-label" for="modal-color">Color</label>
            <input
              id="modal-color"
              class="color-picker"
              type="color"
              :value="localColor"
              @input="localColor = $event.target.value"
            />
          </div>

          <div class="control-row control-row--toggles">
            <button
              class="toggle-btn"
              :class="{ 'toggle-btn--active': localHasShadow }"
              type="button"
              @click="localHasShadow = !localHasShadow"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
              Shadow
            </button>

            <button
              class="toggle-btn"
              :class="{ 'toggle-btn--active': localHasBorder }"
              type="button"
              @click="localHasBorder = !localHasBorder"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              </svg>
              Border
            </button>
          </div>

          <div class="control-row control-row--toggles">
            <button
              class="toggle-btn"
              :class="{ 'toggle-btn--active': localTextAlign === 'left' }"
              type="button"
              title="Align Left"
              @click="localTextAlign = 'left'"
            >
              <AlignLeft :size="16" />
            </button>

            <button
              class="toggle-btn"
              :class="{ 'toggle-btn--active': localTextAlign === 'center' }"
              type="button"
              title="Align Center"
              @click="localTextAlign = 'center'"
            >
              <AlignCenter :size="16" />
            </button>

            <button
              class="toggle-btn"
              :class="{ 'toggle-btn--active': localTextAlign === 'right' }"
              type="button"
              title="Align Right"
              @click="localTextAlign = 'right'"
            >
              <AlignRight :size="16" />
            </button>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="text-editor-actions">
          <button class="action-btn action-btn--cancel" type="button" @click="onCancel">
            Cancel
          </button>
          <button class="action-btn action-btn--confirm" type="button" @click="onConfirm">
            {{ mode === 'edit' ? 'Update' : 'Add Text' }}
          </button>
        </div>

        <div class="text-editor-hint">Enter for new line · Ctrl+Enter to save · Esc to cancel</div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { AlignLeft, AlignCenter, AlignRight } from 'lucide-vue-next'

const props = defineProps({
  /** Whether the editor modal is visible */
  visible: { type: Boolean, default: false },
  /** 'create' for new text, 'edit' for editing existing */
  mode: { type: String, default: 'create' },
  /** Initial text content */
  initialContent: { type: String, default: '' },
  /** Drawing ID (only for edit mode) */
  drawingId: { type: String, default: null },
  /** Initial font size */
  initialFontSize: { type: Number, default: 20 },
  /** Initial text color hex */
  initialColor: { type: String, default: '#FF0000' },
  /** Whether text has shadow */
  initialHasShadow: { type: Boolean, default: false },
  /** Whether text has border */
  initialHasBorder: { type: Boolean, default: false },
  /** Text horizontal alignment */
  initialTextAlign: { type: String, default: 'center' }
})

const emit = defineEmits(['confirm', 'cancel'])

const textareaRef = ref(null)

// --- Local style state (mutable, synced from props on open) ---
const localContent = ref('')
const localFontSize = ref(20)
const localColor = ref('#FF0000')
const localHasShadow = ref(false)
const localHasBorder = ref(false)
const localTextAlign = ref('center')

/**
 * Live preview style — matches how the text will render on the SVG pitch.
 */
const previewStyle = computed(() => {
  const styles = {
    color: localColor.value,
    fontSize: `${localFontSize.value}px`,
    textAlign: localTextAlign.value
  }

  if (localHasShadow.value) {
    styles.textShadow = 'rgba(0, 0, 0, 0.5) 2px 2px 4px'
  }

  if (localHasBorder.value) {
    const borderColor = localColor.value === '#ffffff' ? '#000000' : '#ffffff'
    styles.textShadow =
      (styles.textShadow ? styles.textShadow + ', ' : '') +
      `-1px -1px 0 ${borderColor}, 1px -1px 0 ${borderColor}, -1px 1px 0 ${borderColor}, 1px 1px 0 ${borderColor}`
  }

  return styles
})

/**
 * Auto-expands the textarea height to fit its content.
 */
const autoResizeTextarea = () => {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

/**
 * Keyboard handling for the textarea.
 * - Enter → new line (normal textarea behavior for multiline paragraphs)
 * - Ctrl+Enter / Cmd+Enter → confirm (quick submit)
 * - Escape → cancel
 */
const onTextareaKeydown = event => {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    onCancel()
    return
  }

  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    event.stopPropagation()
    onConfirm()
    return
  }

  // For plain Enter: let the default textarea behavior insert a newline.
}

/**
 * Global keydown on the backdrop — stops propagation so Ctrl+Z etc. doesn't fire
 * when the modal is open and focus is on a non-input element.
 */
const onKeydown = event => {
  if (event.key === 'Escape') {
    event.preventDefault()
    onCancel()
    return
  }
  // Block all keyboard events from reaching global shortcuts while modal is open
  event.stopPropagation()
}

/**
 * Emits 'confirm' with current text content and style properties.
 * Only confirms if the content is non-empty.
 */
const onConfirm = () => {
  const content = localContent.value.trim()
  if (!content) {
    // In edit mode, cancel instead of confirming empty text
    onCancel()
    return
  }
  emit('confirm', {
    content,
    fontSize: localFontSize.value,
    color: localColor.value,
    hasShadow: localHasShadow.value,
    hasBorder: localHasBorder.value,
    textAlign: localTextAlign.value
  })
}

/**
 * Emits 'cancel' to close the editor without saving.
 */
const onCancel = () => {
  emit('cancel')
}

// Sync local state from props when modal becomes visible
watch(
  () => props.visible,
  isVisible => {
    if (isVisible) {
      localContent.value = props.initialContent
      localFontSize.value = props.initialFontSize
      localColor.value = props.initialColor
      localHasShadow.value = props.initialHasShadow
      localHasBorder.value = props.initialHasBorder
      localTextAlign.value = props.initialTextAlign

      nextTick(() => {
        // Focus the textarea
        const el = textareaRef.value
        if (el) {
          el.focus()
          const len = el.value.length
          el.setSelectionRange(len, len)
          autoResizeTextarea()
        }
      })
    }
  },
  { immediate: true }
)
</script>

<style scoped>
/* ===== Backdrop ===== */
.text-editor-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

/* ===== Modal ===== */
.text-editor-modal {
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 16px;
  width: 380px;
  max-width: 90vw;
  max-height: 85vh;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow:
    0 25px 50px -12px rgba(0, 0, 0, 0.5),
    0 0 0 1px rgba(59, 130, 246, 0.1);
  color: #f1f5f9;
}

/* ===== Header ===== */
.text-editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.text-editor-title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: #94a3b8;
}

.text-editor-close {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #94a3b8;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.text-editor-close:hover {
  background: #334155;
  color: #f1f5f9;
}

/* ===== Live Preview ===== */
.text-editor-preview {
  background: #0f172a;
  border: 1px dashed #475569;
  border-radius: 10px;
  padding: 16px;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-family: sans-serif;
  line-height: 1.3;
  word-break: break-word;
  white-space: pre-wrap;
  transition: all 0.15s ease;
}

/* ===== Text Input ===== */
.text-editor-input {
  background: #0f172a;
  border: 1px solid #475569;
  border-radius: 10px;
  padding: 12px 14px;
  color: #f1f5f9;
  font-family: sans-serif;
  font-size: 14px;
  line-height: 1.5;
  resize: none;
  overflow: hidden;
  min-height: 70px;
  outline: none;
  transition: border-color 0.15s ease;
}

.text-editor-input:focus {
  border-color: #3b82f6;
}

.text-editor-input::placeholder {
  color: #64748b;
}

/* ===== Style Controls ===== */
.text-editor-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 0;
}

.control-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.control-row--split {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.control-row--toggles {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

.control-label {
  font-size: 12px;
  font-weight: 600;
  color: #cbd5e1;
}

/* Range slider */
.range-slider {
  width: 100%;
  height: 4px;
  appearance: none;
  background-color: #475569;
  border-radius: 2px;
  outline: none;
  cursor: pointer;
}

.range-slider::-webkit-slider-thumb {
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background-color: #3b82f6;
  border: 2px solid #1e293b;
  cursor: pointer;
}

.range-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background-color: #3b82f6;
  border: 2px solid #1e293b;
  cursor: pointer;
}

/* Color picker */
.color-picker {
  width: 40px;
  height: 30px;
  padding: 2px;
  border: 1px solid #475569;
  border-radius: 6px;
  background-color: #0f172a;
  cursor: pointer;
}

/* Toggle buttons */
.toggle-btn {
  flex: 1;
  border: 1px solid #475569;
  border-radius: 8px;
  background-color: #0f172a;
  color: #94a3b8;
  min-height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  padding: 0 12px;
  font-size: 12px;
  font-weight: 600;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.toggle-btn:hover {
  background-color: #334155;
  border-color: #64748b;
  color: #e2e8f0;
}

.toggle-btn--active {
  background-color: #1e40af;
  border-color: #3b82f6;
  color: #ffffff;
  box-shadow: 0 0 0 1px #3b82f6;
}

.toggle-btn--active:hover {
  background-color: #1e40af;
  border-color: #60a5fa;
}

/* ===== Actions ===== */
.text-editor-actions {
  display: flex;
  gap: 10px;
}

.action-btn {
  flex: 1;
  border: none;
  border-radius: 10px;
  min-height: 40px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    opacity 0.15s ease;
}

.action-btn--cancel {
  background: #334155;
  color: #e2e8f0;
}

.action-btn--cancel:hover {
  background: #475569;
}

.action-btn--confirm {
  background: #3b82f6;
  color: #ffffff;
}

.action-btn--confirm:hover {
  background: #2563eb;
}

.action-btn:active {
  opacity: 0.85;
}

/* ===== Hint ===== */
.text-editor-hint {
  text-align: center;
  font-size: 11px;
  color: #64748b;
  margin-top: -4px;
}
</style>
