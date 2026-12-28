// Match only the curated Java image, not Bedrock, custom images or lookalikes.
export function isMinecraftJavaImage(image) {
  return /^(?:(?:docker\.io|index\.docker\.io)\/)?itzg\/minecraft-server(?::[\w.-]+)?(?:@sha256:[a-f0-9]{64})?$/.test(image || '');
}

export function minecraftCommandArgs(input) {
  if (typeof input !== 'string' || input.length > 512 || /[\x00-\x1f\x7f]/.test(input)) throw new Error('invalid_game_command');
  const command = input.trim().replace(/^\//, '').trim();
  if (!command || command.startsWith('-')) throw new Error('invalid_game_command');
  return ['rcon-cli', '--host', '127.0.0.1', '--', command];
}
