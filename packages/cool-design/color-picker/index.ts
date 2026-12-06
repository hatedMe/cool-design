import { withInstall } from '../../../src/utils/with-install';
import Component from './color-picker';
export interface ColorPickerInstance {
  readonly color: import('../color-picker-panel').ColorPickerPanelInstance['color'];
  show(): void;
  hide(): void;
  focus(): void;
  blur(): void;
}
export const ColorPicker = withInstall<typeof Component, ColorPickerInstance>(Component);
export default ColorPicker;
