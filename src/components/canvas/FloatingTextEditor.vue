<template>
  <div
    v-if="visible"
    ref="editorWrapperRef"
    class="floating-text-editor"
    :style="editorPositionStyle"
  >
    <textarea
      ref="textareaRef"
      v-model="localContent"
      class="floating-textarea"
      :style="textareaStyle"
      :rows="1"
      @keydown="onTextareaKeydown"
      @input="autoResizeTextarea"
    />
    <button
      class="confirm-btn"
      :style="{ background: textColor }"
      @click="onConfirm"
    >
      ✓
    </button>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';

const props = defineProps({
  /** Whether the editor is currently visible */
  visible: { type: Boolean, default: false },
  /** SVG viewBox X coordinate where the text should start */
  x: { type: Number, default: 0 },
  /** SVG viewBox Y coordinate where the text should start */
  y: { type: Number, default: 0 },
  /** Initial text content for editing */
  initialContent: { type: String, default: '' },
  /** Font size in SVG units */
  fontSize: { type: Number, default: 20 },
  /** Text color hex */
  color: { type: String, default: '#FF0000' },
  /** Whether the text currently has shadow */
  hasShadow: { type: Boolean, default: false },
  /** Whether the text currently has border */
  hasBorder: { type: Boolean, default: false },
  /** The root <svg> element (needed for coordinate mapping) */
  svgElement: { type: Object, default: null },
  /** The .rugby-field container (for relative offset calculations) */
  fieldElement: { type: Object, default: null },
});

const emit = defineEmits(['confirm', 'cancel']);

const editorWrapperRef = ref(null);
const textareaRef = ref(null);
const localContent = ref(props.initialContent);
const pixelX = ref(0);
const pixelY = ref(0);

const textColor = computed(() => props.color);
const textFontSize = computed(() => `${props.fontSize}px`);

/**
 * Inline styles for the textarea, matching the drawing store settings.
 */
const textareaStyle = computed(() => ({
  color: textColor.value,
  fontSize: textFontSize.value,
  '--textarea-shadow': props.hasShadow ? 'rgba(0,0,0,0.5) 2px 2px 4px' : 'none',
  '--textarea-border': props.hasBorder ? `2px solid ${textColor.value}` : 'none',
  '--textarea-outline-color': props.hasBorder ? textColor.value : 'transparent',
  boxShadow: props.hasShadow ? 'rgba(0,0,0,0.5) 2px 2px 4px' : 'none',
  outline: props.hasBorder ? `2px solid ${textColor.value}` : 'none',
}));

/**
 * Absolute position of the editor wrapper in pixels, relative to
 * the .rugby-field-wrapper container. Recalculated whenever zoom/pan/x/y changes.
 */
const editorPositionStyle = computed(() => ({
  position: 'absolute',
  left: `${pixelX.value}px`,
  top: `${pixelY.value}px`,
  zIndex: 1000,
}));

/**
 * Recalculates pixelX/pixelY from the SVG viewBox coordinates + zoom/pan.
 * Uses getScreenCTM() on the root SVG to transform the SVG point into client coordinates,
 * then subtracts the field wrapper bounding rect to get relative position.
 */
const recalculatePosition = () => {
  const svg = props.svgElement;
  const field = props.fieldElement;
  if (!svg || !field) return;

  const ctm = svg.getScreenCTM();
  if (!ctm) return;

  const pt = new DOMPoint(props.x, props.y);
  const svgPt = pt.matrixTransform(ctm);

  const fieldRect = field.getBoundingClientRect();
  pixelX.value = svgPt.x - fieldRect.left;
  pixelY.value = svgPt.y - fieldRect.top;
};

/**
 * Auto-expands the textarea height to fit its content.
 */
const autoResizeTextarea = () => {
  const el = textareaRef.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
};

/**
 * Handles keyboard events:
 * - Escape → cancel
 * - Enter / Shift+Enter → new line (default textarea behavior)
 */
const onTextareaKeydown = (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    onCancel();
  }
  // Enter and Shift+Enter both create new lines (default textarea behavior)
};

/**
 * Emits 'confirm' with the current text content and properties,
 * but only if the content is non-empty.
 */
const onConfirm = () => {
  const content = localContent.value.trim();
  if (!content) {
    onCancel();
    return;
  }
  emit('confirm', {
    content,
    fontSize: props.fontSize,
    color: props.color,
    hasShadow: props.hasShadow,
    hasBorder: props.hasBorder,
  });
};

/**
 * Emits 'cancel' to close the editor without saving.
 */
const onCancel = () => {
  emit('cancel');
};

// Watch for external property changes → re-sync position & content
watch(
  () => [props.visible, props.x, props.y, props.svgElement, props.fieldElement],
  () => {
    if (props.visible) {
      localContent.value = props.initialContent;
      nextTick(() => {
        recalculatePosition();
        autoResizeTextarea();
        // Focus and place cursor at the end
        const el = textareaRef.value;
        if (el) {
          el.focus();
          const len = el.value.length;
          el.setSelectionRange(len, len);
        }
      });
    }
  },
  { immediate: true },
);

// Periodic position sync (polling) for live zoom/pan responsiveness
let intervalId = null;

onMounted(() => {
  intervalId = setInterval(() => {
    if (props.visible) {
      recalculatePosition();
    }
  }, 50);
});

onBeforeUnmount(() => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
});
</script>

<style scoped>
.floating-text-editor {
  display: flex;
  align-items: flex-start;
  gap: 4px;
}

.floating-textarea {
  background: transparent;
  border: 1px solid #ccc;
  border-radius: 4px;
  padding: 4px 8px;
  min-width: 100px;
  min-height: 30px;
  max-width: 300px;
  resize: none;
  overflow: hidden;
  font-family: sans-serif;
  line-height: 1.4;
  /* Ensure the textarea can be typed into even when over the SVG */
  pointer-events: all;
}

.floating-textarea:focus {
  outline: 2px solid #4a90d9;
  border-color: #4a90d9;
}

.confirm-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 4px;
  color: #fff;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  pointer-events: all;
  flex-shrink: 0;
  margin-top: 2px;
  transition: opacity 0.15s ease;
}

.confirm-btn:hover {
  opacity: 0.85;
}

.confirm-btn:active {
  opacity: 0.7;
}
</style>