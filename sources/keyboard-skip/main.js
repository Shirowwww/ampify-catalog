// Two global shortcuts to change track without leaving what you are doing.
// bind() throws when another program holds the shortcut: the other one still works.
function bind(keys, action) {
  try {
    Ampify.keyboard.bind(keys, action);
  } catch (error) {
    Ampify.log(error.message);
  }
}

bind("Ctrl+Alt+Right", () => Ampify.player.next());
bind("Ctrl+Alt+Left", () => Ampify.player.previous());
