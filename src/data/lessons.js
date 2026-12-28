// Lessons watch what the person does and tick each step off by itself.
// "when" is the name of something that happened (see emit() in the code).
import { newDoc } from '../lib/store.js';
import { pixel } from '../lib/actions.js';
import { bay, mug } from './scenes.js';
const photo = (name, cv, layer = 'Photo') => { const n = pixel(cv, { name: layer }); return { ...newDoc(name, cv.width, cv.height), kids: [n] }; };
export const LESSONS = [
  { id: 'first', name: 'Fix a dull photo', what: 'Light, colour, a quick look and a crop.', doc: () => photo('My first edit', bay({ dull: true })), steps: [
    { do: 'Let it try first', how: 'On the Adjust panel, press Auto. The picture gets brighter and clearer.', when: 'look', tab: 'adjust' },
    { do: 'Move a slider yourself', how: 'Drag Contrast or Vibrance a little to the right and watch the picture.', when: 'adjust', tab: 'adjust' },
    { do: 'Try a look', how: 'Under Looks, press Golden hour or any other. Press Original to go back.', when: 'look', tab: 'adjust' },
    { tool: 'crop', do: 'Trim the edges', how: 'Pick Crop, drag a corner inwards and press Done.', when: 'crop' },
    { do: 'Undo the crop', how: 'Press Ctrl and Z, or the back arrow at the top.', when: 'undo' },
    { do: 'Save it', how: 'Press Export at the top. JPG is best for sharing a photo.', when: 'export' }] },
  { id: 'cut', name: 'Change the background', what: 'Cut something out and put it on a new background.', doc: () => photo('New background', mug(), 'Mug'), steps: [
    { do: 'Remove the background', how: 'On the Adjust panel, under Quick fixes, press Remove background.', when: 'cutout', tab: 'adjust' },
    { do: 'Add a new background', how: 'Open Library, then Backgrounds, and pick one.', when: 'background', tab: 'library' },
    { do: 'Put it behind the mug', how: 'On the Layers panel, drag the new layer below the mug, or press Send to back.', when: 'order', tab: 'layers' },
    { do: 'Give the mug a shadow', how: 'Click the mug in Layers. Then under Effects press Drop shadow.', when: 'effect', tab: 'layers' },
    { tool: 'move', do: 'Make it smaller', how: 'With the Move tool, drag a corner of the mug.', when: 'resize' },
    { do: 'Save it', how: 'Press Export and choose JPG or PNG.', when: 'export' }] },
  { id: 'clean', name: 'Clean up a photo', what: 'Remove spots and a whole object.', doc: () => photo('Clean up', bay({ spots: true })), steps: [
    { tool: 'heal', do: 'Click away a dark spot', how: 'Pick Spot Healing. Make the brush a bit bigger than a spot in the sky, then click it.', when: 'heal' },
    { tool: 'heal', do: 'Do one more', how: 'There are five spots. Try one on the sand.', when: 'heal' },
    { tool: 'lasso', do: 'Draw around the balloon', how: 'Pick the Lasso and draw a loose line around the whole balloon, basket too.', when: 'pick' },
    { do: 'Make it disappear', how: 'On the Adjust panel, under Quick fixes, press Remove object.', when: 'fillaway', tab: 'adjust' },
    { do: 'Undo it', how: 'Press Ctrl and Z to see the difference.', when: 'undo' }] },
  { id: 'pop', name: 'One colour in black and white', what: 'Your first adjustment layer and mask.', doc: () => photo('Colour pop', bay()), steps: [
    { do: 'Make it black and white', how: 'On the Adjust panel, under More adjustments, press Black and white.', when: 'adj:bw', tab: 'adjust' },
    { do: 'Add a mask', how: 'On the Layers panel, press Add mask. A white box appears beside the layer.', when: 'mask', tab: 'layers' },
    { tool: 'brush', do: 'Paint the colour back', how: 'Pick the Brush, set the colour to black and paint over the balloon.', when: 'paint:mask' },
    { do: 'Fix a slip', how: 'Press X to swap to white and paint over anything you did not mean to colour.', when: 'swap' }] },
  { id: 'poster', name: 'Design a poster', what: 'Words, blending and effects on a photo.', doc: () => { const c = bay({ w: 1200, h: 1500 }); return photo('My poster', c); }, steps: [
    { tool: 'text', do: 'Write a title', how: 'Pick the Type tool, click on the sky and type two words. Click away when you are done.', when: 'create:text' },
    { do: 'Choose a font', how: 'With the words selected, open the fonts on the Layers panel.', when: 'font', tab: 'layers' },
    { tool: 'move', do: 'Make it big', how: 'Drag a corner until the words nearly fill the width.', when: 'resize' },
    { do: 'Blend it with the photo', how: 'On the Layers panel, change Blend from Normal to Overlay.', when: 'blend', tab: 'layers' },
    { do: 'Add an outline or a glow', how: 'Under Effects, pick one and move its sliders.', when: 'effect', tab: 'layers' },
    { do: 'Save it', how: 'Press Export. Choose PDF if you want to print it.', when: 'export' }] },
];
