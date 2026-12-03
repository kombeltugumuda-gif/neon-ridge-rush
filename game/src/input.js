// Input: keyboard and mouse. One job: turn keys and clicks into the
// game's input state and its title-screen choices, and never drop a key.
export function createInput(game, callbacks) {
  const input = game.input;
  const keys = {};

  function keyDown(code) {
    if (keys[code]) return; // ignore key repeat for actions
    keys[code] = true;
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        input.up = true;
        break;
      case 'ArrowDown':
      case 'KeyS':
        input.down = true;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        input.left = true;
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.right = true;
        break;
      case 'Space':
        input.boost = true;
        break;
      case 'Enter':
        callbacks.onEnter();
        break;
      case 'KeyP':
        callbacks.onPause();
        break;
      case 'KeyR':
        callbacks.onRestart();
        break;
      case 'KeyM':
        callbacks.onMute();
        break;
      case 'KeyT':
        callbacks.onTitle();
        break;
      case 'KeyQ':
        callbacks.onCarPrev();
        break;
      case 'KeyE':
        callbacks.onCarNext();
        break;
      case 'KeyZ':
        callbacks.onTrackPrev();
        break;
      case 'KeyC':
        callbacks.onTrackNext();
        break;
      default:
        break;
    }
  }

  function keyUp(code) {
    keys[code] = false;
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        input.up = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        input.down = false;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        input.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.right = false;
        break;
      case 'Space':
        input.boost = false;
        break;
      default:
        break;
    }
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    keyDown(event.code);
  });
  window.addEventListener('keyup', (event) => keyUp(event.code));
  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.boost = false;
    for (const k of Object.keys(keys)) keys[k] = false;
  });

  return { keyDown, keyUp };
}
