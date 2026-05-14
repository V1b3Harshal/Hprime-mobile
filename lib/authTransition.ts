/**
 * AuthTransition — lightweight singleton.
 *
 * Login calls AuthTransition.set() before router.replace('/').
 * Root _layout registers a listener via AuthTransition.onTransition().
 * When index.tsx runs its auth check and detects the flag, it calls
 * AuthTransition.trigger() which fires the listener (black dissolve in root).
 */
let _freshLogin = false;
let _listener: (() => void) | null = null;

export const AuthTransition = {
  /** Called by login/signup before navigating home */
  set: () => { _freshLogin = true; },

  /** Called by index.tsx — if flag is set, fires the dissolve and clears */
  trigger: () => {
    if (_freshLogin) {
      _freshLogin = false;
      _listener?.();
    }
  },

  /** Called by root layout to register the dissolve handler */
  onTransition: (fn: () => void) => {
    _listener = fn;
    return () => { _listener = null; };
  },
};
