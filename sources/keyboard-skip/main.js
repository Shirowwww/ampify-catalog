// Global shortcuts for the player, each one chosen in the settings; an empty one is off. A changed setting restarts the
// extension, which binds them all again.
const ACTIONS = {
  "next": () => Ampify.player.next(),
  "previous": () => Ampify.player.previous(),
  "play-pause": () => Ampify.player.toggle(),
  "volume-up": () => Ampify.player.increaseVolume(),
  "volume-down": () => Ampify.player.decreaseVolume(),
  "mute": () => Ampify.player.toggleMute(),
  "mini-player": () => Ampify.ui.miniPlayer.toggle(),
};

for (const [setting, action] of Object.entries(ACTIONS)) {
  const keys = Ampify.config.get(setting);
  if (!keys) continue;
  try {
    Ampify.keyboard.bind(keys, action);
  } catch (error) {
    Ampify.log(setting + ": " + error.message);  // taken by another program: the other shortcuts still work
  }
}
