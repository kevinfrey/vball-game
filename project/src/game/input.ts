import type { InputState } from './types';

export const initialInputs: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
  jumpPressed: false,
  setHeld: false,
  setPressed: false,
};

export function handleKeyDown(code: string, inputs: InputState): boolean {
  switch (code) {
    case 'ArrowLeft':
    case 'KeyA':
      inputs.left = true;
      return true;
    case 'ArrowRight':
    case 'KeyD':
      inputs.right = true;
      return true;
    case 'ArrowUp':
    case 'KeyW':
      inputs.up = true;
      return false;
    case 'ArrowDown':
    case 'KeyS':
      inputs.down = true;
      return false;
    case 'Space':
    case 'KeyJ':
      if (!inputs.jumpHeld) {
        inputs.jumpPressed = true;
        inputs.jumpHeld = true;
      }
      return true;
    case 'KeyQ':
    case 'KeyK':
    case 'KeyL':
      if (!inputs.setHeld) {
        inputs.setPressed = true;
        inputs.setHeld = true;
      }
      return true;
    default:
      return false;
  }
}

export function handleKeyUp(code: string, inputs: InputState) {
  switch (code) {
    case 'ArrowLeft':
    case 'KeyA':
      inputs.left = false;
      break;
    case 'ArrowRight':
    case 'KeyD':
      inputs.right = false;
      break;
    case 'ArrowUp':
    case 'KeyW':
      inputs.up = false;
      break;
    case 'ArrowDown':
    case 'KeyS':
      inputs.down = false;
      break;
    case 'Space':
    case 'KeyJ':
      inputs.jumpHeld = false;
      break;
    case 'KeyQ':
    case 'KeyK':
    case 'KeyL':
      inputs.setHeld = false;
      break;
    default:
      break;
  }
}

export function postUpdateInput(inputs: InputState) {
  inputs.jumpPressed = false;
  inputs.setPressed = false;
}
