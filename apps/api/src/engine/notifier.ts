import type { SideEffect } from "./state-machine";

/**
 * Side effect handlers registry.
 * These are registered by other modules (docker manager, WebSocket hub, etc.)
 * to handle side effects produced by the state machine.
 */
type EffectHandler = (payload: Record<string, unknown>) => Promise<void>;

const handlers = new Map<string, EffectHandler>();

export function registerEffectHandler(
  effectType: string,
  handler: EffectHandler
) {
  handlers.set(effectType, handler);
}

/**
 * Execute all side effects produced by the state machine.
 * Unknown effect types are logged but not fatal — allows gradual implementation.
 */
export async function executeSideEffects(effects: SideEffect[]) {
  for (const effect of effects) {
    const handler = handlers.get(effect.type);
    if (handler) {
      try {
        await handler(effect.payload);
      } catch (err) {
        console.error(
          `[notifier] Error executing side effect ${effect.type}:`,
          err
        );
      }
    } else {
      console.warn(
        `[notifier] No handler registered for side effect: ${effect.type}`
      );
    }
  }
}
